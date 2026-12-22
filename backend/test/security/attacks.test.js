// Step 4.7: the attacks from the project brief, each against the whole app, each one must fail
// safely: refused with a plain answer, and nothing changed behind the refusal. SECURITY.md explains
// every protection in simple words. Run: cd backend && npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { PASSWORD, makeApp, useDatabase, visitor } from '../helpers.js';
import { Order } from '../../src/models/Order.js';
import { Product } from '../../src/models/Product.js';
import { User } from '../../src/models/User.js';

useDatabase();

const HOME = { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' };
const stockOf = async (slug, uk) => (await Product.findOne({ slug })).sizes.find((s) => s.uk === uk).stock;
const checkout = (me, body) => me.agent.post('/api/orders').set('X-CSRF-Token', me.csrfToken).set('Idempotency-Key', randomUUID()).send(body);
let n = 0;
const newEmail = () => `attacker${++n}-${Date.now()}@example.com`;

// A logged-out browser on `app` with a CSRF token, as an attacker's script would have.
async function browser(app = makeApp()) {
  const agent = request.agent(app);
  const { csrfToken } = (await agent.get('/api/auth/csrf')).body;
  const send = (method) => (path, body) => agent[method](path).set('X-CSRF-Token', csrfToken).send(body);
  return { agent, post: send('post'), patch: send('patch') };
}
// The answer without its request id, to compare two answers.
const bodyOf = (res) => ({ status: res.status, error: res.body.error });

test('1. A tampered checkout price is ignored: the server works out every rupee', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', { slug: 'raat', uk: 8, qty: 2, design: null, price: 1 }).expect(400);
  await me.put('/api/cart/items', { slug: 'raat', uk: 8, qty: 2, design: null }).expect(200);
  const before = await stockOf('raat', 8);
  for (const tampered of [{ total: 1 }, { subtotal: 1 }, { shipping: -5000 }, { items: [{ slug: 'raat', price: 1 }] }, { discount: 100 }]) {
    await checkout(me, { address: HOME, ...tampered }).expect(400);
  }
  assert.equal(await Order.countDocuments({ 'items.slug': 'raat', total: 1 }), 0);
  assert.equal(await stockOf('raat', 8), before, 'a refused checkout changes no stock');
  const { order } = (await checkout(me, { address: HOME }).expect(201)).body;
  assert.equal(order.total, 2 * (await Product.findOne({ slug: 'raat' })).price);
});

test("2. Another user's orders cannot be seen: 404, exactly like an order that does not exist", async () => {
  const asha = await visitor();
  const ravi = await visitor();
  await asha.put('/api/cart/items', { slug: 'kesar', uk: 8, qty: 1, design: null }).expect(200);
  const { order } = (await checkout(asha, { address: HOME }).expect(201)).body;
  const theirs = await ravi.get(`/api/orders/${order.orderNo}`);
  const missing = await ravi.get('/api/orders/KD2222222222');
  assert.deepEqual(bodyOf(theirs), { status: 404, error: 'That order was not found.' });
  assert.deepEqual(bodyOf(theirs), bodyOf(missing), 'nothing tells "exists" from "does not exist"');
  assert.deepEqual((await ravi.get('/api/orders')).body.orders, []);
  await ravi.get(`/api/orders?userId=${order.orderNo}`).expect(400); // no way to name another owner
  await request(makeApp()).get(`/api/orders/${order.orderNo}`).expect(401);
});

