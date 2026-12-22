// The admin audit log (step 6.5).
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PASSWORD, makeApp, useDatabase, visitor } from './helpers.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';

useDatabase();

const HOME = { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const stockOf = async (slug, uk) => (await Product.findOne({ slug })).sizes.find((s) => s.uk === uk).stock;

async function admin() {
  const me = await visitor();
  await User.updateOne({ email: me.email }, { role: 'admin' });
  me.upload = (slug) => me.agent.post(`/api/admin/products/${slug}/pictures`).set('X-CSRF-Token', me.csrfToken).attach('picture', PNG, 'a.png');
  return me;
}
async function place(me) {
  await me.put('/api/cart/items', { slug: 'raat', uk: 7, qty: 1, design: null }).expect(200);
  const res = await me.agent.post('/api/orders').set('X-CSRF-Token', me.csrfToken).set('Idempotency-Key', randomUUID()).send({ address: HOME }).expect(201);
  return res.body.order.orderNo;
}
// The rows written since the last call, oldest first.
let seen = 0;
async function newRows() {
  const rows = await AuditLog.find().sort({ createdAt: 1, _id: 1 }).skip(seen).lean();
  seen += rows.length;
  return rows;
}
async function oneRow(me, action, targetType, target, targetId, changes) {
  const rows = await newRows();
  assert.equal(rows.length, 1);
  const [row] = rows;
  assert.deepEqual([row.action, row.targetType, row.target, String(row.targetId), row.changes], [action, targetType, target, String(targetId), changes]);
  assert.equal(String(row.adminId), (await User.findOne({ email: me.email })).id);
  const text = JSON.stringify(row);
  for (const secret of [me.email, PASSWORD, '$2b$', 'passwordHash', 'tokenHash']) assert.ok(!text.includes(secret), `logged ${secret}`);
}

test('a shoe edit logs only what changed; refused and unchanged saves log nothing', async () => {
  const me = await admin();
  const shoe = await Product.findOne({ slug: 'geru' });
  const [a, b] = shoe.sizes;
  const sizes = [{ uk: a.uk, stock: 33, was: a.stock }, { uk: b.uk, stock: b.stock, was: b.stock }];
  await me.patch('/api/admin/products/geru', { price: shoe.price + 1, line: shoe.line, active: false, sizes }).expect(200);
  await oneRow(me, 'product.update', 'product', 'geru', shoe._id, {
    before: { price: shoe.price, active: true, sizes: [{ uk: a.uk, stock: a.stock }] },
    after: { price: shoe.price + 1, active: false, sizes: [{ uk: a.uk, stock: 33 }] },
  });

  await me.patch('/api/admin/products/geru', { price: shoe.price + 1, active: false }).expect(200);
  await me.patch('/api/admin/products/geru', { price: 1, sizes: [{ uk: a.uk, stock: 1, was: a.stock }] }).expect(409);
  await me.patch('/api/admin/products/geru', { price: -1 }).expect(400);
  await me.patch('/api/admin/products/geru', { sizes: [{ uk: 14, stock: 1, was: 0 }] }).expect(400);
  await me.patch('/api/admin/products/no-such-shoe', { price: 100 }).expect(404);
  assert.deepEqual(await newRows(), []);
});

test('a picture added or removed logs its file name', async () => {
  const me = await admin();
  const { _id } = await Product.findOne({ slug: 'kesar' });
  const { product } = (await me.upload('kesar').expect(201)).body;
  const file = product.images.at(-1).split('/').pop();
  await oneRow(me, 'picture.add', 'product', 'kesar', _id, { before: {}, after: { picture: file } });
  const name = file.replace('.png', '');
  await me.del(`/api/admin/products/kesar/pictures/${name}`).expect(200);
  await oneRow(me, 'picture.remove', 'product', 'kesar', _id, { before: { picture: file }, after: {} });
  await me.del(`/api/admin/products/kesar/pictures/${name}`).expect(404);
  for (let i = 0; i < 6; i++) await me.upload('aero').expect(201);
  assert.equal((await newRows()).length, 6);
  await me.upload('aero').expect(409);
  assert.deepEqual(await newRows(), []);
});

test('order moves log from and to; refused, repeated and customer cancels do not', async () => {
  const me = await admin();
  const buyer = await visitor();
  const orderNo = await place(buyer);
  const { _id } = await Order.findOne({ orderNo });
  const move = (status) => me.patch(`/api/admin/orders/${orderNo}`, { status });
  await move('delivered').expect(409);
  await move('lost').expect(400);
  assert.deepEqual(await newRows(), []);
  await move('packed').expect(200);
  await oneRow(me, 'order.status', 'order', orderNo, _id, { before: { status: 'placed' }, after: { status: 'packed' } });
  await move('cancelled').expect(200);
  await oneRow(me, 'order.status', 'order', orderNo, _id, { before: { status: 'packed' }, after: { status: 'cancelled' } });
  await move('cancelled').expect(200);
  await buyer.post(`/api/orders/${await place(buyer)}/cancel`).expect(200);
  assert.deepEqual(await newRows(), []);
});

test('suspend and reactivate log the status with a masked email; repeats and refusals do not', async () => {
  const me = await admin();
  const customer = await visitor();
  const { id } = await User.findOne({ email: customer.email });
  const set = (target, status) => me.patch(`/api/admin/users/${target}/status`, { status });
  const masked = 'Visitor (vi***@example.com)';
  await set(id, 'suspended').expect(200);
  await oneRow(me, 'user.status', 'user', masked, id, { before: { status: 'active' }, after: { status: 'suspended' } });
  await set(id, 'suspended').expect(200);
  assert.deepEqual(await newRows(), []);
  await set(id, 'active').expect(200);
  await oneRow(me, 'user.status', 'user', masked, id, { before: { status: 'suspended' }, after: { status: 'active' } });
  await set(id, 'active').expect(200);
  await set(id, 'banned').expect(400);
  await set((await User.findOne({ email: me.email })).id, 'suspended').expect(409);
  await set('64b000000000000000000000', 'suspended').expect(404);
  assert.deepEqual(await newRows(), []);
});

test('if the row cannot be written, the change is rolled back and the request fails', async () => {
  const me = await admin();
  const buyer = await visitor();
  const orderNo = await place(buyer);
  const stock = await stockOf('raat', 7);
  const { price, images } = await Product.findOne({ slug: 'raat' });
  const { id } = await User.findOne({ email: buyer.email });
  mock.method(AuditLog, 'create', async () => {
    throw new Error('the log is broken');
  });
  try {
    await me.patch(`/api/admin/orders/${orderNo}`, { status: 'cancelled' }).expect(500);
    await me.patch('/api/admin/products/raat', { price: price + 1 }).expect(500);
    await me.upload('raat').expect(500);
    await me.patch(`/api/admin/users/${id}/status`, { status: 'suspended' }).expect(500);
  } finally {
    mock.restoreAll();
  }
  assert.equal((await Order.findOne({ orderNo })).status, 'placed');
  assert.equal(await stockOf('raat', 7), stock);
  const shoe = await Product.findOne({ slug: 'raat' });
  assert.deepEqual([shoe.price, shoe.images.length], [price, images.length]);
  assert.equal((await User.findById(id)).status, 'active');
  assert.deepEqual(await newRows(), []);
});

test('the list: newest first, 30 per page, filtered, masked admins and no ids', async () => {
  const me = await admin();
  const { _id, ...copy } = await AuditLog.findOne({ action: 'order.status' }).lean();
  await AuditLog.collection.insertMany(Array.from({ length: 30 }, (_, i) => ({ ...copy, createdAt: new Date(2020, 0, i + 1) })));
  const total = await AuditLog.countDocuments();

  const first = (await me.get('/api/admin/audit').expect(200)).body;
  assert.deepEqual([first.total, first.page, first.pages, first.entries.length, first.demo], [total, 1, 2, 30, true]);
  assert.deepEqual(Object.keys(first.entries[0]).sort(), ['action', 'admin', 'at', 'changes', 'target', 'targetType']);
  assert.match(first.entries[0].admin, /^vi\*\*\*@example\.com$/);
  assert.deepEqual(first.entries.map((e) => e.at), first.entries.map((e) => e.at).sort().reverse());
  assert.equal((await me.get('/api/admin/audit?page=2').expect(200)).body.entries.length, total - 30);
  const removed = (await me.get('/api/admin/audit?action=picture.remove').expect(200)).body;
  assert.deepEqual(removed.entries.map((e) => [e.action, e.changes.after]), [['picture.remove', {}]]);

  const ids = (await AuditLog.find().lean()).flatMap((r) => [r._id, r.adminId, r.targetId]).map(String);
  const text = JSON.stringify([first, removed]);
  for (const secret of [...ids, '"_id"', 'adminId', 'targetId', '__v', me.email]) assert.ok(!text.includes(secret), `leaked ${secret}`);
  for (const query of ['action=order.delete', 'page=0', 'page=1001', 'adminId=x', 'target=raat', 'action[$ne]=x']) await me.get(`/api/admin/audit?${query}`).expect(400);
});

test('only admins read it, and nothing can change or delete a row', async () => {
  const me = await admin();
  const customer = await visitor();
  assert.equal((await customer.get('/api/admin/audit').expect(403)).body.error, 'Only admins can do this.');
  await request(makeApp()).get('/api/admin/audit').expect(401);

  const row = await AuditLog.findOne();
  const before = await AuditLog.find().lean();
  for (const address of ['/api/admin/audit', `/api/admin/audit/${row.id}`]) {
    await me.post(address, {}).expect(404);
    await me.put(address, {}).expect(404);
    await me.patch(address, {}).expect(404);
    await me.del(address).expect(404);
  }
  const by = { _id: row._id };
  const set = { target: 'x' };
  const attempts = [
    () => AuditLog.updateOne(by, set),
    () => AuditLog.updateMany({}, set),
    () => AuditLog.replaceOne(by, set),
    () => AuditLog.findOneAndUpdate(by, set),
    () => AuditLog.findByIdAndUpdate(row._id, set),
    () => AuditLog.findOneAndReplace(by, set),
    () => AuditLog.deleteOne(by),
    () => AuditLog.deleteMany({}),
    () => AuditLog.findByIdAndDelete(row._id),
    () => AuditLog.bulkWrite([{ deleteMany: { filter: {} } }]),
    () => row.updateOne(set),
    () => row.deleteOne(),
    () => Object.assign(row, set).save(),
  ];
  for (const [i, attempt] of attempts.entries()) await assert.rejects(async () => attempt(), /append-only/, `attempt ${i} was not refused`);
  assert.deepEqual(await AuditLog.find().lean(), before);
});
