// Accounts and logins (step 4.2), tested against a throwaway private MongoDB.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { readEnv } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { startLocalDb } from '../src/config/localDb.js';
import { closeDb, connectDb } from '../src/config/db.js';
import { requireAdmin } from '../src/middleware/auth.js';
import { Session } from '../src/models/Session.js';
import { User } from '../src/models/User.js';

const env = readEnv({ NODE_ENV: 'test', MONGODB_URI: 'mongodb://x', JWT_SECRET: 'k'.repeat(48) });
const make = () => createApp({ env, dbReady: () => true, log: { error: () => {} } });
let db;
let app;
before(async () => {
  db = await startLocalDb({ keep: false });
  await connectDb(db.uri);
  await Promise.all([User.init(), Session.init()]); // unique indexes exist before the race tests
  app = make();
});
after(async () => {
  await closeDb();
  await db.stop();
});

let counter = 0;
const newEmail = () => `walker${++counter}@example.com`;
const PASSWORD = 'one step, then the next';

// A browser: keeps its cookies and sends the CSRF token on every change.
async function browser(target = app) {
  const agent = request.agent(target);
  const { csrfToken } = (await agent.get('/api/auth/csrf').expect(200)).body;
  const send = (method, path, body) => agent[method](path).set('X-CSRF-Token', csrfToken).send(body);
  return { agent, csrfToken, post: (path, body) => send('post', path, body), patch: (path, body) => send('patch', path, body) };
}
// Each new account signs up through its own app, or signup's limit (10 per hour per address) would
// stop the tests. The apps share the database, so tokens work on all of them.
async function signedUp(email = newEmail(), password = PASSWORD) {
  const b = await browser(make());
  const res = await b.post('/api/auth/signup', { name: 'Asha', email, password }).expect(201);
  return { ...b, email, res };
}
const cookie = (res, name) => res.headers['set-cookie']?.find((line) => line.startsWith(`${name}=`))?.split(';')[0].slice(name.length + 1);

test('changes need the CSRF token from our cookie', async () => {
  await request(app).post('/api/auth/signup').send({ name: 'A', email: newEmail(), password: PASSWORD }).expect(403);
  const { agent } = await browser();
  await agent.post('/api/auth/signup').set('X-CSRF-Token', 'guessed').send({ name: 'A', email: newEmail(), password: PASSWORD }).expect(403);
});

test('signup makes a customer, sets safe cookies and returns no secrets', async () => {
  const { res, email } = await signedUp();
  assert.deepEqual(Object.keys(res.body.user).sort(), ['createdAt', 'email', 'name', 'role']);
  assert.equal(res.body.user.role, 'customer');
  assert.equal(res.body.user.email, email);
  for (const line of res.headers['set-cookie']) {
    assert.match(line, /HttpOnly/);
    assert.match(line, /SameSite=Strict/);
  }
  assert.match(res.headers['set-cookie'].find((line) => line.startsWith('kadam_rt=')), /Path=\/api\/auth/);
});

test('nobody can sign up as an admin or send other fields', async () => {
  const b = await browser();
  const email = newEmail();
  const res = await b.post('/api/auth/signup', { name: 'Eve', email, password: PASSWORD, role: 'admin' }).expect(400);
  assert.match(JSON.stringify(res.body.details), /role|Unrecognized/i);
  assert.equal(await User.exists({ email }), null);
});

test('password rules: 8 characters, at most 72 bytes, not a common one', async () => {
  const b = await browser();
  await b.post('/api/auth/signup', { name: 'A', email: newEmail(), password: 'short' }).expect(400);
  await b.post('/api/auth/signup', { name: 'A', email: newEmail(), password: 'क'.repeat(25) }).expect(400); // 75 bytes
  await b.post('/api/auth/signup', { name: 'A', email: newEmail(), password: 'Password' }).expect(400);
});

test('the same email cannot sign up twice, even at the same moment', async () => {
  const email = newEmail();
  const b = await browser();
  const results = await Promise.all([1, 2].map(() => b.post('/api/auth/signup', { name: 'A', email: email.toUpperCase(), password: PASSWORD })));
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
});

test('a wrong email and a wrong password get the same answer, in about the same time', async () => {
  const { email } = await signedUp();
  const b = await browser();
  const time = async (body) => {
    const start = performance.now();
    const res = await b.post('/api/auth/login', body);
    return { res, ms: performance.now() - start };
  };
  const wrongPassword = await time({ email, password: 'not my password' });
  const noAccount = await time({ email: newEmail(), password: 'not my password' });
  assert.equal(wrongPassword.res.status, 401);
  assert.equal(noAccount.res.status, 401);
  assert.equal(wrongPassword.res.body.error, noAccount.res.body.error);
  assert.ok(noAccount.ms > 100, `an unknown email answered in ${noAccount.ms} ms: bcrypt was skipped`);
});

