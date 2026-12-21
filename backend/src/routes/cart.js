// /api/cart: the logged-in visitor's own cart. There is no user id in any address or body: the cart
// is always the caller's (from the login token).
//   GET    /api/cart                                   the cart with today's prices and totals
//   PUT    /api/cart/items   { slug, uk, qty, design } set one line to qty pairs
//   DELETE /api/cart/items?slug=raat&uk=7[&design=..]   remove one line
//   POST   /api/cart/merge   { items: [...] }          add the guest bag after login
import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { byUser } from '../middleware/rateLimits.js';
import { mergeBody, removeLineQuery, setLineBody } from '../schemas/cart.js';
import { loadCart, removeLine, save, setLine, viewCart } from '../services/cart.js';

export function cartRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));
  const writes = byUser({ minutes: 15, max: 150 });

  router.get('/', validate(), async (req, res) => {
    res.json(await viewCart(await loadCart(req.user._id)));
  });

  router.put('/items', writes, validate({ body: setLineBody }), async (req, res) => {
    const cart = await loadCart(req.user._id);
    await setLine(cart, req.valid.body);
    await save(cart);
    res.json(await viewCart(cart));
  });

  router.delete('/items', writes, validate({ query: removeLineQuery }), async (req, res) => {
    const cart = await loadCart(req.user._id);
    await removeLine(cart, req.valid.query);
    await save(cart);
    res.json(await viewCart(cart));
  });

  // The guest bag may be old: a shoe sold out or removed since. Those lines are skipped and named,
  // the rest are added (at most the stock), and the merge itself never fails because of them.
  router.post('/merge', writes, validate({ body: mergeBody }), async (req, res) => {
    const cart = await loadCart(req.user._id);
    const skipped = [];
    for (const item of req.valid.body.items) {
      try {
        await setLine(cart, item, { add: true, cap: true });
      } catch (err) {
        if (!(err instanceof HttpError)) throw err;
        skipped.push({ slug: item.slug, uk: item.uk, design: item.design, reason: err.message });
      }
    }
    await save(cart);
    res.json({ ...(await viewCart(cart)), skipped });
  });

  return router;
}
