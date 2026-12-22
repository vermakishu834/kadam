// The products API (step 4.3), filled from the real products.json.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { readEnv } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { startLocalDb } from '../src/config/localDb.js';
import { closeDb, connectDb } from '../src/config/db.js';
import { readCatalogue, seedProducts } from '../src/services/catalogue.js';
import { Product } from '../src/models/Product.js';
import { PARTS, productInput } from '../src/schemas/product.js';

const env = readEnv({ NODE_ENV: 'test', MONGODB_URI: 'mongodb://x', JWT_SECRET: 'k'.repeat(48) });
const make = () => createApp({ env, dbReady: () => true, log: { error: () => {} } });
let db;
let app;
let catalogue;
before(async () => {
  db = await startLocalDb({ keep: false });
  await connectDb(db.uri);
  await Product.init();
  catalogue = await readCatalogue();
  await seedProducts(catalogue);
  app = make();
});
after(async () => {
  await closeDb();
  await db.stop();
});

const list = (query = '') => request(app).get(`/api/products${query}`);
const slugs = (res) => res.body.products.map(({ slug }) => slug);

test('the parts of each type still match the 3D models', async () => {
  for (const [type, file] of [['sneaker', 'shoe'], ['chelsea', 'chelsea'], ['loafer', 'loafer']]) {
    const model = JSON.parse(await readFile(new URL(`../../frontend/src/data/${file}.json`, import.meta.url), 'utf8'));
    assert.deepEqual(model.regions.map(({ id }) => id), PARTS[type], type);
  }
});

test('all sixteen shoes, in shop order, without database internals', async () => {
  const res = await list().expect(200);
  assert.equal(res.body.total, 16);
  assert.deepEqual(slugs(res), catalogue.map(({ slug }) => slug));
  const first = res.body.products[0];
  for (const hidden of ['id', '_id', '__v', 'active', 'order', 'createdAt', 'updatedAt']) assert.equal(first[hidden], undefined, hidden);
  assert.equal(first.price, catalogue[0].price);
  assert.deepEqual(first.regionColours, catalogue[0].regionColours);
});

test('filter by type, price and size in stock', async () => {
  assert.equal((await list('?type=chelsea').expect(200)).body.total, 4);
  const cheap = (await list('?maxPrice=4500').expect(200)).body.products;
  assert.ok(cheap.length && cheap.every(({ price }) => price <= 4500));
  const elevens = (await list('?size=11').expect(200)).body.products;
  assert.ok(elevens.every(({ sizes }) => sizes.some(({ uk, stock }) => uk === 11 && stock > 0)));
  assert.ok(!slugs({ body: { products: elevens } }).includes('raat'), 'Raat has no size 11 in stock');
  await list('?minPrice=6000&maxPrice=5000').expect(400);
});

test('sort by price both ways, and pages', async () => {
  const up = (await list('?sort=price-asc')).body.products.map(({ price }) => price);
  assert.deepEqual(up, [...up].sort((a, b) => a - b));
  const down = (await list('?sort=price-desc')).body.products.map(({ price }) => price);
  assert.deepEqual(down, [...down].sort((a, b) => b - a));
  const page2 = (await list('?perPage=5&page=2').expect(200)).body;
  assert.equal(page2.products.length, 5);
  assert.equal(page2.pages, 4);
  assert.equal(page2.products[0].slug, catalogue[5].slug);
});

test('search finds words in names, Hindi names and descriptions', async () => {
  assert.ok(slugs(await list('?q=NIGHT')).includes('raat')); // "Raat means night."
  assert.deepEqual(slugs(await list('?q=बादल')), ['badal']);
  assert.equal((await list('?q=nothing-like-this')).body.total, 0);
});

test('search text is literal: regex characters match nothing special', async () => {
  assert.equal((await list(`?q=${encodeURIComponent('.*')}`).expect(200)).body.total, 0);
  assert.equal((await list(`?q=${encodeURIComponent('(a+)+$')}`).expect(200)).body.total, 0);
  await list(`?q=${'a'.repeat(41)}`).expect(400);
});

test('unknown or malformed query values are refused', async () => {
  await list('?type=sandal').expect(400);
  await list('?sort=random').expect(400);
  await list('?perPage=1000').expect(400);
  await list('?price=1').expect(400); // not a known filter
  await list('?type=chelsea&type=loafer').expect(400); // repeated: becomes a list, not text
  await list(`?${encodeURIComponent('$where')}=1`).expect(400);
});

test('one shoe by its slug; hidden and unknown shoes are not found', async () => {
  const res = await request(app).get('/api/products/badal').expect(200);
  assert.equal(res.body.product.name, 'Badal');
  assert.equal(res.body.product.type, 'chelsea');
  await request(app).get('/api/products/no-such-shoe').expect(404);
  await request(app).get('/api/products/Bad..slug').expect(400);
  await Product.updateOne({ slug: 'moti' }, { active: false });
  await request(app).get('/api/products/moti').expect(404);
  assert.ok(!slugs(await list()).includes('moti'));
  await Product.updateOne({ slug: 'moti' }, { active: true });
});

test('seeding again keeps the stock that orders changed', async () => {
  await Product.updateOne({ slug: 'raat', 'sizes.uk': 7 }, { $set: { 'sizes.$.stock': 1 } });
  await seedProducts(catalogue);
  const stock = async () => (await Product.findOne({ slug: 'raat' })).sizes.find(({ uk }) => uk === 7).stock;
  assert.equal(await stock(), 1);
  await seedProducts(catalogue, { stock: true });
  assert.equal(await stock(), catalogue[0].sizes.find(({ uk }) => uk === 7).stock);
});

test('a broken catalogue entry is refused before anything is written', () => {
  const [good] = catalogue;
  assert.equal(productInput.safeParse(good).success, true);
  assert.equal(productInput.safeParse({ ...good, regionColours: { upper: '#000000' } }).success, false);
  assert.equal(productInput.safeParse({ ...good, price: 49.99 }).success, false);
  assert.equal(productInput.safeParse({ ...good, isAdmin: true }).success, false);
});

test('searching too fast is limited', async () => {
  const fresh = make();
  for (let i = 0; i < 30; i++) await request(fresh).get(`/api/products?q=step${i}`).expect(200);
  await request(fresh).get('/api/products?q=more').expect(429);
  await request(fresh).get('/api/products').expect(200); // browsing is not searching
});
