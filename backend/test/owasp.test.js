// The fixes from the OWASP audit (step 7.7): order caps, deep JSON, a refresh racing a logout, the
// 30-day login, the security log and the password list.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PASSWORD, makeApp, useDatabase, visitor } from './helpers.js';
import { readEnv } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { createSessions } from '../src/services/sessions.js';
import { newPassword } from '../src/schemas/auth.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';
import { Session } from '../src/models/Session.js';
import { User } from '../src/models/User.js';

useDatabase();

const DAY = 86_400_000;
const HOME = { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' };
const add = (me, slug, uk, qty = 1) => me.put('/api/cart/items', { slug, uk, qty, design: null }).expect(200);
const checkout = (me, key = randomUUID()) => me.agent.post('/api/orders').set('X-CSRF-Token', me.csrfToken).set('Idempotency-Key', key).send({ address: HOME });
const order = async (me) => {
  await add(me, 'raat', 7);
  return checkout(me);
};
const plenty = () => Product.updateMany({}, { $set: { 'sizes.$[].stock': 50 } });
const OPEN = 'You already have 3 open orders. Wait for one to ship or cancel one.';

test('K-01: a fourth open order is refused; shipped and cancelled orders do not count', async () => {
  await plenty();
  const me = await visitor();
  const made = [];
  for (let i = 0; i < 3; i++) made.push((await order(me)).body.order.orderNo);
  const before = (await Product.findOne({ slug: 'raat' })).sizes.find((s) => s.uk === 7).stock;
  const refused = await order(me);
  assert.equal(refused.status, 409);
  assert.equal(refused.body.error, OPEN);
  assert.equal((await Product.findOne({ slug: 'raat' })).sizes.find((s) => s.uk === 7).stock, before);
  await Order.updateOne({ orderNo: made[0] }, { status: 'packed' });
  assert.equal((await checkout(me)).status, 409); // packed is still open
  await Order.updateOne({ orderNo: made[0] }, { status: 'shipped' });
  assert.equal((await checkout(me)).status, 201);
  await me.post(`/api/orders/${made[1]}/cancel`).expect(200);
  assert.equal((await order(me)).status, 201);
});

test('K-01: checkouts at the same moment cannot pass the limit, and a double click still gives its order', async () => {
  await plenty();
  const me = await visitor();
  for (let i = 0; i < 2; i++) assert.equal((await order(me)).status, 201);
  await add(me, 'raat', 7);
  const two = await Promise.all([checkout(me), checkout(me)]);
  assert.deepEqual(two.map(({ status }) => status).sort(), [201, 409]);

  const other = await visitor();
  for (let i = 0; i < 2; i++) assert.equal((await order(other)).status, 201);
  await add(other, 'raat', 7);
  const key = randomUUID();
  const both = await Promise.all([checkout(other, key), checkout(other, key)]);
  assert.deepEqual(both.map(({ status }) => status).sort(), [200, 201]);
});

test('K-01: an order holds 10 pairs, not 11', async () => {
  await plenty();
  const me = await visitor();
  await add(me, 'raat', 7, 8);
  await add(me, 'aero', 8, 3);
  const refused = await checkout(me).expect(409);
  assert.equal(refused.body.error, 'An order can hold at most 10 pairs.');
  await add(me, 'aero', 8, 2);
  await checkout(me).expect(201);
});

test('K-05: very deep JSON answers 400 and the server carries on', async () => {
  const agent = request(makeApp());
  // 3000 for objects: 5000 of them would already be over the 20 KB body limit.
  for (const body of ['['.repeat(5000) + ']'.repeat(5000), '{"a":'.repeat(3000) + '1' + '}'.repeat(3000)]) {
    const res = await agent.post('/api/auth/login').set('Content-Type', 'application/json').send(body);
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'The request is nested too deeply.');
  }
  await agent.get('/health').expect(200);
});

const sessions = createSessions({ secret: 'k'.repeat(48) });
const login = async () => {
  const user = await User.create({ name: 'Race', email: `race-${randomUUID()}@example.com`, passwordHash: 'x' });
  return { user, ...(await sessions.start(user)) };
};

test('K-06: a logout or password change in the middle of a refresh leaves no live login', async () => {
  const ends = {
    logout: (row) => sessions.endFamily(row.family, 'logout'),
    password: (row) => sessions.endAllFor(row.userId, 'password'),
    'create-admin': (row) => Session.deleteMany({ userId: row.userId }),
  };
  const create = Session.create.bind(Session);
  for (const [name, end] of Object.entries(ends)) {
    const { user, refresh } = await login();
    const row = await Session.findOne({ userId: user._id });
    // The family is ended after the old token is retired and before the new row is saved.
    const hook = mock.method(Session, 'create', async (doc) => {
      await end(row);
      return create(doc);
    });
    assert.equal((await sessions.rotate(refresh)).status, 'invalid', name);
    hook.mock.restore();
    assert.ok(!(await sessions.familyLive(row.family)), name);
  }
});