test('3. Admin routes as a normal user: 404 (orders, users and the audit log: 403), and the role is read from the database every time', async () => {
  await request(makeApp()).get('/api/admin/stats').expect(401);
  const me = await visitor();
  // Orders answer 403 (owner's decision), and a customer changes nothing there, not even their own.
  await me.put('/api/cart/items', { slug: 'aero', uk: 8, qty: 1, design: null }).expect(200);
  const { order } = (await checkout(me, { address: HOME }).expect(201)).body;
  const stock = await stockOf('aero', 8);
  await me.get('/api/admin/orders').expect(403);
  await me.get(`/api/admin/orders/${order.orderNo}`).expect(403);
  for (const status of ['packed', 'cancelled']) await me.patch(`/api/admin/orders/${order.orderNo}`, { status }).expect(403);
  assert.equal((await Order.findOne({ orderNo: order.orderNo })).status, 'placed');
  assert.equal(await stockOf('aero', 8), stock);
  // Accounts too: a customer can neither list them nor suspend anyone.
  const other = await visitor();
  const target = await User.findOne({ email: other.email });
  await me.get('/api/admin/users').expect(403);
  await me.patch(`/api/admin/users/${target.id}/status`, { status: 'suspended' }).expect(403);
  assert.equal((await User.findById(target.id)).status, 'active');
  await me.get('/api/admin/audit').expect(403); // nor read what admins did
  // A guest, even with a CSRF token, is asked to log in and changes nothing.
  const guest = await browser();
  for (const path of ['orders', 'users', 'audit']) await guest.agent.get(`/api/admin/${path}`).expect(401);
  await guest.patch(`/api/admin/orders/${order.orderNo}`, { status: 'cancelled' }).expect(401);
  await guest.patch(`/api/admin/users/${target.id}/status`, { status: 'suspended' }).expect(401);
  assert.equal((await Order.findOne({ orderNo: order.orderNo })).status, 'placed');
  assert.equal(await stockOf('aero', 8), stock);
  assert.equal((await User.findById(target.id)).status, 'active');
  const asCustomer = await me.get('/api/admin/stats');
  assert.deepEqual(bodyOf(asCustomer), bodyOf(await me.get('/api/no-such-thing')), 'looks like an address that does not exist');
  // A token that claims to be an admin, signed with a guessed secret, is not a login at all.
  const forged = jwt.sign({ sub: 'x', role: 'admin' }, 'secret', { issuer: 'kadam', audience: 'kadam-api' });
  await request(makeApp()).get('/api/admin/stats').set('Cookie', `kadam_at=${forged}`).expect(401);
  // Promoted in the database: the same login works at once. Demoted: it stops at once.
  await User.updateOne({ email: me.email }, { role: 'admin' });
  const stats = (await me.get('/api/admin/stats').expect(200)).body;
  assert.equal(stats.products, 16);
  await me.get('/api/admin/stats?days=1').expect(400); // the route takes no input
  await User.updateOne({ email: me.email }, { role: 'customer' });
  await me.get('/api/admin/stats').expect(404);
});

test('4. NoSQL injection in login is refused before it reaches the database', async () => {
  const me = await visitor(); // a real account the attack would like to enter
  const b = await browser();
  for (const body of [
    { email: { $ne: null }, password: { $ne: null } },
    { email: me.email, password: { $gt: '' } },
    { email: { $regex: '.*' }, password: 'x' },
    { email: [me.email], password: PASSWORD },
    { email: me.email, password: PASSWORD, $where: 'return true' },
  ]) {
    const res = await b.post('/api/auth/login', body).expect(400);
    assert.equal(res.headers['set-cookie']?.some((c) => c.startsWith('kadam_at=')) ?? false, false, 'no login cookie');
  }
  // Operators hidden in the address are plain text (simple query parser) or refused.
  await b.agent.get('/api/products?q[$ne]=x').expect(400);
});

test('5. Login brute force stops at the rate limit, per account and per address', async () => {
  const me = await visitor();
  const b = await browser();
  for (let i = 0; i < 8; i++) await b.post('/api/auth/login', { email: me.email, password: `guess ${i}` }).expect(401);
  // Even the right password is refused now: a guesser cannot tell when they found it.
  await b.post('/api/auth/login', { email: me.email, password: PASSWORD }).expect(429);
  // Spraying many accounts from one address: 30 tries per 15 minutes in all.
  const spray = await browser();
  for (let i = 0; i < 30; i++) await spray.post('/api/auth/login', { email: newEmail(), password: 'password1' }).expect(401);
  await spray.post('/api/auth/login', { email: newEmail(), password: 'password1' }).expect(429);
});

