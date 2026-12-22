// Saved designs and their share links.
//   GET    /api/designs              your designs, newest first
//   POST   /api/designs { slug, code, title }   save (the same design again returns the saved one)
//   PATCH  /api/designs/:id { title }           rename
//   DELETE /api/designs/:id                     delete (its share link stops working)
//   GET    /api/share/:shareId       public: the shoe and its colour code, nothing about the person
import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { Design } from '../models/Design.js';
import { Product } from '../models/Product.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { byUser, limit } from '../middleware/rateLimits.js';
import { PARTS } from '../schemas/product.js';
import { MOST_DESIGNS, designParams, renameDesignBody, saveDesignBody, shareParams } from '../schemas/design.js';

// What the owner sees. `available`: the shoe is still sold.
const ownDesign = (design, product) => ({
  id: design.id,
  title: design.title,
  slug: product?.slug ?? null,
  name: product?.name ?? 'A shoe no longer sold',
  type: product?.type ?? null,
  code: design.code,
  shareId: design.shareId,
  available: Boolean(product?.active),
  createdAt: design.createdAt,
});

export function designRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));
  const saves = byUser({ minutes: 15, max: 30 });

  // The design is looked up by its id AND the caller: another person's design is just "not found".
  const own = async (req) => {
    const design = await Design.findOne({ _id: req.valid.params.id, userId: req.user._id });
    if (!design) throw notFound('That design');
    return design;
  };
  const withProduct = async (design) => ownDesign(design, await Product.findById(design.product));

  router.get('/', validate(), async (req, res) => {
    const designs = await Design.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const products = await Product.find({ _id: mongoose.trusted({ $in: designs.map(({ product }) => product) }) });
    const byId = new Map(products.map((p) => [p.id, p]));
    res.json({ designs: designs.map((d) => ownDesign(d, byId.get(String(d.product)))) });
  });

  router.post('/', saves, validate({ body: saveDesignBody }), async (req, res) => {
    const { slug, code, title } = req.valid.body;
    const product = await Product.findOne({ slug, active: true });
    if (!product) throw notFound('That shoe');
    if (code.length !== PARTS[product.type].length) throw new HttpError(400, 'This design does not fit this shoe.');
    const find = () => Design.findOne({ userId: req.user._id, product: product._id, code });
    const saved = await find();
    if (saved) return res.json({ design: ownDesign(saved, product) });
    // shortcut: count, then create: saves of different designs sent at the same moment can go a few
    // over the cap. The limit of 30 saves in 15 minutes (`saves`) bounds how far.
    if ((await Design.countDocuments({ userId: req.user._id })) >= MOST_DESIGNS) throw new HttpError(409, `You can keep at most ${MOST_DESIGNS} designs. Delete one first.`);
    try {
      const design = await Design.create({ userId: req.user._id, product: product._id, code, title });
      res.status(201).json({ design: ownDesign(design, product) });
    } catch (err) {
      // Saved twice at the same moment: the other request made it.
      if (err.code !== 11000) throw err;
      res.json({ design: ownDesign(await find(), product) });
    }
  });

  router.patch('/:id', saves, validate({ params: designParams, body: renameDesignBody }), async (req, res) => {
    const design = await own(req);
    design.title = req.valid.body.title;
    await design.save();
    res.json({ design: await withProduct(design) });
  });

  router.delete('/:id', validate({ params: designParams }), async (req, res) => {
    await (await own(req)).deleteOne();
    res.status(204).end();
  });

  return router;
}

// Public, no login: anyone with the link sees the design. Only the shoe and the code: no title
// (the visitor may have written anything there), no person, no dates, no database ids.
export function shareRoutes() {
  const router = Router();
  const lookups = limit({ minutes: 15, max: 120 }); // slows anyone trying links at random

  router.get('/:shareId', lookups, validate({ params: shareParams }), async (req, res) => {
    const design = await Design.findOne({ shareId: req.valid.params.shareId });
    const product = design && (await Product.findOne({ _id: design.product, active: true }));
    if (!product) throw notFound('That design');
    res.json({ design: { slug: product.slug, name: product.name, hindi: product.hindi, type: product.type, code: design.code } });
  });

  return router;
}
