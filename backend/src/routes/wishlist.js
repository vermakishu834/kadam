// /api/wishlist: shoes the logged-in visitor wants to remember. Always the caller's own list.
//   GET    /api/wishlist        the shoes, as the shop shows them
//   PUT    /api/wishlist/raat   add (again changes nothing)
//   DELETE /api/wishlist/raat   remove
import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { Product, publicProduct } from '../models/Product.js';
import { User } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { byUser } from '../middleware/rateLimits.js';
import { wishParams } from '../schemas/cart.js';

const MOST = 100;

export function wishlistRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));
  const writes = byUser({ minutes: 15, max: 150 });

  // Shoes hidden since they were added are left out.
  const show = async (ids) => {
    const products = await Product.find({ _id: mongoose.trusted({ $in: ids }), active: true });
    const byId = new Map(products.map((p) => [p.id, p]));
    return { products: ids.map((id) => byId.get(String(id))).filter(Boolean).map(publicProduct) };
  };

  router.get('/', validate(), async (req, res) => res.json(await show(req.user.wishlist)));

  router.put('/:slug', writes, validate({ params: wishParams }), async (req, res) => {
    const product = await Product.findOne({ slug: req.valid.params.slug, active: true });
    if (!product) throw notFound('That shoe');
    // One atomic step: add only if it is not there yet and the list is not full.
    const user = await User.findOneAndUpdate(
      { _id: req.user._id, [`wishlist.${MOST - 1}`]: mongoose.trusted({ $exists: false }) },
      { $addToSet: { wishlist: product._id } },
      { returnDocument: 'after' },
    );
    if (!user) throw new HttpError(409, `A wishlist holds at most ${MOST} shoes.`);
    res.json(await show(user.wishlist));
  });

  router.delete('/:slug', writes, validate({ params: wishParams }), async (req, res) => {
    const product = await Product.findOne({ slug: req.valid.params.slug });
    const user = product ? await User.findByIdAndUpdate(req.user._id, { $pull: { wishlist: product._id } }, { returnDocument: 'after' }) : req.user;
    res.json(await show(user.wishlist));
  });

  return router;
}
