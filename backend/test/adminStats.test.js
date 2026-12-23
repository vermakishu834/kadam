// The dashboard's numbers (step 6.2): counted on the server from real orders, emails masked,
// cancelled orders left out of the money.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { useDatabase, visitor } from './helpers.js';
import { User } from '../src/models/User.js';
import { Order } from '../src/models/Order.js';
import { maskEmail } from '../src/routes/admin.js';

useDatabase();
const HOME = { name: 'Asha Rao', phone: '9876543210', line1: '12 Stepwell Lane', city: 'Jaipur', state: 'Rajasthan', pin: '302001' };

test('emails are masked', () => {
  assert.equal(maskEmail('asha.rao@example.com'), 'as***@example.com');
  // Short names: at least one letter stays hidden.
  assert.equal(maskEmail('a@example.com'), '***@example.com');
  assert.equal(maskEmail('ab@example.com'), 'a***@example.com');
  assert.equal(maskEmail('abc@example.com'), 'ab***@example.com');
  assert.equal(maskEmail(undefined), 'Deleted account');
});

test('the dashboard counts orders, days, best sellers and low stock', async () => {
  const buyer = await visitor();
  await buyer.put('/api/cart/items', { slug: 'raat', uk: 7, qty: 2, design: null }).expect(200);
  await buyer.agent.post('/api/orders').set('X-CSRF-Token', buyer.csrfToken).set('Idempotency-Key', randomUUID()).send({ address: HOME }).expect(201);
  await buyer.put('/api/cart/items', { slug: 'aero', uk: 8, qty: 1, design: null }).expect(200);
  const second = (await buyer.agent.post('/api/orders').set('X-CSRF-Token', buyer.csrfToken).set('Idempotency-Key', randomUUID()).send({ address: HOME }).expect(201)).body.order;
  await Order.updateOne({ orderNo: second.orderNo }, { status: 'cancelled' });

  const admin = await visitor();
  await User.updateOne({ email: admin.email }, { role: 'admin' });
  const stats = (await admin.get('/api/admin/stats').expect(200)).body;

  assert.equal(stats.orders, 2);
  assert.equal(stats.byStatus.placed, 1);
  assert.equal(stats.byStatus.cancelled, 1);
  assert.equal(stats.revenue, 5499 * 2, 'cancelled orders bring no money');
  assert.equal(stats.days.length, 14);
  assert.deepEqual(stats.days.at(-1).orders, 1);
  assert.equal(stats.top[0].slug, 'raat');
  assert.equal(stats.top[0].pairs, 2);
  assert.ok(stats.lowStock.every(({ stock }) => stock <= 3));
  assert.equal(stats.recent.length, 2);
  assert.match(stats.recent[0].customer, /^vi\*\*\*@example\.com$/);
  assert.ok(!JSON.stringify(stats).includes(buyer.email), 'no whole email anywhere');
  assert.ok(!JSON.stringify(stats).includes('userId'));

  // 01:00 in India on the oldest day is still the day before in UTC.
  const oldest = stats.days[0].day;
  await Order.collection.updateOne({ status: 'placed' }, { $set: { createdAt: new Date(`${oldest}T01:00:00+05:30`) } });
  const again = (await admin.get('/api/admin/stats').expect(200)).body;
  assert.equal(again.days[0].orders, 1);
});
