// /api/admin/products: the sixteen shoes as admins see them (hidden ones too), and the changes they
// may make. Mounted inside routes/admin.js, so every address here is behind authenticate + requireAdmin.
//   GET    /api/admin/products?type=&q=            all shoes, hidden ones too
//   GET    /api/admin/products/:slug               one shoe
//   PATCH  /api/admin/products/:slug               { line, description, price, active, sizes }
//   POST   /api/admin/products/:slug/pictures      multipart, field "picture" (JPEG/PNG/WebP, 2 MB)
//   DELETE /api/admin/products/:slug/pictures/:name
// New shoes are not made here: each one needs 3D colours and rendered pictures from the scripts
// (npm run products), so they come from products.json. Hiding a shoe (active: false) replaces delete.
import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { Product, publicProduct } from '../models/Product.js';
import { validate } from '../middleware/validate.js';
import { byUser } from '../middleware/rateLimits.js';
import { adminProductPatch, adminProductsQuery, pictureParams, slugParams } from '../schemas/product.js';
import { MAX_BYTES } from '../services/pictures.js';

export const MAX_PICTURES = 6;
export const literal = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const adminProduct = (p) => ({ ...publicProduct(p), active: p.active, updatedAt: p.updatedAt });

export function adminProductRoutes({ pictures }) {
  const router = Router();
  const changes = byUser({ minutes: 15, max: 120 });
  const uploads = byUser({ minutes: 15, max: 30 });

  // The file stays in memory (never a temporary file with the uploader's name) and reading stops
  // after 2 MB. One file, no other fields. The browser's claimed type is only a first filter.
  const readPicture = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_BYTES, files: 1, fields: 0, parts: 1 },
    fileFilter: (_req, file, done) => done(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)),
  }).single('picture');
  const receive = (req, res, next) =>
    readPicture(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'The picture is larger than 2 MB.'));
      next(new HttpError(400, 'Send one picture in the field "picture".'));
    });

  const find = async (slug) => (await Product.findOne({ slug })) ?? Promise.reject(notFound('That shoe'));

  router.get('/', validate({ query: adminProductsQuery }), async (req, res) => {
    const { type, q } = req.valid.query;
    const filter = {};
    if (type) filter.type = type;
    if (q) filter.$or = ['name', 'hindi', 'line', 'slug'].map((field) => ({ [field]: literal(q) }));
    const products = await Product.find(filter).sort({ order: 1 });
    res.json({ products: products.map(adminProduct) });
  });

  router.get('/:slug', validate({ params: slugParams }), async (req, res) => {
    res.json({ product: adminProduct(await find(req.valid.params.slug)) });
  });

  router.patch('/:slug', changes, validate({ params: slugParams, body: adminProductPatch }), async (req, res) => {
    const product = await find(req.valid.params.slug);
    const { sizes, ...rest } = req.valid.body;
    if (sizes) {
      const have = product.sizes.map(({ uk }) => uk).sort((a, b) => a - b).join();
      const sent = sizes.map(({ uk }) => uk).sort((a, b) => a - b).join();
      if (have !== sent) throw new HttpError(400, `Send the stock of exactly these sizes: UK ${have.replaceAll(',', ', ')}.`);
      product.sizes = product.sizes.map(({ uk }) => ({ uk, stock: sizes.find((s) => s.uk === uk).stock }));
    }
    product.set(rest);
    await product.save();
    res.json({ product: adminProduct(product) });
  });

  router.post('/:slug/pictures', uploads, receive, validate({ params: slugParams }), async (req, res) => {
    if (!req.file) throw new HttpError(415, 'Use a JPEG, PNG or WebP picture.');
    const product = await find(req.valid.params.slug);
    if (product.images.length >= MAX_PICTURES) throw new HttpError(409, `A shoe has at most ${MAX_PICTURES} pictures. Remove one first.`);
    const url = await pictures.save(req.file.buffer);
    // Added only if there is still room, in one step, so two uploads at once cannot pass the limit.
    const saved = await Product.findOneAndUpdate(
      { _id: product._id, [`images.${MAX_PICTURES - 1}`]: mongoose.trusted({ $exists: false }) },
      { $push: { images: url } },
      { new: true },
    );
    if (!saved) {
      await pictures.remove(url);
      throw new HttpError(409, `A shoe has at most ${MAX_PICTURES} pictures. Remove one first.`);
    }
    res.status(201).json({ product: adminProduct(saved) });
  });

  router.delete('/:slug/pictures/:name', changes, validate({ params: pictureParams }), async (req, res) => {
    const { slug, name } = req.valid.params;
    const product = await find(slug);
    const url = product.images.find((image) => image.split('/').pop().startsWith(`${name}.`) || image.split('/').pop() === name);
    if (!url) throw notFound('That picture');
    product.images = product.images.filter((image) => image !== url);
    await product.save();
    await pictures.remove(url);
    res.json({ product: adminProduct(product) });
  });

  return router;
}