test('6. Signup with role=admin is refused, and every new account is a customer', async () => {
  const b = await browser();
  for (const extra of [{ role: 'admin' }, { isAdmin: true }, { status: 'active', role: 'admin' }, { _id: '64b000000000000000000000' }]) {
    const email = newEmail();
    await b.post('/api/auth/signup', { name: 'Mallory', email, password: PASSWORD, ...extra }).expect(400);
    assert.equal(await User.countDocuments({ email }), 0, 'no account was made');
  }
  const email = newEmail();
  const made = (await b.post('/api/auth/signup', { name: 'Mallory', email, password: PASSWORD }).expect(201)).body.user;
  assert.equal(made.role, 'customer');
  // Nor can a customer promote themselves later.
  const me = await visitor();
  await me.patch('/api/me', { name: 'Me', role: 'admin' }).expect(400);
  assert.equal((await User.findOne({ email: me.email })).role, 'customer');
  // Not through the back office either: even a real admin has no way to set a role.
  const boss = await visitor();
  await User.updateOne({ email: boss.email }, { role: 'admin' });
  const target = await User.findOne({ email: me.email });
  for (const body of [{ role: 'admin' }, { status: 'active', role: 'admin' }]) await boss.patch(`/api/admin/users/${target.id}/status`, body).expect(400);
  assert.equal((await User.findById(target.id)).role, 'customer');
});

test('7. No answer ever contains a password hash, a token or a user id', async () => {
  const me = await visitor();
  const b = await browser();
  const answers = [
    await me.get('/api/me'),
    await me.patch('/api/me', { name: 'Renamed' }),
    await b.post('/api/auth/login', { email: me.email, password: PASSWORD }),
    await b.post('/api/auth/signup', { name: 'New', email: newEmail(), password: PASSWORD }),
    await me.put('/api/cart/items', { slug: 'aero', uk: 9, qty: 1, design: null }),
    await me.put('/api/wishlist/aero'),
    await me.post('/api/designs', { slug: 'aero', code: 'b........' }),
    await checkout(me, { address: HOME }),
    await me.get('/api/orders'),
  ];
  const owner = await User.findOne({ email: me.email }).select('+passwordHash');
  for (const res of answers) {
    assert.ok(res.status < 300, `${res.req.path} answered ${res.status}`);
    const text = JSON.stringify(res.body);
    for (const secret of ['passwordHash', '$2b$', 'tokenHash', 'idempotencyKey', 'userId', '"_id"', '__v', owner.passwordHash, owner.id]) {
      assert.ok(!text.includes(secret), `${res.req.path} leaked ${secret === owner.id ? 'the user id' : secret}`);
    }
  }
});

test("8. Guessing another person's design or order id gets nothing", async () => {
  const asha = await visitor();
  const ravi = await visitor();
  const design = (await asha.post('/api/designs', { slug: 'neem', code: '.c.......' }).expect(201)).body.design;
  await ravi.patch(`/api/designs/${design.id}`, { title: 'mine now' }).expect(404);
  await ravi.del(`/api/designs/${design.id}`).expect(404);
  // Random order numbers and share links: well-formed guesses all miss.
  const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const pick = (from, length) => Array.from({ length }, () => from[Math.floor(Math.random() * from.length)]).join('');
  for (let i = 0; i < 20; i++) await ravi.get(`/api/orders/KD${pick(letters, 10)}`).expect(404);
  const share = makeApp();
  const urlSafe = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  for (let i = 0; i < 20; i++) await request(share).get(`/api/share/${pick(urlSafe, 21)}`).expect(404);
  // The real link works, and shows only the design.
  const shown = (await request(share).get(`/api/share/${design.shareId}`).expect(200)).body.design;
  assert.deepEqual(Object.keys(shown).sort(), ['code', 'hindi', 'name', 'slug', 'type']);
});

test('9. A search with a very long string is refused', async () => {
  const app = makeApp();
  for (const length of [41, 500, 5000]) {
    const res = await request(app).get(`/api/products?q=${'a'.repeat(length)}`).expect(400);
    assert.ok(!JSON.stringify(res.body).includes('aaaaaaaaaa'), 'the answer does not echo the input');
  }
  // A huge body is refused before it is read into memory.
  const b = await browser(app);
  await b.post('/api/auth/login', { email: 'a@example.com', password: 'x'.repeat(30_000) }).expect(413);
});

