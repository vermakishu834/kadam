// Admin orders and customer cancel (step 6.4a). Catalogue stock at the start: Raat UK 7 has 8 pairs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { makeApp, useDatabase, visitor } from './helpers.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';

useDatabase();

const HOME = { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' };
const stockOf = async (slug, uk) => (await Product.findOne({ slug })).sizes.find((s) => s.uk === uk).stock;

async function admin() {
  const me = await visitor();
  await User.updateOne({ email: me.email }, { role: 'admin' });
  me.move = (orderNo, status) => me.patch(`/api/admin/orders/${orderNo}`, { status });
  return me;
}
async function place(me, slug = 'raat', uk = 7, qty = 2) {
  await me.put('/api/cart/items', { slug, uk, qty, design: null }).expect(200);
  const res = await me.agent.post('/api/orders').set('X-CSRF-Token', me.csrfToken).set('Idempotency-Key', randomUUID()).send({ address: HOME }).expect(201);
  return res.body.order.orderNo;
}
const cancel = (me, orderNo) => me.post(`/api/orders/${orderNo}/cancel`);
const clean = (body, ...emails) => {
  const text = JSON.stringify(body);
  for (const secret of ['"_id"', 'userId', 'idempotencyKey', '__v', '"product"', ...emails]) assert.ok(!text.includes(secret), `leaked ${secret}`);
};

test('list, filter, search, pages and one order, with masked emails only', async () => {
  const me = await admin();
  const buyer = await visitor();
  const first = await place(buyer, 'kesar', 8, 1);
  const second = await place(buyer, 'aero', 8, 2);
  // 19 more copies, older, to fill a second page.
  const { _id, ...copy } = await Order.findOne({ orderNo: first }).lean();
  await Order.collection.insertMany(Array.from({ length: 19 }, (_, i) => ({ ...copy, orderNo: `KDCOPY2222${'ABCDEFGHJKMNPQRSTUV'[i]}2`, idempotencyKey: randomUUID(), createdAt: new Date(2020, 0, i + 1) })));

  const list = (await me.get('/api/admin/orders').expect(200)).body;
  assert.deepEqual([list.total, list.pages, list.page, list.orders.length, list.demo], [21, 2, 1, 20, true]);
  assert.deepEqual(list.orders.slice(0, 2).map((o) => o.orderNo), [second, first], 'newest first');
  assert.deepEqual(Object.keys(list.orders[0]).sort(), ['customer', 'orderNo', 'pairs', 'placedAt', 'status', 'total']);
  assert.equal(list.orders[0].pairs, 2);
  assert.match(list.orders[0].customer, /^vi\*\*\*@example\.com$/);
  clean(list, buyer.email);
  assert.equal((await me.get('/api/admin/orders?page=2').expect(200)).body.orders.length, 1);

  await me.move(second, 'packed').expect(200);
  const packed = (await me.get('/api/admin/orders?status=packed').expect(200)).body;
  assert.deepEqual(packed.orders.map((o) => o.orderNo), [second]);
  const found = (await me.get(`/api/admin/orders?q=${first.slice(2, 10)}`).expect(200)).body;
  assert.deepEqual(found.orders.map((o) => o.orderNo), [first]);
  assert.equal((await me.get('/api/admin/orders?q=KDCOPY&status=placed').expect(200)).body.total, 19);
  for (const query of ['status=lost', 'q=.*', 'q=kd', `q=${'A'.repeat(13)}`, 'page=0', 'userId=x']) await me.get(`/api/admin/orders?${query}`).expect(400);

  const { order } = (await me.get(`/api/admin/orders/${first}`).expect(200)).body;
  assert.equal(order.items[0].slug, 'kesar');
  assert.equal(order.address.city, 'Jaipur');
  assert.match(order.customer, /^vi\*\*\*@example\.com$/);
  clean(order, buyer.email);
  await me.get('/api/admin/orders/KD2222222222').expect(404);
  await me.get('/api/admin/orders/nonsense').expect(400);
  await me.move('KD2222222222', 'packed').expect(404);
});

test('one stair forward only; prices never change', async () => {
  const me = await admin();
  const buyer = await visitor();
  const orderNo = await place(buyer);
  const { total } = await Order.findOne({ orderNo });
  const stock = await stockOf('raat', 7);
  for (const status of ['placed', 'shipped', 'delivered']) await me.move(orderNo, status).expect(409);
  await me.move(orderNo, 'packed').expect(200);
  for (const status of ['placed', 'packed', 'delivered']) await me.move(orderNo, status).expect(409);
  await me.move(orderNo, 'shipped').expect(200);
  assert.equal((await me.move(orderNo, 'cancelled').expect(409)).body.error, 'A shipped order cannot be cancelled.');
  assert.equal((await cancel(buyer, orderNo).expect(409)).body.error, 'A shipped order cannot be cancelled.');
  const { order } = (await me.move(orderNo, 'delivered').expect(200)).body;
  for (const status of ['placed', 'shipped', 'cancelled']) await me.move(orderNo, status).expect(409);
  assert.deepEqual(order.statusHistory.map(({ status, by }) => [status, by]), [['placed', undefined], ['packed', 'admin'], ['shipped', 'admin'], ['delivered', 'admin']]);
  assert.equal(order.total, total);
  assert.equal(await stockOf('raat', 7), stock, 'refused and forward moves leave the stock alone');
  clean(order, buyer.email);
});

test('two admins press "packed" at once: one wins, the other gets 409', async () => {
  const [a, b] = [await admin(), await admin()];
  const orderNo = await place(await visitor());
  const results = await Promise.all([a.move(orderNo, 'packed'), b.move(orderNo, 'packed')]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await Order.findOne({ orderNo })).statusHistory.length, 2);
});

