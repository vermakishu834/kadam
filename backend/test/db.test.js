// The database: transactions work (orders need them) and filters cannot carry operators.
// Uses a throwaway private MongoDB, so it never touches backend/.data.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startLocalDb } from '../src/config/localDb.js';
import { closeDb, connectDb, dbReady } from '../src/config/db.js';

let db;
before(async () => {
  db = await startLocalDb({ keep: false });
  await connectDb(db.uri);
});
after(async () => {
  await closeDb();
  await db.stop();
});

const Pair = mongoose.model('Pair', new mongoose.Schema({ slug: String, stock: Number }));

test('connects to the kadam database', () => {
  assert.ok(dbReady());
  assert.equal(mongoose.connection.name, 'kadam');
});

test('a transaction takes the last pair only once', async () => {
  await Pair.create({ slug: 'raat', stock: 1 });
  const buy = () =>
    mongoose.connection.transaction(async (session) => {
      const taken = await Pair.updateOne({ slug: 'raat', stock: mongoose.trusted({ $gte: 1 }) }, { $inc: { stock: -1 } }, { session });
      if (!taken.modifiedCount) throw new Error('sold out');
    });
  const results = await Promise.allSettled([buy(), buy()]);
  assert.equal(results.filter(({ status }) => status === 'fulfilled').length, 1, results.map((r) => r.reason?.message).join(' / '));
  assert.equal((await Pair.findOne({ slug: 'raat' })).stock, 0);
});

test('an operator smuggled into a filter is never run', async () => {
  // Without sanitizeFilter, { $ne: null } would match every pair. Now it is a value that is not a
  // string, so the query is refused.
  await assert.rejects(Pair.findOne({ slug: { $ne: null } }), { name: 'CastError' });
});
