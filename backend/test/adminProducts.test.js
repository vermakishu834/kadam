// Admin products and picture uploads (step 6.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, useDatabase, visitor } from './helpers.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { pictureKind } from '../src/services/pictures.js';

useDatabase();

// A real 1 x 1 PNG, plus a few fakes.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const SCRIPT = Buffer.from('<script>alert(1)</script>                ');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>');

async function admin() {
  const me = await visitor();
  await User.updateOne({ email: me.email }, { role: 'admin' });
  me.upload = (slug, bytes, name = 'photo.png', type = 'image/png') =>
    me.agent.post(`/api/admin/products/${slug}/pictures`).set('X-CSRF-Token', me.csrfToken).attach('picture', bytes, { filename: name, contentType: type });
  return me;
}

test('the first bytes decide the type, not the name', () => {
  assert.equal(pictureKind(PNG), 'png');
  assert.equal(pictureKind(SCRIPT), null);
  assert.equal(pictureKind(SVG), null);
});

test('admins see every shoe, hidden ones too; customers get the plain 404', async () => {
  const customer = await visitor();
  await customer.get('/api/admin/products').expect(404);
  await customer.patch('/api/admin/products/raat', { price: 1 }).expect(404);
  const me = await admin();
  const { products } = (await me.get('/api/admin/products').expect(200)).body;
  assert.equal(products.length, 16);
  assert.equal(products[0].active, true);
  assert.equal((await me.get('/api/admin/products?type=chelsea').expect(200)).body.products.length, 4);
});

test('a new price, stock and hidden flag reach the shop and the cart', async () => {
  const me = await admin();
  const sizes = (await me.get('/api/admin/products/raat').expect(200)).body.product.sizes.map(({ uk, stock }) => ({ uk, stock: uk === 8 ? 0 : 5, was: stock }));
  const changed = (await me.patch('/api/admin/products/raat', { price: 4321, line: 'Night shoe.', sizes }).expect(200)).body.product;
  assert.equal(changed.price, 4321);
  const shop = (await request(makeApp()).get('/api/products/raat').expect(200)).body.product;
  assert.equal(shop.price, 4321);
  assert.equal(shop.sizes.find((s) => s.uk === 8).stock, 0);
  const buyer = await visitor();
  const cart = (await buyer.put('/api/cart/items', { slug: 'raat', uk: 7, qty: 1, design: null }).expect(200)).body;
  assert.equal(cart.subtotal, 4321);

  await me.patch('/api/admin/products/raat', { active: false }).expect(200);
  await request(makeApp()).get('/api/products/raat').expect(404);
  assert.ok(!(await request(makeApp()).get('/api/products?perPage=48')).body.products.some((p) => p.slug === 'raat'));
});

test('admins cannot change what the catalogue owns, or send wrong sizes', async () => {
  const me = await admin();
  for (const body of [{ slug: 'x' }, { type: 'loafer' }, { regionColours: {} }, { images: ['https://evil.example/x.png'] }, { order: 0 }, {}, { price: -1 }, { price: 10.5 }]) {
    await me.patch('/api/admin/products/raat', body).expect(400);
  }
  await me.patch('/api/admin/products/no-such-shoe', { price: 100 }).expect(404);
});

const stockOf = async (slug) => Object.fromEntries((await Product.findOne({ slug })).sizes.map(({ uk, stock }) => [uk, stock]));

test('only the changed sizes are sent and saved', async () => {
  const me = await admin();
  const before = await stockOf('geru');
  // A checkout takes a pair of UK 7, which the form does not send: it must stay taken.
  await Product.updateOne({ slug: 'geru', 'sizes.uk': 7 }, { $inc: { 'sizes.$.stock': -1 } });
  const res = await me.patch('/api/admin/products/geru', { sizes: [{ uk: 8, stock: 33, was: before[8] }] }).expect(200);
  assert.equal(res.body.product.sizes.find((s) => s.uk === 8).stock, 33);
  assert.deepEqual(await stockOf('geru'), { ...before, 7: before[7] - 1, 8: 33 });
});

