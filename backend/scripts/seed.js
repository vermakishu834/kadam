// Puts the catalogue (frontend/src/data/products.json) into the database.
//   npm run seed            add new shoes, update texts, prices and colours, keep the stock
//   npm run seed -- --stock also reset the stock to the numbers in the file
// Uses MONGODB_URI from backend/.env, or the private local database when it is empty.
import { env } from '../src/config/env.js';
import { closeDb, connectDb } from '../src/config/db.js';
import { readCatalogue, seedProducts } from '../src/services/catalogue.js';

const local = env.MONGODB_URI ? null : await (await import('../src/config/localDb.js')).startLocalDb();
try {
  await connectDb(env.MONGODB_URI ?? local.uri);
  const products = await readCatalogue();
  const { added, updated } = await seedProducts(products, { stock: process.argv.includes('--stock') });
  console.log(`${products.length} shoes in the file: ${added} added, ${updated} updated.`);
} finally {
  await closeDb();
  await local?.stop();
}
