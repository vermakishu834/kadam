// /api/admin: the shop's back office (Phase 6 adds products, orders, users and the audit log).
// Every address here first checks the login, then the role IN THE DATABASE (requireAdmin), so a
// demoted admin loses access with the very next request. To customers it all looks like a 404.
//   GET /api/admin/stats   counts and demo revenue for the dashboard
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';

export function adminRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }), requireAdmin);

  router.get('/stats', validate(), async (_req, res) => {
    const [products, customers, orders, [money]] = await Promise.all([
      Product.countDocuments({ active: true }),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments(),
      // A fixed pipeline with no visitor input in it.
      Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, revenue: { $sum: '$total' } } }]),
    ]);
    res.json({ products, customers, orders, revenue: money?.revenue ?? 0, demo: true });
  });

  return router;
}