test('10. A role, user id, price, total or stock smuggled into any body is refused, with no effect', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', { slug: 'raat', uk: 9, qty: 1, design: null }).expect(200);
  const before = { stock: await stockOf('raat', 9), orders: await Order.countDocuments() };
  const price = (await Product.findOne({ slug: 'raat' })).price;
  const extras = [{ role: 'admin' }, { isAdmin: true }, { userId: '64b000000000000000000000' }, { price: 1 }, { total: 1 }, { stock: 999 }];
  const b = await browser();
  const email = newEmail();
  for (const extra of extras) {
    await b.post('/api/auth/signup', { name: 'Mallory', email, password: PASSWORD, ...extra }).expect(400);
    await me.patch('/api/me', { name: 'Smuggler', ...extra }).expect(400);
    await me.put('/api/cart/items', { slug: 'raat', uk: 9, qty: 2, design: null, ...extra }).expect(400);
    await checkout(me, { address: HOME, ...extra }).expect(400);
    await me.post('/api/designs', { slug: 'aero', code: 'b........', ...extra }).expect(400);
  }
  assert.equal(await User.countDocuments({ email }), 0);
  const user = await User.findOne({ email: me.email });
  assert.deepEqual([user.role, user.name], ['customer', 'Visitor']);
  assert.equal((await me.get('/api/cart')).body.pairs, 1);
  assert.deepEqual((await me.get('/api/designs')).body.designs, []);
  assert.deepEqual({ stock: await stockOf('raat', 9), orders: await Order.countDocuments() }, before);
  // The admin PATCH routes are as strict (a shoe's price is the one field here an admin may set).
  const { order } = (await checkout(me, { address: HOME }).expect(201)).body;
  const boss = await visitor();
  await User.updateOne({ email: boss.email }, { role: 'admin' });
  for (const extra of extras) {
    await boss.patch(`/api/admin/orders/${order.orderNo}`, { status: 'packed', ...extra }).expect(400);
    await boss.patch(`/api/admin/users/${user.id}/status`, { status: 'suspended', ...extra }).expect(400);
    if (!('price' in extra)) await boss.patch('/api/admin/products/raat', { line: 'Changed.', ...extra }).expect(400);
  }
  assert.equal((await Order.findOne({ orderNo: order.orderNo })).status, 'placed');
  const after = await User.findById(user.id);
  assert.deepEqual([after.role, after.status], ['customer', 'active']);
  const shoe = await Product.findOne({ slug: 'raat' });
  assert.equal(shoe.price, price);
  assert.notEqual(shoe.line, 'Changed.');
});

test('11. A crafted "j:" cookie, which the cookie reader turns into an object, counts as missing', async () => {
  const app = makeApp();
  const token = (await request(app).get('/api/auth/csrf')).body.csrfToken;
  const post = (path, extra) => request(app).post(path).set('Cookie', `kadam_csrf=${token}; ${extra}`).set('X-CSRF-Token', token);
  for (const odd of ['j:{}', 'j:[]', 'j:{"a":1}', 'j:5']) {
    await post('/api/auth/refresh', `kadam_rt=${odd}`).expect(401);
    await post('/api/auth/logout', `kadam_rt=${odd}; kadam_at=${odd}`).expect(204);
    await request(app).get('/api/me').set('Cookie', `kadam_at=${odd}`).expect(401);
    const session = await request(app).get('/api/auth/session').set('Cookie', `kadam_at=${odd}; kadam_rt=${odd}`).expect(200);
    assert.deepEqual(session.body, { user: null, renew: false });
    await request(app).post('/api/auth/logout').set('Cookie', `kadam_csrf=${odd}`).set('X-CSRF-Token', odd).expect(403);
    await request(app).get('/api/auth/csrf').set('Cookie', `kadam_csrf=${odd}`).expect(200);
  }
});
