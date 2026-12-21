// Shared by the tests that need a database and logged-in visitors.
import { after, before } from 'node:test';
import request from 'supertest';
import { readEnv } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { startLocalDb } from '../src/config/localDb.js';
import { closeDb, connectDb } from '../src/config/db.js';
import { readCatalogue, seedProducts } from '../src/services/catalogue.js';
import mongoose from 'mongoose';

const env = readEnv({ NODE_ENV: 'test', MONGODB_URI: 'mongodb://x', JWT_SECRET: 'k'.repeat(48) });
export const makeApp = () => createApp({ env, dbReady: () => true, log: { error: (...a) => process.env.SHOW_ERRORS && console.error(...a) } });

// A throwaway database with the real catalogue, for the whole test file.
export function useDatabase() {
  let db;
  before(async () => {
    db = await startLocalDb({ keep: false });
    await connectDb(db.uri);
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
    await seedProducts(await readCatalogue(), { stock: true });
  });
  after(async () => {
    await closeDb();
    await db.stop();
  });
}

let counter = 0;
export const PASSWORD = 'one step, then the next';

// A visitor with an account, in a browser that keeps cookies and sends the CSRF token.
// Each one uses its own app, so signup's per-address limit never stops the tests.
export async function visitor() {
  const agent = request.agent(makeApp());
  const { csrfToken } = (await agent.get('/api/auth/csrf')).body;
  const send = (method) => (path, body) => agent[method](path).set('X-CSRF-Token', csrfToken).send(body);
  const email = `visitor${++counter}-${Date.now()}@example.com`;
  await send('post')('/api/auth/signup', { name: 'Visitor', email, password: PASSWORD }).expect(201);
  return { agent, email, csrfToken, get: (path) => agent.get(path), post: send('post'), put: send('put'), patch: send('patch'), del: send('delete') };
}
