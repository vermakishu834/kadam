// /api/admin: the shop's back office (Phase 6 adds products, orders, users and the audit log).
// Every address here first checks the login, then the role IN THE DATABASE (requireAdmin), so a
// demoted admin loses access with the very next request. To customers it all looks like a 404,
// except the order, user and audit routes, which answer them 403 (owner's decision).
//   /api/admin/orders      all orders and their status (routes/adminOrders.js)
//   /api/admin/users       accounts: list, suspend, reactivate (routes/adminUsers.js)
//   /api/admin/audit       what admins changed, read only (routes/adminAudit.js)
//   /api/admin/products    shoes, stock and pictures (routes/adminProducts.js)
//   GET /api/admin/stats   the dashboard: counts, demo revenue, 14 days, best sellers, low stock, recent orders
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import mongoose from 'mongoose';
import { Order, STATUSES } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { adminProductRoutes } from './adminProducts.js';
import { adminOrderRoutes } from './adminOrders.js';
import { adminUserRoutes } from './adminUsers.js';
import { adminAuditRoutes } from './adminAudit.js';
import { HttpError } from '../lib/errors.js';
import { maskEmail } from '../lib/maskEmail.js';
import { securityEvent } from '../lib/securityLog.js';

export { maskEmail };

const DAYS = 14; // the dashboard's chart
const LOW = 3; // from this many pairs down a size counts as running low
const ZONE = 'Asia/Kolkata';

// "2026-12-22" for a moment, as the calendar reads in India.
const dayIn = (timeZone, date) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

// The order, user and audit routes say "forbidden" instead. The role comes from the database (req.user) here too.
const forbidOthers = (req, _res, next) => {
  if (req.user.role === 'admin') return next();
  securityEvent(req, 'admin-refused', { status: 403 });
  next(new HttpError(403, 'Only admins can do this.'));
};

export function adminRoutes({ sessions, cookies, pictures }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));
  router.use('/orders', forbidOthers, adminOrderRoutes()); // before requireAdmin, which would answer 404
  router.use('/users', forbidOthers, adminUserRoutes({ sessions }));
  router.use('/audit', forbidOthers, adminAuditRoutes());
  router.use(requireAdmin);
  router.use('/products', adminProductRoutes({ pictures }));

  router.get('/stats', validate(), async (_req, res) => {
    // One day more than the chart: an Indian day starts at 18:30 UTC the day before. Extra days are not drawn.
    const since = new Date(Date.now() - DAYS * 86_400_000);
    since.setUTCHours(0, 0, 0, 0);
    const counted = { status: { $ne: 'cancelled' } };
    // Fixed pipelines with no visitor input in them.
    const [products, customers, orders, [money], statuses, daily, top, low, recent] = await Promise.all([
      Product.countDocuments({ active: true }),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments(),
      Order.aggregate([{ $match: counted }, { $group: { _id: null, revenue: { $sum: '$total' } } }]),
      Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { ...counted, createdAt: mongoose.trusted({ $gte: since }) } },
        { $group: { _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: ZONE } }, orders: { $sum: 1 }, revenue: { $sum: '$total' } } },
      ]),
      Order.aggregate([
        { $match: counted },
        { $unwind: '$items' },
        { $group: { _id: '$items.slug', name: { $first: '$items.name' }, pairs: { $sum: '$items.qty' }, revenue: { $sum: '$items.lineTotal' } } },
        { $sort: { pairs: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Product.aggregate([
        { $match: { active: true } },
        { $unwind: '$sizes' },
        { $match: { 'sizes.stock': mongoose.trusted({ $lte: LOW }) } },
        { $sort: { 'sizes.stock': 1, name: 1 } },
        { $limit: 8 },
        { $project: { _id: 0, slug: 1, name: 1, uk: '$sizes.uk', stock: '$sizes.stock' } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(6).populate('userId', 'email').lean(),
    ]);

    const byDay = new Map(daily.map(({ _id, orders: n, revenue }) => [_id, { orders: n, revenue }]));
    res.json({
      products,
      customers,
      orders,
      revenue: money?.revenue ?? 0,
      byStatus: Object.fromEntries(STATUSES.map((status) => [status, statuses.find(({ _id }) => _id === status)?.n ?? 0])),
      // Every one of the last DAYS days, also the empty ones, oldest first, in Indian time.
      days: Array.from({ length: DAYS }, (_, i) => {
        const day = dayIn(ZONE, new Date(Date.now() - (DAYS - 1 - i) * 86_400_000));
        return { day, ...(byDay.get(day) ?? { orders: 0, revenue: 0 }) };
      }),
      top: top.map(({ _id, name, pairs, revenue }) => ({ slug: _id, name, pairs, revenue })),
      lowStock: low,
      recent: recent.map((o) => ({
        orderNo: o.orderNo,
        status: o.status,
        placedAt: o.createdAt,
        total: o.total,
        pairs: o.items.reduce((sum, { qty }) => sum + qty, 0),
        customer: maskEmail(o.userId?.email),
      })),
      demo: true,
    });
  });

  return router;
}
