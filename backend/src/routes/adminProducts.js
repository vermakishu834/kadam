// /api/admin/products: the sixteen shoes as admins see them (hidden ones too), and the changes they
// may make. Mounted inside routes/admin.js, so every address here is behind authenticate + requireAdmin.
//   GET    /api/admin/products?type=&q=            all shoes, hidden ones too
//   GET    /api/admin/products/:slug               one shoe
//   PATCH  /api/admin/products/:slug               { line, description, price, active, sizes: [{ uk, stock, was }] }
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
import { inTransaction, record } from '../services/audit.js';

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

  const find = async (slug, session = null) => (await Product.findOne({ slug }).session(session)) ?? Promise.reject(notFound('That shoe'));
  const log = (req, action, product, before, after, session) =>
    record({ admin: req.user, action, targetType: 'product', target: product.slug, targetId: product._id, changes: { before, after } }, { session });
  const fileName = (url) => url.split('/').pop();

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
    const { sizes = [], ...rest } = req.valid.body;
    const saved = await inTransaction(async (session) => {
      const product = await find(req.valid.params.slug, session);
      const have = product.sizes.map(({ uk }) => uk);
      if (sizes.some(({ uk }) => !have.includes(uk))) throw new HttpError(400, `This shoe comes only in UK ${have.join(', ')}.`);
      // One conditional update: it matches only while every changed size still has the stock the admin
      // saw, so a checkout or cancel made in between is never overwritten. All of it saves, or nothing.
      const filter = { _id: product._id };
      const options = { returnDocument: 'after', runValidators: true, session };
      const $set = { ...rest };
      if (sizes.length) {
        filter.sizes = mongoose.trusted({ $all: sizes.map(({ uk, was }) => ({ $elemMatch: { uk, stock: was } })) });
        options.arrayFilters = sizes.map(({ uk }, i) => ({ [`s${i}.uk`]: uk }));
        sizes.forEach(({ stock }, i) => ($set[`sizes.$[s${i}].stock`] = stock));
      }
      const updated = await Product.findOneAndUpdate(filter, { $set }, options);
      if (!updated) {
        const now = product.sizes.map(({ uk, stock }) => ({ uk, stock }));
        throw new HttpError(409, 'Stock changed since you opened this shoe. Check the new numbers and try again.', now);
      }
      // The log keeps only what really changed; saving the same values again writes no row.
      const before = {};
      const after = {};
      for (const key of Object.keys(rest)) {
        if (product[key] === updated[key]) continue;
        before[key] = product[key];
        after[key] = updated[key];
      }
      const moved = sizes.filter(({ stock, was }) => stock !== was);
      if (moved.length) {
        before.sizes = moved.map(({ uk, was }) => ({ uk, stock: was }));
        after.sizes = moved.map(({ uk, stock }) => ({ uk, stock }));
      }
      if (Object.keys(after).length) await log(req, 'product.update', product, before, after, session);
      return updated;
    });
    res.json({ product: adminProduct(saved) });
  });

  router.post('/:slug/pictures', uploads, receive, validate({ params: slugParams }), async (req, res) => {
    if (!req.file) throw new HttpError(415, 'Use a JPEG, PNG or WebP picture.');
    const full = () => new HttpError(409, `A shoe has at most ${MAX_PICTURES} pictures. Remove one first.`);
    const product = await find(req.valid.params.slug);
    if (product.images.length >= MAX_PICTURES) throw full();
    const url = await pictures.save(req.file.buffer);
    let saved;
    try {
      saved = await inTransaction(async (session) => {
        // Added only if there is still room, in one step, so two uploads at once cannot pass the limit.
        const updated = await Product.findOneAndUpdate(
          { _id: product._id, [`images.${MAX_PICTURES - 1}`]: mongoose.trusted({ $exists: false }) },
          { $push: { images: url } },
          { returnDocument: 'after', session },
        );
        if (!updated) throw full();
        await log(req, 'picture.add', product, {}, { picture: fileName(url) }, session);
        return updated;
      });
    } catch (err) {
      await pictures.remove(url).catch(() => {}); // nothing was saved, so the file must not stay
      throw err;
    }
    res.status(201).json({ product: adminProduct(saved) });
  });

  router.delete('/:slug/pictures/:name', changes, validate({ params: pictureParams }), async (req, res) => {
    const { slug, name } = req.valid.params;
    const { product, url } = await inTransaction(async (session) => {
      const found = await find(slug, session);
      const image = found.images.find((each) => fileName(each).startsWith(`${name}.`) || fileName(each) === name);
      if (!image) throw notFound('That picture');
      found.images = found.images.filter((each) => each !== image);
      await found.save();
      await log(req, 'picture.remove', found, { picture: fileName(image) }, {}, session);
      return { product: found, url: image };
    });
    // shortcut: a file that cannot be removed stays in storage unnoticed, log it if storage fills up.
    await pictures.remove(url).catch(() => {});
    res.json({ product: adminProduct(product) });
  });

  return router;
}
