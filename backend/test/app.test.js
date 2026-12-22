// The hardening of step 4.1, tested the way an attacker or a broken client would call the API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { Router } from 'express';
import { readEnv } from '../src/config/env.js';
import { createApp } from '../src/app.js';

const quiet = { error: () => {} };
// In production every call but /health also needs Vercel's secret header (see below).
const SECRET = 's'.repeat(32);
const make = ({ up = true, production = false, routes } = {}) =>
  createApp({
    env: readEnv({ NODE_ENV: production ? 'production' : 'test', MONGODB_URI: 'mongodb://x', JWT_SECRET: 'k'.repeat(48), ORIGIN_SECRET: production ? SECRET : '', FRONTEND_ORIGIN: production ? 'https://kadam.example' : 'http://localhost:5173' }),
    dbReady: () => up,
    log: quiet,
    routes,
  });

test('health says whether the database is up, and nothing more', async () => {
  const up = await request(make()).get('/health').expect(200);
  assert.deepEqual(up.body, { ok: true, database: 'up' });
  await request(make()).get('/api/health').expect(200);
  const down = await request(make({ up: false })).get('/health').expect(503);
  assert.equal(down.body.ok, false);
});

test('security headers are set and Express is not named', async () => {
  const res = await request(make()).get('/health');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.match(res.headers['content-security-policy'], /default-src 'none'/);
  assert.match(res.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(res.headers['strict-transport-security']);
  assert.match(res.headers['x-request-id'], /^[0-9a-f-]{36}$/);
});

test('only our own site may call the API from a browser', async () => {
  const ours = await request(make()).get('/health').set('Origin', 'http://localhost:5173');
  assert.equal(ours.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal(ours.headers['access-control-allow-credentials'], 'true');
  const theirs = await request(make()).get('/health').set('Origin', 'https://evil.example');
  assert.equal(theirs.headers['access-control-allow-origin'], undefined);
});

test('an unknown address gets a JSON 404 with a request id', async () => {
  const res = await request(make()).get('/api/nothing').expect(404);
  assert.equal(res.body.error, 'There is nothing at this address.');
  assert.ok(res.body.requestId);
});

test('MongoDB operators in a body or query are refused before any route', async () => {
  await request(make()).post('/api/auth/login').send({ email: { $ne: '' }, password: 'x' }).expect(400);
  await request(make()).post('/api/auth/login').send({ 'role.admin': true }).expect(400);
  await request(make()).get('/health?$where=1').expect(400);
});

test('nested query objects are not parsed', async () => {
  // With the simple parser, ?a[b]=1 is the key "a[b]", never { a: { b: 1 } }. Health accepts no query at all.
  const res = await request(make()).get('/health?a[b]=1').expect(400);
  assert.equal(res.body.details[0].field, 'query');
});

test('broken or oversized JSON gets a short answer, never a stack trace', async () => {
  const broken = await request(make({ production: true })).post('/health').set('Content-Type', 'application/json').send('{"a":').expect(400);
  assert.equal(broken.body.error, 'The request body is not valid JSON.');
  assert.doesNotMatch(JSON.stringify(broken.body), /at |node_modules|SyntaxError/);
  await request(make()).post('/health').send({ text: 'x'.repeat(25_000) }).expect(413);
});

test('a crash inside a route shows a plain message in production', async () => {
  const boom = Router().get('/boom', () => {
    throw new Error('secret detail');
  });
  const res = await request(make({ production: true, routes: [boom] })).get('/boom').set('X-Origin-Secret', SECRET).expect(500);
  assert.equal(res.body.error, 'Something went wrong on our side.');
  assert.doesNotMatch(JSON.stringify(res.body), /secret detail|stack/);
});

test('the rate limit answers 429 with a wait hint', async () => {
  const app = make();
  let last;
  for (let i = 0; i < 601; i++) last = await request(app).get('/health');
  assert.equal(last.status, 429);
  assert.ok(last.headers['ratelimit-policy'] || last.headers.ratelimit);
});

test('in production only Vercel gets in, and its visitor address is the one limited', async () => {
  const app = make({ production: true });
  await request(app).get('/api/health').expect(403);
  await request(app).get('/api/health').set('X-Origin-Secret', 'x'.repeat(32)).set('X-Forwarded-For', '203.0.113.7').expect(403);
  await request(app).get('/health').expect(200); // Render's own check has no secret
  const left = async (visitor, forged) => {
    const res = await request(app).get('/api/health').set('X-Origin-Secret', SECRET).set('X-Real-IP', visitor).set('X-Forwarded-For', forged).expect(200);
    return Number(/r=(\d+)/.exec(res.headers.ratelimit)[1]);
  };
  const first = await left('198.51.100.1', '203.0.113.7');
  assert.equal(await left('198.51.100.1', '203.0.113.8'), first - 1, 'a new forwarded address is not a new visitor');
  assert.equal(await left('198.51.100.2', '203.0.113.8'), 599, 'another visitor has their own count');
  assert.throws(() => readEnv({ NODE_ENV: 'production' }), /ORIGIN_SECRET/);
});

test('wrong settings stop the server and name only the setting', () => {
  assert.throws(() => readEnv({ NODE_ENV: 'production', FRONTEND_ORIGIN: 'http://kadam.example' }), (err) => /MONGODB_URI/.test(err.message) && /https/.test(err.message));
  assert.throws(() => readEnv({ MONGODB_URI: 'postgres://user:hunter2@x' }), (err) => !err.message.includes('hunter2'));
  assert.equal(readEnv({ MONGODB_URI: '' }).MONGODB_URI, undefined);
  assert.throws(() => readEnv({ CLOUDINARY_CLOUD_NAME: 'demo' }), /all three CLOUDINARY_/);
});

test('bad input in the address or a search is the visitor\'s mistake, never a 500', async () => {
  const app = make();
  for (const path of ['/api/products/%ZZ', '/api/share/%E0%A4%A']) {
    const res = await request(app).get(path).expect(400);
    assert.equal(res.body.error, 'That address is not valid.');
    assert.ok(!res.text.includes('%'), 'the input is not repeated');
  }
  await request(app).get('/api/products?q=%00').expect(400);
});
