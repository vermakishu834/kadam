// Addresses and the demo checkout (step 4.5). Catalogue stock at the start: Raat UK 7 has 8 pairs,
// Badal UK 5 has 1, Lehar is ₹4,799.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { visitor } from './helpers.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';
import { Cart } from '../src/models/Cart.js';
import { placeOrder } from '../src/services/checkout.js';

import { useDatabase } from './helpers.js';
useDatabase();

const HOME = { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' };
const stockOf = async (slug, uk) => (await Product.findOne({ slug })).sizes.find((s) => s.uk === uk).stock;
const checkout = (me, body = { address: HOME }, key = randomUUID()) => me.agent.post('/api/orders').set('X-CSRF-Token', me.csrfToken).set('Idempotency-Key', key).send(body);
const add = (me, slug, uk, qty = 1) => me.put('/api/cart/items', { slug, uk, qty, design: null }).expect(200);

test('checkout needs a login, a CSRF token and an Idempotency-Key', async () => {
  const me = await visitor();
  await add(me, 'aero', 8);
  await me.agent.post('/api/orders').set('Idempotency-Key', randomUUID()).send({ address: HOME }).expect(403);
  const res = await me.post('/api/orders', { address: HOME }).expect(400);
  assert.match(res.body.error, /Idempotency-Key/);
});

test('an empty bag cannot be ordered', async () => {
  const me = await visitor();
  assert.equal((await checkout(me).expect(409)).body.error, 'Your bag is empty.');
});

test('an order: stock falls, the bag empties, money is worked out on the server', async () => {
  const me = await visitor();
  const before = await stockOf('raat', 7);
  await add(me, 'raat', 7, 2);
  await checkout(me, { address: HOME, total: 1 }).expect(400); // no money fields from the browser
  const { order } = (await checkout(me).expect(201)).body;
  assert.match(order.orderNo, /^KD[2-9A-HJKMNP-Z]{10}$/);
  assert.equal(order.status, 'placed');
  assert.equal(order.subtotal, 2 * 5499);
  assert.equal(order.total, order.subtotal + order.shipping);
  assert.equal(order.demo, true);
  for (const hidden of ['_id', 'userId', 'idempotencyKey']) assert.equal(order[hidden], undefined, hidden);
  assert.equal(await stockOf('raat', 7), before - 2);
  assert.deepEqual((await me.get('/api/cart')).body.items, []);

  // The order keeps its prices: a later change rewrites nothing.
  await Product.updateOne({ slug: 'raat' }, { price: 9999 });
  assert.equal((await me.get(`/api/orders/${order.orderNo}`).expect(200)).body.order.items[0].price, 5499);
  await Product.updateOne({ slug: 'raat' }, { price: 5499 });
});

test('a double click makes one order, sent one after the other or at the same moment', async () => {
  const me = await visitor();
  await add(me, 'lehar', 9);
  const before = await stockOf('lehar', 9);
  const key = randomUUID();
  const first = await checkout(me, undefined, key).expect(201);
  const again = await checkout(me, undefined, key).expect(200);
  assert.equal(again.body.order.orderNo, first.body.order.orderNo);

  const other = await visitor();
  await add(other, 'lehar', 9);
  const same = randomUUID();
  const both = await Promise.all([checkout(other, undefined, same), checkout(other, undefined, same)]);
  assert.deepEqual(both.map(({ status }) => status).sort(), [200, 201]);
  assert.equal(both[0].body.order.orderNo, both[1].body.order.orderNo);
  assert.equal(await stockOf('lehar', 9), before - 2);
});

test('a retry whose first request commits just after the key lookup gets that order, not "Your bag is empty."', async () => {
  const me = await visitor();
  await add(me, 'aero', 8);
  const key = randomUUID();
  let first;
  // The second request has looked up the key and is about to read the cart: the first one runs now.
  const hook = mock.method(Cart, 'findOne', async (filter) => {
    hook.mock.restore();
    first = (await checkout(me, undefined, key).expect(201)).body.order;
    return Cart.findOne(filter);
  });
  const second = await checkout(me, undefined, key).expect(200);
  assert.equal(second.body.order.orderNo, first.orderNo);
});

test('two buyers, one last pair: exactly one gets it, stock never goes below zero', async () => {
  assert.equal(await stockOf('badal', 5), 1);
  const [asha, ravi] = await Promise.all([visitor(), visitor()]);
  await add(asha, 'badal', 5);
  await add(ravi, 'badal', 5);
  const results = await Promise.all([checkout(asha), checkout(ravi)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
  assert.match(results.find(({ status }) => status === 409).body.error, /sold out/);
  assert.equal(await stockOf('badal', 5), 0);
  assert.equal(await Order.countDocuments({ 'items.slug': 'badal' }), 1);
});

test('a bag with a line that cannot be bought is refused and the line is named', async () => {
  const me = await visitor();
  await add(me, 'gehu', 8);
  await Product.updateOne({ slug: 'gehu' }, { active: false });
  const res = await checkout(me).expect(409);
  assert.deepEqual(res.body.details, [{ slug: 'gehu', uk: 8, problem: 'This shoe is no longer sold.' }]);
  await Product.updateOne({ slug: 'gehu' }, { active: true });
});

test('orders are private: someone else gets 404, and the list holds only your own', async () => {
  const asha = await visitor();
  const ravi = await visitor();
  await add(asha, 'kesar', 9);
  const { order } = (await checkout(asha).expect(201)).body;
  await ravi.get(`/api/orders/${order.orderNo}`).expect(404);
  await ravi.get('/api/orders/KD2222222222').expect(404); // the same answer as for someone else's
  await ravi.get('/api/orders/not-an-order').expect(400);
  assert.deepEqual((await ravi.get('/api/orders').expect(200)).body.orders, []);
  assert.deepEqual((await asha.get('/api/orders').expect(200)).body.orders.map(({ orderNo }) => orderNo), [order.orderNo]);
});

test('addresses: add, change, remove, at most five, only your own', async () => {
  const me = await visitor();
  await me.post('/api/me/addresses', { ...HOME, pin: '012345' }).expect(400);
  await me.post('/api/me/addresses', { ...HOME, phone: '12345' }).expect(400);
  const [saved] = (await me.post('/api/me/addresses', HOME).expect(201)).body.addresses;
  assert.equal((await me.patch(`/api/me/addresses/${saved.id}`, { city: 'Jodhpur' }).expect(200)).body.addresses[0].city, 'Jodhpur');
  for (let i = 0; i < 4; i++) await me.post('/api/me/addresses', HOME).expect(201);
  await me.post('/api/me/addresses', HOME).expect(409);

  // Checkout with a saved address keeps a copy; someone else's address id is not found.
  await add(me, 'neem', 8);
  const { order } = (await checkout(me, { addressId: saved.id }).expect(201)).body;
  assert.equal(order.address.city, 'Jodhpur');
  const other = await visitor();
  await add(other, 'neem', 8);
  await checkout(other, { addressId: saved.id }).expect(404);
  await other.patch(`/api/me/addresses/${saved.id}`, { city: 'X' }).expect(404);
  await checkout(other, { addressId: saved.id, address: HOME }).expect(400); // one or the other

  await me.del(`/api/me/addresses/${saved.id}`).expect(200);
  assert.equal((await me.get('/api/me/addresses')).body.addresses.length, 4);
  assert.equal((await me.get(`/api/orders/${order.orderNo}`)).body.order.address.city, 'Jodhpur');
});

test('an account suspended while its checkout is on the way places no order', async () => {
  const me = await visitor();
  await add(me, 'gehu', 8);
  const user = await User.findOne({ email: me.email }); // as authenticate read it, still active
  await User.updateOne({ _id: user._id }, { status: 'suspended' });
  const before = await stockOf('gehu', 8);
  await assert.rejects(placeOrder(user, HOME, randomUUID()), { status: 401, message: 'Log in to continue.' });
  assert.equal(await stockOf('gehu', 8), before);
  assert.equal(await Order.countDocuments({ userId: user._id }), 0);
  assert.equal((await Cart.findOne({ userId: user._id })).items.length, 1);
});

test('checkout and cancel stop at 10 tries per 15 minutes per account', async () => {
  const me = await visitor();
  for (let i = 0; i < 10; i++) {
    await me.post('/api/orders', {}).expect(400);
    await me.post('/api/orders/KD2222222222/cancel').expect(404);
  }
  await me.post('/api/orders', {}).expect(429);
  await me.post('/api/orders/KD2222222222/cancel').expect(429);
});
