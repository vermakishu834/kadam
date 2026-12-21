// The create-admin script's rules: no admin without a strong password in production, no password in
// the database, re-running promotes and ends old logins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useDatabase } from './helpers.js';
import { createAdmin, weaknesses } from '../src/services/admin.js';
import { User } from '../src/models/User.js';

useDatabase();
const STRONG = 'Q7!rTz-9vLm#2wXp-Kd4';

test('a strong password has no weaknesses; weak ones are named', () => {
  assert.deepEqual(weaknesses(STRONG, 'owner@example.com'), []);
  assert.ok(weaknesses('kadamadmin', 'owner@example.com').length >= 2);
});

test('creates an admin with a hashed password', async () => {
  const result = await createAdmin({ ADMIN_EMAIL: 'Owner@Example.com', ADMIN_PASSWORD: STRONG });
  assert.equal(result.action, 'created');
  const user = await User.findOne({ email: 'owner@example.com' }).select('+passwordHash');
  assert.equal(user.role, 'admin');
  assert.notEqual(user.passwordHash, STRONG);
  assert.match(user.passwordHash, /^\$2[aby]\$12\$/);
});

test('production refuses a weak password and makes no account', async () => {
  await assert.rejects(createAdmin({ ADMIN_EMAIL: 'weak@example.com', ADMIN_PASSWORD: 'kadam2026' }, { production: true }), /too weak/);
  assert.equal(await User.countDocuments({ email: 'weak@example.com' }), 0);
});

test('development warns about a weak password but goes on', async () => {
  const result = await createAdmin({ ADMIN_EMAIL: 'dev@example.com', ADMIN_PASSWORD: 'kadam2026' });
  assert.ok(result.weak.length > 0);
});

test('missing or too short settings are refused', async () => {
  await assert.rejects(createAdmin({ ADMIN_EMAIL: 'x@example.com' }), /ADMIN_PASSWORD/);
  await assert.rejects(createAdmin({ ADMIN_EMAIL: 'not an email', ADMIN_PASSWORD: STRONG }), /ADMIN_EMAIL/);
});

test('running it for an existing customer promotes them', async () => {
  await User.create({ name: 'Asha', email: 'asha@example.com', passwordHash: 'x' });
  const result = await createAdmin({ ADMIN_EMAIL: 'asha@example.com', ADMIN_PASSWORD: STRONG });
  assert.equal(result.action, 'updated');
  assert.equal((await User.findOne({ email: 'asha@example.com' })).role, 'admin');
});
