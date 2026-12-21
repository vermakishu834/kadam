// Fills the products collection from frontend/src/data/products.json, the one source of the catalogue.
// Running it again updates names, texts, prices and colours, but keeps the stock (orders change it),
// unless `stock: true`.
import { readFile } from 'node:fs/promises';
import { productInput } from '../schemas/product.js';
import { Product } from '../models/Product.js';

export const CATALOGUE = new URL('../../../frontend/src/data/products.json', import.meta.url);

export async function readCatalogue(file = CATALOGUE) {
  const list = JSON.parse(await readFile(file, 'utf8'));
  // Every product is checked like an admin form would be: a broken entry stops the seed.
  return list.map((entry, i) => {
    const result = productInput.safeParse(entry);
    if (!result.success) throw new Error(`products.json, entry ${i} (${entry.slug}): ${result.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`).join('; ')}`);
    return result.data;
  });
}

export async function seedProducts(products, { stock = false } = {}) {
  const writes = products.map(({ sizes, ...fields }, order) => ({
    updateOne: {
      filter: { slug: fields.slug },
      update: stock ? { $set: { ...fields, order, sizes } } : { $set: { ...fields, order }, $setOnInsert: { sizes } },
      upsert: true,
    },
  }));
  const result = await Product.bulkWrite(writes, { ordered: true });
  return { added: result.upsertedCount, updated: result.modifiedCount };
}