test('stock that moved since the form opened is never overwritten: 409 and nothing saved', async () => {
  const me = await admin();
  const { price } = await Product.findOne({ slug: 'geru' });
  const seen = await stockOf('geru');
  // A checkout takes one pair of UK 7 while the form is open.
  await Product.updateOne({ slug: 'geru', 'sizes.uk': 7 }, { $inc: { 'sizes.$.stock': -1 } });
  const now = await stockOf('geru');
  const sizes = [{ uk: 8, stock: 40, was: seen[8] }, { uk: 7, stock: 40, was: seen[7] }];
  const res = await me.patch('/api/admin/products/geru', { price: price + 1, sizes }).expect(409);
  assert.match(res.body.error, /Stock changed since you opened this shoe/);
  assert.deepEqual(Object.fromEntries(res.body.details.map(({ uk, stock }) => [uk, stock])), now);
  assert.deepEqual(await stockOf('geru'), now);
  assert.equal((await Product.findOne({ slug: 'geru' })).price, price);
});

test('two admins change one size at once: one saves, the other gets 409', async () => {
  const [asha, ravi] = [await admin(), await admin()];
  const was = (await stockOf('geru'))[9];
  const set = (me, stock) => me.patch('/api/admin/products/geru', { sizes: [{ uk: 9, stock, was }] });
  const results = await Promise.all([set(asha, 51), set(ravi, 62)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409]);
  const winner = results.find(({ status }) => status === 200).body.product.sizes.find((s) => s.uk === 9).stock;
  assert.equal((await stockOf('geru'))[9], winner);
});

test('unknown or repeated sizes, and stock without "was", are refused', async () => {
  const me = await admin();
  const before = await stockOf('geru');
  const one = { uk: 8, stock: 1, was: before[8] };
  const full = Object.entries(before).map(([uk, stock]) => ({ uk: Number(uk), stock }));
  for (const sizes of [[{ uk: 14, stock: 1, was: 0 }], [one, one], full, [], [{ ...one, stock: -1 }], [{ ...one, was: 1.5 }]]) {
    await me.patch('/api/admin/products/geru', { sizes }).expect(400);
  }
  assert.deepEqual(await stockOf('geru'), before);
});

test('a real picture is stored under a new name; fakes, SVG and big files are refused', async () => {
  const me = await admin();
  const { product } = (await me.upload('kesar', PNG, 'my holiday.png').expect(201)).body;
  const url = product.images.at(-1);
  assert.match(url, /^\/api\/uploads\/kd-[\w-]{21}\.png$/);
  assert.ok(!url.includes('holiday'));
  const served = await request(makeApp()).get(url).expect(200);
  assert.equal(served.headers['content-type'], 'image/png');

  assert.equal((await me.upload('kesar', SCRIPT, 'photo.png').expect(415)).body.error, 'Use a JPEG, PNG or WebP picture.');
  await me.upload('kesar', SVG, 'logo.svg', 'image/svg+xml').expect(415);
  await me.upload('kesar', Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)])).expect(413);
  // Without the CSRF token, or as a customer, nothing is stored.
  await me.agent.post('/api/admin/products/kesar/pictures').attach('picture', PNG, 'a.png').expect(403);
  const customer = await visitor();
  await customer.agent.post('/api/admin/products/kesar/pictures').set('X-CSRF-Token', customer.csrfToken).attach('picture', PNG, 'a.png').expect(404);
  // Only names the server made can be fetched.
  await request(makeApp()).get('/api/uploads/..%2F..%2Fpackage.json').expect(404);
  await request(makeApp()).get('/api/uploads/kd-short.png').expect(404);
});

test('at most six pictures; removing one deletes its file', async () => {
  const me = await admin();
  let product;
  for (let i = 0; i < 6; i++) ({ product } = (await me.upload('aero', PNG).expect(201)).body);
  assert.equal(product.images.length, 6);
  await me.upload('aero', PNG).expect(409);
  const name = product.images[0].split('/').pop().replace('.png', '');
  const after = (await me.del(`/api/admin/products/aero/pictures/${name}`).expect(200)).body.product;
  assert.equal(after.images.length, 5);
  await request(makeApp()).get(product.images[0]).expect(404);
  await me.del(`/api/admin/products/aero/pictures/${name}`).expect(404);
});
