// Cart and wishlist (step 4.4). Raat in the catalogue: ₹5,499, UK 5 has 2 pairs, UK 11 is sold out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, useDatabase, visitor } from './helpers.js';
import { Product } from '../src/models/Product.js';

useDatabase();
const line = (slug, uk, qty = 1, design = null) => ({ slug, uk, qty, design });

test('the cart needs a login and a CSRF token', async () => {
  await request(makeApp()).get('/api/cart').expect(401);
  const { agent } = await visitor();
  await agent.put('/api/cart/items').send(line('raat', 7)).expect(403); // no X-CSRF-Token
});

test('prices and totals come from the database, never from the browser', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', { ...line('raat', 7, 2), price: 1 }).expect(400);
  const cart = (await me.put('/api/cart/items', line('raat', 7, 2)).expect(200)).body;
  assert.equal(cart.items[0].price, 5499);
  assert.equal(cart.subtotal, 2 * 5499);
  assert.equal(cart.pairs, 2);
  // A new price shows at once: the cart keeps no price of its own.
  await Product.updateOne({ slug: 'raat' }, { price: 5999 });
  assert.equal((await me.get('/api/cart')).body.subtotal, 2 * 5999);
  await Product.updateOne({ slug: 'raat' }, { price: 5499 });
});

test('setting a line replaces its quantity; removing it empties the cart', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', line('kesar', 8, 3)).expect(200);
  const set = (await me.put('/api/cart/items', line('kesar', 8, 1)).expect(200)).body;
  assert.equal(set.items.length, 1);
  assert.equal(set.items[0].qty, 1);
  const gone = (await me.del('/api/cart/items?slug=kesar&uk=8').expect(200)).body;
  assert.deepEqual(gone.items, []);
  assert.equal(gone.subtotal, 0);
});

test('stock, sizes and limits are checked', async () => {
  const me = await visitor();
  assert.equal((await me.put('/api/cart/items', line('raat', 5, 3)).expect(409)).body.error, 'Only 2 left in UK 5.');
  assert.equal((await me.put('/api/cart/items', line('raat', 11)).expect(409)).body.error, 'UK 11 is sold out.');
  await me.put('/api/cart/items', line('raat', 4)).expect(409); // not made in UK 4
  await me.put('/api/cart/items', line('raat', 7, 11)).expect(400); // 10 pairs at most
  await me.put('/api/cart/items', line('raat', 7, 0)).expect(400);
  await me.put('/api/cart/items', line('no-such-shoe', 7)).expect(404);
});

test('a design is its own line and must fit the shoe', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', line('raat', 8)).expect(200);
  const both = (await me.put('/api/cart/items', line('raat', 8, 1, 'k.......p')).expect(200)).body;
  assert.equal(both.items.length, 2);
  await me.put('/api/cart/items', line('raat', 8, 1, 'k.....')).expect(409); // a boot's 6 parts on a sneaker
  await me.put('/api/cart/items', line('raat', 8, 1, '.........')).expect(400); // no change: send null
  await me.put('/api/cart/items', line('raat', 8, 1, 'kzkzkzkzk')).expect(400); // z is not a swatch
  const left = (await me.del('/api/cart/items?slug=raat&uk=8&design=k.......p').expect(200)).body;
  assert.deepEqual(left.items.map(({ design }) => design), [null]);
});

test('the guest bag merges at login: added, capped at the stock, old lines skipped', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', line('aero', 9, 1)).expect(200);
  const res = await me
    .post('/api/cart/merge', {
      items: [line('aero', 9, 2), line('raat', 5, 5), line('raat', 11), line('gone-shoe', 7), line('moti', 6, 1, 'a......')],
    })
    .expect(200);
  const qty = (slug) => res.body.items.find((item) => item.slug === slug)?.qty;
  assert.equal(qty('aero'), 3); // 1 already in the cart + 2 from the bag
  assert.equal(qty('raat'), 2); // asked 5, only 2 left
  assert.equal(qty('moti'), 1);
  assert.deepEqual(res.body.skipped.map(({ slug, uk }) => `${slug} ${uk}`), ['raat 11', 'gone-shoe 7']);
  await me.post('/api/cart/merge', { items: Array.from({ length: 21 }, () => line('aero', 9)) }).expect(400);
});

test('a shoe taken off sale stays visible but does not count', async () => {
  const me = await visitor();
  await me.put('/api/cart/items', line('geru', 7, 1)).expect(200);
  await me.put('/api/cart/items', line('lehar', 7, 1)).expect(200);
  await Product.updateOne({ slug: 'geru' }, { active: false });
  const cart = (await me.get('/api/cart')).body;
  const geru = cart.items.find(({ slug }) => slug === 'geru');
  assert.equal(geru.available, false);
  assert.equal(geru.problem, 'This shoe is no longer sold.');
  assert.equal(cart.subtotal, cart.items.find(({ slug }) => slug === 'lehar').price);
  await Product.updateOne({ slug: 'geru' }, { active: true });
});

test('each visitor only ever sees their own cart', async () => {
  const asha = await visitor();
  const ravi = await visitor();
  await asha.put('/api/cart/items', line('badal', 8, 1)).expect(200);
  assert.deepEqual((await ravi.get('/api/cart')).body.items, []);
  // There is no address with somebody else's id, and a user id in the body is refused.
  await ravi.put('/api/cart/items', { ...line('badal', 8), userId: 'x' }).expect(400);
});

test('wishlist: add once, list, remove', async () => {
  const me = await visitor();
  await me.put('/api/wishlist/jamun').expect(200);
  const twice = (await me.put('/api/wishlist/jamun').expect(200)).body;
  assert.deepEqual(twice.products.map(({ slug }) => slug), ['jamun']);
  await me.put('/api/wishlist/chai').expect(200);
  assert.deepEqual((await me.get('/api/wishlist')).body.products.map(({ slug }) => slug), ['jamun', 'chai']);
  assert.deepEqual((await me.del('/api/wishlist/jamun').expect(200)).body.products.map(({ slug }) => slug), ['chai']);
  await me.put('/api/wishlist/no-such-shoe').expect(404);
  await me.put('/api/wishlist/BAD.slug').expect(400);
  await request(makeApp()).get('/api/wishlist').expect(401);
});

test('each visitor only ever sees and changes their own wishlist', async () => {
  const asha = await visitor();
  const ravi = await visitor();
  await asha.put('/api/wishlist/jamun').expect(200);
  assert.deepEqual((await ravi.get('/api/wishlist').expect(200)).body.products, []);
  assert.deepEqual((await ravi.del('/api/wishlist/jamun').expect(200)).body.products, []);
  assert.deepEqual((await asha.get('/api/wishlist')).body.products.map(({ slug }) => slug), ['jamun']);
});

test('a wishlist change needs the CSRF token', async () => {
  const me = await visitor();
  await me.agent.put('/api/wishlist/jamun').expect(403); // no X-CSRF-Token
  assert.deepEqual((await me.get('/api/wishlist')).body.products, []);
});