test('K-11: a login ends 30 days after it began, however often it is refreshed', async () => {
  const { user, refresh } = await login();
  const since = new Date(Date.now() - 29 * DAY);
  await Session.updateMany({ userId: user._id }, { familyStart: since });
  const second = await sessions.rotate(refresh);
  assert.equal(second.status, 'ok');
  const row = await Session.findOne({ userId: user._id, revokedAt: null });
  assert.equal(row.familyStart.getTime(), since.getTime());
  assert.equal(row.expiresAt.getTime(), since.getTime() + 30 * DAY); // not 7 more days
  await Session.updateMany({ userId: user._id }, { familyStart: new Date(Date.now() - 31 * DAY) });
  assert.equal((await sessions.rotate(second.tokens.refresh)).status, 'invalid');
  assert.ok(!(await sessions.familyLive(row.family)));

  // A login from before familyStart counts from its token.
  const old = await login();
  await Session.updateMany({ userId: old.user._id }, { $unset: { familyStart: 1 } });
  assert.equal((await sessions.rotate(old.refresh)).status, 'ok');
});

test('K-07: failed logins, rate limits, admin refusals and token reuse are logged, without secrets', async () => {
  const lines = [];
  const env = readEnv({ NODE_ENV: 'test', MONGODB_URI: 'mongodb://x', JWT_SECRET: 'k'.repeat(48) });
  const agent = request.agent(createApp({ env, dbReady: () => true, log: { info: (line) => lines.push(line), error: () => {} } }));
  const { csrfToken } = (await agent.get('/api/auth/csrf')).body;
  const post = (path, body) => agent.post(path).set('X-CSRF-Token', csrfToken).send(body);
  const events = () => lines.map((line) => JSON.parse(line));
  const last = (event) => events().findLast((e) => e.event === event);

  const email = 'log-test-person@example.com';
  const signup = await post('/api/auth/signup', { name: 'Log', email, password: PASSWORD }).expect(201);
  const first = signup.headers['set-cookie'].find((c) => c.startsWith('kadam_rt=')).split(';')[0].slice('kadam_rt='.length);
  assert.equal(lines.length, 0);

  await post('/api/auth/login', { email, password: 'not-the-password-77' }).expect(401);
  const failed = last('login-failed');
  assert.deepEqual(Object.keys(failed).sort(), ['email', 'event', 'ip', 'requestId', 'route', 'time']);
  assert.equal(failed.email, 'lo***@example.com');
  assert.equal(failed.route, '/api/auth/login');
  assert.doesNotMatch(lines.join('\n'), /not-the-password-77|log-test-person/);

  await post('/api/auth/change-password', { currentPassword: 'not-the-password-77', newPassword: 'another good long one' }).expect(403);
  assert.equal(last('password-check-failed').route, '/api/auth/change-password');
  assert.equal(last('password-check-failed').email, 'lo***@example.com');
  assert.doesNotMatch(lines.join('\n'), /not-the-password-77|another good long one|log-test-person/);

  await agent.get('/api/admin/stats').expect(404);
  assert.equal(last('admin-refused').status, 404);
  await agent.get('/api/admin/users').expect(403);
  assert.equal(last('admin-refused').status, 403);

  await post('/api/auth/refresh').expect(200);
  await Session.updateMany({ reason: 'rotated' }, { revokedAt: new Date(Date.now() - 60_000) });
  await request(createApp({ env, dbReady: () => true, log: { info: (line) => lines.push(line), error: () => {} } }))
    .post('/api/auth/refresh').set('Cookie', `kadam_csrf=${csrfToken}; kadam_rt=${first}`).set('X-CSRF-Token', csrfToken).expect(401);
  assert.equal(last('refresh-reuse').route, '/api/auth/refresh');

  for (let i = 0; i < 9; i++) await post('/api/auth/login', { email: 'flood@example.com', password: 'wrong-again-77' });
  assert.equal(last('rate-limited').route, '/api/auth/login');
  assert.doesNotMatch(lines.join('\n'), /wrong-again-77|flood@example\.com/);
  assert.ok(!lines.join('\n').includes(first));
});

test('K-09: repeated characters, straight runs and listed passwords are refused', async () => {
  const refused = [
    '11111111', 'aaaaaaaa', 'AAAAaaaa', '        ', // one character
    '12345678', '87654321', '1234567890', 'abcdefgh', 'hgfedcba', 'qwertyui', 'asdfghjkl', 'poiuytrewq', // runs
    'password', 'PassWord123', 'iloveyou', 'kadam123', 'letmein1', 'jaishriram', // the list
  ];
  for (const password of refused) assert.equal(newPassword.safeParse(password).error?.issues.at(-1).message, 'This password is too easy to guess.', password);
  for (const password of [PASSWORD, 'kadam2026', 'aaaaaaab', '13572468x']) assert.ok(newPassword.safeParse(password).success, password);

  // Too short gets only the length message, also when it is a run or one character.
  for (const password of ['abc', '1111111']) assert.deepEqual(newPassword.safeParse(password).error.issues.map(({ message }) => message), ['Use at least 8 characters.'], password);

  const me = await visitor();
  const res = await me.post('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: 'abcdefgh' }).expect(400);
  assert.deepEqual(res.body.details, [{ field: 'body.newPassword', message: 'This password is too easy to guess.' }]);
  const own = await me.post('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: me.email.toUpperCase() }).expect(400);
  assert.deepEqual(own.body.details, [{ field: 'body.newPassword', message: 'Do not use your email as the password.' }]);
});
