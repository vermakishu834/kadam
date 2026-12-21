// Starts the API: database first, then the HTTP server. Stops cleanly when Render (or Ctrl+C) asks.
// Run with `npm run dev` (reloads on change, reads backend/.env) or `npm start`.
import { createServer } from 'node:http';
import { env, isProduction } from './config/env.js';
import { closeDb, connectDb, dbReady } from './config/db.js';
import { createApp } from './app.js';

let localDb = null;
let uri = env.MONGODB_URI;
if (!uri) {
  // Only outside production (env.js refuses a missing address there).
  const { startLocalDb } = await import('./config/localDb.js');
  localDb = await startLocalDb();
  uri = localDb.uri;
  console.log('Using the private local database in backend/.data');
}
await connectDb(uri);

// Development only: an empty database gets the catalogue by itself (production uses npm run seed).
if (!isProduction) {
  const { Product } = await import('./models/Product.js');
  if (!(await Product.estimatedDocumentCount())) {
    const { readCatalogue, seedProducts } = await import('./services/catalogue.js');
    const { added } = await seedProducts(await readCatalogue());
    console.log(`Empty database: added the ${added} shoes from products.json`);
  }
}

const server = createServer(createApp({ env, dbReady }));
// Slow clients cannot hold connections open forever.
server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;
server.listen(env.PORT, () => console.log(`KADAM API on http://localhost:${env.PORT} (${isProduction ? 'production' : env.NODE_ENV})`));

let stopping = false;
async function stop(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal}: finishing open requests, then stopping`);
  const force = setTimeout(() => process.exit(1), 10_000).unref();
  server.close(async () => {
    await closeDb();
    await localDb?.stop();
    clearTimeout(force);
    process.exit(0);
  });
  server.closeIdleConnections();
}
process.on('SIGTERM', () => stop('SIGTERM'));
process.on('SIGINT', () => stop('SIGINT'));
