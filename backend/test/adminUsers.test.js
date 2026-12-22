// Admin customers (step 6.4c): the list, suspend and reactivate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { PASSWORD, makeApp, useDatabase, visitor } from './helpers.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';

useDatabase();

const account = (me) => User.findOne({ email: me.email });
async function admin() {
  const me = await visitor();
  await User.updateOne({ email: me.email }, { role: 'admin' });
  return me;
}
const setStatus = (me, id, body) => me.patch(`/api/admin/users/${id}/status`, body);
async function logIn(email) {
  const agent = request.agent(makeApp());
  const { csrfToken } = (await agent.get('/api/auth/csrf')).body;
  return agent.post('/api/auth/login').set('X-CSRF-Token', csrfToken).send({ email, password: PASSWORD });
}

test('list: masked emails only, order counts, search, status filter, pages', async () => {
  const me = await admin();
  const asha = await visitor();
  await asha.patch('/api/me', { name: 'Asha (Rao)' }).expect(200);
  await asha.put('/api/cart/items', { slug: 'aero', uk: 8, qty: 1, design: null }).expect(200);
  await asha.agent.post('/api/orders').set('X-CSRF-Token', asha.csrfToken).set('Idempotency-Key', 'k'.repeat(20))
    .send({ address: { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' } }).expect(201);
  assert.equal(await Order.countDocuments(), 1);

  const list = (await me.get('/api/admin/users').expect(200)).body;
  assert.deepEqual([list.total, list.pages, list.page, list.demo], [2, 1, 1, true]);
  const [first, second] = list.users;
  assert.deepEqual(Object.keys(first).sort(), ['customer', 'id', 'joinedAt', 'name', 'orders', 'role', 'status']);
  assert.deepEqual([first.name, first.orders, first.role, first.status], ['Asha (Rao)', 1, 'customer', 'active'], 'newest first');
  assert.deepEqual([second.orders, second.role], [0, 'admin']);
  assert.match(first.customer, /^vi\*\*\*@example\.com$/);
  const text = JSON.stringify(list);
  for (const secret of [asha.email, me.email, '$2b$', 'passwordHash', 'tokenHash', 'addresses', 'wishlist', 'Stepwell', '"_id"', '__v']) assert.ok(!text.includes(secret), `leaked ${secret}`);

  const names = async (query) => (await me.get(`/api/admin/users?${query}`).expect(200)).body.users.map((u) => u.name);
  assert.deepEqual(await names('q=(rao)'), ['Asha (Rao)']);
  assert.deepEqual(await names(`q=${asha.email.split('@')[0].toUpperCase()}`), ['Asha (Rao)']);
  assert.deepEqual(await names('q=.*'), [], 'matched as plain text');
  assert.deepEqual(await names('status=suspended'), []);
  assert.equal((await names('status=active')).length, 2);

  await User.collection.insertMany(Array.from({ length: 19 }, (_, i) => ({ name: `Old ${i}`, email: `old${i}@example.com`, role: 'customer', status: 'suspended', createdAt: new Date(2020, 0, i + 1) })));
  const page2 = (await me.get('/api/admin/users?page=2').expect(200)).body;
  assert.deepEqual([page2.total, page2.pages, page2.users.length], [21, 2, 1]);
  assert.equal((await me.get('/api/admin/users?status=suspended').expect(200)).body.total, 19);
  await me.get('/api/admin/products?q=%00').expect(400);
  await setStatus(me, '%ZZ', { status: 'suspended' }).expect(400);
  for (const query of ['q=%00', 'q=a%7F', `q=${'a'.repeat(41)}`, 'status=banned', 'page=0', 'role=admin', 'q[$ne]=x']) await me.get(`/api/admin/users?${query}`).expect(400);
});

test('suspend ends every login at once; reactivate lets the user log in again', async () => {
  const me = await admin();
  const ravi = await visitor();
  const { id } = await account(ravi);
  for (let i = 0; i < 2; i++) assert.equal((await setStatus(me, id, { status: 'suspended' }).expect(200)).body.user.status, 'suspended');
  await ravi.get('/api/me').expect(401);
  await ravi.post('/api/auth/refresh').expect(401);
  assert.equal((await logIn(ravi.email)).body.error, 'This account is suspended.');

  assert.equal((await setStatus(me, id, { status: 'active' }).expect(200)).body.user.status, 'active');
  await ravi.get('/api/me').expect(401); // the old login stays ended
  assert.equal((await logIn(ravi.email)).status, 200);
});

test('only the status, never an admin, never an unknown id', async () => {
  const me = await admin();
  const other = await admin();
  const customer = await visitor();
  const { id } = await account(customer);
  for (const extra of [{ role: 'admin' }, { isAdmin: true }, { email: 'x@example.com' }, { password: PASSWORD }, { name: 'X' }]) {
    await setStatus(me, id, { status: 'suspended', ...extra }).expect(400);
  }
  for (const body of [{}, { role: 'admin' }, { status: 'banned' }]) await setStatus(me, id, body).expect(400);
  const after = await account(customer);
  assert.deepEqual([after.role, after.status, after.name], ['customer', 'active', 'Visitor']);

  for (const target of [me, other]) {
    for (const status of ['suspended', 'active']) {
      const res = await setStatus(me, (await account(target)).id, { status }).expect(409);
      assert.equal(res.body.error, 'Admins cannot be suspended here.');
    }
    assert.equal((await account(target)).status, 'active');
    await target.get('/api/me').expect(200);
  }
  for (const bad of ['nonsense', '123456789012', 'z'.repeat(24), '64b000000000000000000000']) await setStatus(me, bad, { status: 'suspended' }).expect(404);
});

test('customers get 403, guests 401, and a change needs the CSRF token', async () => {
  const me = await admin();
  const customer = await visitor();
  const { id } = await account(customer);
  assert.equal((await customer.get('/api/admin/users').expect(403)).body.error, 'Only admins can do this.');
  await setStatus(customer, id, { status: 'suspended' }).expect(403);
  await request(makeApp()).get('/api/admin/users').expect(401);
  await me.agent.patch(`/api/admin/users/${id}/status`).send({ status: 'suspended' }).expect(403);
  assert.equal((await account(customer)).status, 'active');
});
