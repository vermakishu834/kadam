// /api/products: the shop. Public, read only.
//   GET /api/products?type=chelsea&q=night&minPrice=4000&maxPrice=6000&size=8&sort=price-asc&page=1&perPage=24
//   GET /api/products/raat
import { Router } from 'express';
import mongoose from 'mongoose';
import { notFound } from '../lib/errors.js';
import { Product, publicProduct } from '../models/Product.js';
import { validate } from '../middleware/validate.js';
import { limit } from '../middleware/rateLimits.js';
import { productsQuery, slugParams } from '../schemas/product.js';

const ORDER = {
  featured: { order: 1 },
  'price-asc': { price: 1, order: 1 },
  'price-desc': { price: -1, order: 1 },
  name: { name: 1 },
};

// Search text is matched literally: characters such as . * ( ) lose their regex meaning, so a search
// cannot become a slow pattern (ReDoS) or match everything.
const literal = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

export function productRoutes() {
  const router = Router();
  // Searching costs the database more than browsing, so it has its own limit.
  const searchLimit = limit({ minutes: 1, max: 30, skip: (req) => !req.query.q });

  router.get('/', searchLimit, validate({ query: productsQuery }), async (req, res) => {
    const { type, q, minPrice, maxPrice, size, sort, page, perPage } = req.valid.query;
    // Our own operators are marked trusted (see config/db.js); every value in them is already checked.
    const filter = { active: true };
    if (type) filter.type = type;
    if (minPrice !== undefined || maxPrice !== undefined) filter.price = mongoose.trusted({ ...(minPrice !== undefined && { $gte: minPrice }), ...(maxPrice !== undefined && { $lte: maxPrice }) });
    if (size !== undefined) filter.sizes = mongoose.trusted({ $elemMatch: { uk: size, stock: { $gt: 0 } } });
    if (q) {
      const pattern = literal(q);
      filter.$or = ['name', 'hindi', 'line', 'description', 'use'].map((field) => ({ [field]: pattern }));
    }

    const [products, total] = await Promise.all([
      Product.find(filter).sort(ORDER[sort]).skip((page - 1) * perPage).limit(perPage),
      Product.countDocuments(filter),
    ]);
    res.json({ products: products.map(publicProduct), total, page, pages: Math.max(1, Math.ceil(total / perPage)) });
  });

  router.get('/:slug', validate({ params: slugParams }), async (req, res) => {
    const product = await Product.findOne({ slug: req.valid.params.slug, active: true });
    if (!product) throw notFound('That shoe');
    res.json({ product: publicProduct(product) });
  });

  return router;
}
