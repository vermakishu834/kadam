// Saved designs and share links (step 4.6). Raat is a sneaker (9 parts), Badal a Chelsea boot (6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, useDatabase, visitor } from './helpers.js';
import { Design } from '../src/models/Design.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';

useDatabase();
const save = (me, body) => me.post('/api/designs', body);
const share = (id, app = makeApp()) => request(app).get(`/api/share/${id}`);

test('saving needs a login and a CSRF token', async () => {
  await request(makeApp()).get('/api/designs').expect(401);
  await request(makeApp()).post('/api/designs').send({ slug: 'raat', code: 'k........' }).expect(403); // CSRF is checked first
  const { agent } = await visitor();
  await agent.post('/api/designs').send({ slug: 'raat', code: 'k........' }).expect(403);
});

test('save, list, rename, and the same design twice is one design', async () => {
  const me = await visitor();
  const first = (await save(me, { slug: 'raat', code: 'k.......p', title: 'Night run' }).expect(201)).body.design;
  assert.equal(first.title, 'Night run');
  assert.match(first.shareId, /^[\w-]{21}$/);
  const again = (await save(me, { slug: 'raat', code: 'k.......p' }).expect(200)).body.design;
  assert.equal(again.id, first.id);
  await save(me, { slug: 'badal', code: '.a....' }).expect(201);
  assert.deepEqual((await me.get('/api/designs').expect(200)).body.designs.map(({ slug }) => slug), ['badal', 'raat']);
  assert.equal((await me.patch(`/api/designs/${first.id}`, { title: '  Late shift ' }).expect(200)).body.design.title, 'Late shift');
});

test('a design must fit its shoe and change something', async () => {
  const me = await visitor();
  await save(me, { slug: 'badal', code: 'k........' }).expect(400); // a sneaker's 9 parts on a boot
  await save(me, { slug: 'raat', code: '.........' }).expect(400); // nothing changed
  await save(me, { slug: 'raat', code: 'zzzzzzzzz' }).expect(400); // not swatches
  await save(me, { slug: 'raat', code: 'k........', title: 'x'.repeat(41) }).expect(400);
  await save(me, { slug: 'raat', code: 'k........', userId: 'x' }).expect(400);
  await save(me, { slug: 'no-such-shoe', code: 'k........' }).expect(404);
});

test('the share link shows the design and nothing about the person', async () => {
  const me = await visitor();
  const { shareId } = (await save(me, { slug: 'raat', code: '..c......', title: 'For Asha, 9876543210' }).expect(201)).body.design;
  const { design } = (await share(shareId).expect(200)).body;
  assert.deepEqual(design, { slug: 'raat', name: 'Raat', hindi: design.hindi, type: 'sneaker', code: '..c......' });
  assert.ok(!JSON.stringify(design).includes('Asha'));
  await share('A'.repeat(21)).expect(404); // well-formed but unknown
  await share('short').expect(400);
});

test('designs are private: another visitor gets 404 for everything but the share link', async () => {
  const asha = await visitor();
  const ravi = await visitor();
  const mine = (await save(asha, { slug: 'kesar', code: 'b........' }).expect(201)).body.design;
  await ravi.patch(`/api/designs/${mine.id}`, { title: 'taken' }).expect(404);
  await ravi.del(`/api/designs/${mine.id}`).expect(404);
  assert.deepEqual((await ravi.get('/api/designs')).body.designs, []);
  await ravi.patch('/api/designs/not-an-id', { title: 'x' }).expect(400);
  // Deleting ends the link.
  await asha.del(`/api/designs/${mine.id}`).expect(204);
  await share(mine.shareId).expect(404);
});

test('a shoe taken off sale: the link stops, the owner still sees it marked', async () => {
  const me = await visitor();
  const { shareId } = (await save(me, { slug: 'geru', code: 'c........' }).expect(201)).body.design;
  await Product.updateOne({ slug: 'geru' }, { active: false });
  await share(shareId).expect(404);
  const [listed] = (await me.get('/api/designs')).body.designs;
  assert.equal(listed.available, false);
  await save(me, { slug: 'geru', code: 'd........' }).expect(404); // no new designs for it
  await Product.updateOne({ slug: 'geru' }, { active: true });
});

test('limits: 50 designs per account, saving and looking up links too fast', async () => {
  const me = await visitor();
  const owner = await User.findOne({ email: me.email });
  const { _id: product } = await Product.findOne({ slug: 'aero' });
  const codes = Array.from({ length: 50 }, (_, i) => `${'abcdefghij'[i % 10]}${'abcde'[Math.floor(i / 10)]}.......`);
  await Design.insertMany(codes.map((code) => ({ userId: owner._id, product, code })));
  assert.match((await save(me, { slug: 'aero', code: 'p........' }).expect(409)).body.error, /at most 50/);

  const quick = await visitor();
  for (let i = 0; i < 30; i++) await save(quick, { slug: 'aero', code: `${'abcdefghijklmnop'[i % 16]}${i < 16 ? 'a' : 'b'}.......` }).expect(201);
  await save(quick, { slug: 'aero', code: 'pp.......' }).expect(429);

  const app = makeApp();
  for (let i = 0; i < 120; i++) await share('B'.repeat(21), app).expect(404);
  await share('B'.repeat(21), app).expect(429);
});