test('admin cancel puts the pairs back once, also for a hidden shoe', async () => {
  const me = await admin();
  const before = await stockOf('raat', 7);
  const orderNo = await place(await visitor());
  await me.move(orderNo, 'packed').expect(200);
  await Product.updateOne({ slug: 'raat' }, { active: false });
  const { order } = (await me.move(orderNo, 'cancelled').expect(200)).body;
  assert.equal(order.status, 'cancelled');
  assert.equal(order.statusHistory.at(-1).by, 'admin');
  assert.equal(await stockOf('raat', 7), before);
  const again = (await me.move(orderNo, 'cancelled').expect(200)).body.order;
  assert.deepEqual(again, order);
  assert.equal(await stockOf('raat', 7), before);
  await me.move(orderNo, 'shipped').expect(409);
  await Product.updateOne({ slug: 'raat' }, { active: true });
});

test('two cancels at the same moment restock exactly once', async () => {
  const me = await admin();
  const buyer = await visitor();
  for (let i = 0; i < 3; i++) {
    const before = await stockOf('raat', 7);
    const orderNo = await place(buyer);
    const results = await Promise.all([me.move(orderNo, 'cancelled'), cancel(buyer, orderNo), me.move(orderNo, 'cancelled')]);
    assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
    assert.equal(await stockOf('raat', 7), before);
    assert.equal((await Order.findOne({ orderNo })).statusHistory.length, 2);
  }
});

test('a customer cancels only their own order', async () => {
  const [asha, ravi] = [await visitor(), await visitor()];
  const before = await stockOf('raat', 7);
  const orderNo = await place(asha);
  const theirs = await cancel(ravi, orderNo).expect(404);
  const missing = await cancel(ravi, 'KD2222222222').expect(404);
  assert.equal(theirs.body.error, missing.body.error);
  assert.equal(theirs.body.error, 'That order was not found.');
  assert.equal(await stockOf('raat', 7), before - 2);
  await asha.agent.post(`/api/orders/${orderNo}/cancel`).expect(403); // no CSRF token
  await asha.post(`/api/orders/${orderNo}/cancel`, { status: 'delivered' }).expect(400);
  const { order } = (await cancel(asha, orderNo).expect(200)).body;
  assert.equal(order.status, 'cancelled');
  assert.equal(order.statusHistory.at(-1).by, undefined, 'customers are not told who');
  clean(order);
  await cancel(asha, orderNo).expect(200);
  assert.equal(await stockOf('raat', 7), before);
  assert.equal((await Order.findOne({ orderNo })).statusHistory.at(-1).by, 'customer');
});

test('only admins, only the status, and never without the CSRF token', async () => {
  const me = await admin();
  const customer = await visitor();
  const orderNo = await place(customer);
  for (const extra of [{ total: 1 }, { userId: 'x' }, { items: [] }, { role: 'admin' }]) await me.patch(`/api/admin/orders/${orderNo}`, { status: 'packed', ...extra }).expect(400);
  await me.patch(`/api/admin/orders/${orderNo}`, {}).expect(400);
  await me.agent.patch(`/api/admin/orders/${orderNo}`).send({ status: 'packed' }).expect(403);

  assert.equal((await customer.get('/api/admin/orders').expect(403)).body.error, 'Only admins can do this.');
  await customer.get(`/api/admin/orders/${orderNo}`).expect(403);
  await customer.get('/api/admin/orders/KD2222222222').expect(403);
  await customer.patch(`/api/admin/orders/${orderNo}`, { status: 'packed' }).expect(403);
  await request(makeApp()).get('/api/admin/orders').expect(401);
  await request(makeApp()).get(`/api/admin/orders/${orderNo}`).expect(401);
  // The rest of the back office still looks like it does not exist.
  await customer.get('/api/admin/stats').expect(404);
  await customer.get('/api/admin/products').expect(404);
  await customer.get('/api/admin/no-such-thing').expect(404);
  assert.equal((await Order.findOne({ orderNo })).status, 'placed');
});