test('/api/me needs a login and shows only your own account', async () => {
  await request(app).get('/api/me').expect(401);
  const { agent, email, patch } = await signedUp();
  assert.equal((await agent.get('/api/me').expect(200)).body.user.email, email);
  assert.equal((await patch('/api/me', { name: 'Asha Rao' }).expect(200)).body.user.name, 'Asha Rao');
  await patch('/api/me', { role: 'admin' }).expect(400);
  await patch('/api/me', { name: 'x', email: 'other@example.com' }).expect(400);
});

test('forged access tokens are refused', async () => {
  const { res } = await signedUp();
  const { sub, fam } = jwt.decode(cookie(res, 'kadam_at'));
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ sub, fam, iss: 'kadam', aud: 'kadam-api', exp: Date.now() / 1000 + 600 })).toString('base64url');
  await request(app).get('/api/me').set('Cookie', `kadam_at=${header}.${body}.`).expect(401);
  const otherSecret = jwt.sign({ fam }, 'z'.repeat(48), { subject: sub, issuer: 'kadam', audience: 'kadam-api' });
  await request(app).get('/api/me').set('Cookie', `kadam_at=${otherSecret}`).expect(401);
});

test('refresh hands out a new token; a stolen old one ends the whole login', async () => {
  const { res, agent, post, csrfToken } = await signedUp();
  const first = cookie(res, 'kadam_rt');
  const refreshed = await post('/api/auth/refresh').expect(200);
  const second = cookie(refreshed, 'kadam_rt');
  assert.notEqual(first, second);

  // Within a few seconds the old token only says "already refreshed" (two tabs), it ends nothing.
  const replay = () => request(app).post('/api/auth/refresh').set('Cookie', `kadam_rt=${first}; kadam_csrf=${csrfToken}`).set('X-CSRF-Token', csrfToken);
  await replay().expect(409);
  await agent.get('/api/me').expect(200);

  // Later, the same old token is theft: every token of this login stops working.
  await Session.updateMany({ reason: 'rotated' }, { revokedAt: new Date(Date.now() - 60_000) });
  await replay().expect(401);
  await post('/api/auth/refresh').expect(401);
  await agent.get('/api/me').expect(401);
});

test('logout ends the login at once, even before the access token expires', async () => {
  const { res, agent, post } = await signedUp();
  const access = cookie(res, 'kadam_at');
  await post('/api/auth/logout').expect(204);
  await agent.get('/api/me').expect(401);
  await request(app).get('/api/me').set('Cookie', `kadam_at=${access}`).expect(401);
});

test('changing the password logs out every other device', async () => {
  const { email, agent: phone } = await signedUp();
  const laptop = await browser();
  await laptop.post('/api/auth/login', { email, password: PASSWORD }).expect(200);
  await laptop.post('/api/auth/change-password', { currentPassword: 'wrong one', newPassword: 'a brand new step' }).expect(403);
  await laptop.post('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: 'a brand new step' }).expect(200);
  await laptop.agent.get('/api/me').expect(200);
  await phone.get('/api/me').expect(401);
  const b = await browser();
  await b.post('/api/auth/login', { email, password: PASSWORD }).expect(401);
  await b.post('/api/auth/login', { email, password: 'a brand new step' }).expect(200);
});

test('a suspended account stops working at once', async () => {
  const { email, agent, post } = await signedUp();
  await User.updateOne({ email }, { status: 'suspended' });
  await agent.get('/api/me').expect(401);
  await post('/api/auth/refresh').expect(401);
  const b = await browser();
  await b.post('/api/auth/login', { email, password: PASSWORD }).expect(403);
});

test('guessing one account is limited to 8 wrong passwords per 15 minutes', async () => {
  const fresh = make();
  const { email } = await signedUp();
  const b = await browser(fresh);
  for (let i = 0; i < 8; i++) await b.post('/api/auth/login', { email, password: `guess ${i}` }).expect(401);
  await b.post('/api/auth/login', { email, password: PASSWORD }).expect(429);
  await b.post('/api/auth/login', { email: newEmail(), password: 'guess' }).expect(401); // other accounts are not blocked
});

test('admin routes look missing to customers', () => {
  let passed;
  requireAdmin({ user: { role: 'customer' } }, null, (err) => (passed = err));
  assert.equal(passed.status, 404);
  requireAdmin({ user: { role: 'admin' } }, null, (err) => (passed = err));
  assert.equal(passed, undefined);
});

test('the session check never fails: who is logged in, and whether a refresh can help', async () => {
  const guest = (await request(app).get('/api/auth/session').expect(200)).body;
  assert.deepEqual(guest, { user: null, renew: false });
  const { agent, res } = await signedUp();
  const me = (await agent.get('/api/auth/session').expect(200)).body;
  assert.equal(me.user.name, 'Asha');
  assert.equal(me.renew, false);
  assert.equal(me.user.passwordHash, undefined);
  // The access cookie has run out, but the refresh cookie is still there.
  const onlyRefresh = await request(app).get('/api/auth/session').set('Cookie', `kadam_rt=${cookie(res, 'kadam_rt')}`).expect(200);
  assert.deepEqual(onlyRefresh.body, { user: null, renew: true });
});
