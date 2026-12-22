// /api/admin/orders: every visitor's orders, for admins. Mounted inside routes/admin.js, behind
// authenticate and a role check that answers 403. Demo orders only.
//   GET   /api/admin/orders?status=&q=&page=    newest first, 20 per page; q = part of an order number
//   GET   /api/admin/orders/:orderNo            one order with who changed its status
//   PATCH /api/admin/orders/:orderNo            { status }: one stair forward, or cancelled
import { Router } from 'express';
import { notFound } from '../lib/errors.js';
import { maskEmail } from '../lib/maskEmail.js';
import { Order, publicOrder } from '../models/Order.js';
import { validate } from '../middleware/validate.js';
import { byUser } from '../middleware/rateLimits.js';
import { adminOrderPatch, adminOrdersQuery, orderParams } from '../schemas/order.js';
import { moveOrder } from '../services/orderStatus.js';
import { literal } from './adminProducts.js';

const PER_PAGE = 20;

// The customer's view plus who made each change and a masked email. `o.userId` must be populated.
const adminOrder = (o) => ({
  ...publicOrder(o),
  statusHistory: o.statusHistory.map(({ status, at, by }) => ({ status, at, by })),
  customer: maskEmail(o.userId?.email),
});

export function adminOrderRoutes() {
  const router = Router();
  const changes = byUser({ minutes: 15, max: 120 });

  router.get('/', validate({ query: adminOrdersQuery }), async (req, res) => {
    const { status, q, page } = req.valid.query;
    const filter = {};
    if (status) filter.status = status;
    if (q) filter.orderNo = literal(q);
    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).populate('userId', 'email'),
      Order.countDocuments(filter),
    ]);
    res.json({
      orders: orders.map(adminOrder).map(({ orderNo, status: now, placedAt, total: money, pairs, customer }) => ({ orderNo, status: now, placedAt, total: money, pairs, customer })),
      page,
      pages: Math.max(1, Math.ceil(total / PER_PAGE)),
      total,
      demo: true,
    });
  });

  router.get('/:orderNo', validate({ params: orderParams }), async (req, res) => {
    const order = await Order.findOne({ orderNo: req.valid.params.orderNo }).populate('userId', 'email');
    if (!order) throw notFound('That order');
    res.json({ order: adminOrder(order) });
  });

  router.patch('/:orderNo', changes, validate({ params: orderParams, body: adminOrderPatch }), async (req, res) => {
    const order = await moveOrder({ orderNo: req.valid.params.orderNo }, req.valid.body.status, 'admin', req.user);
    res.json({ order: adminOrder(await order.populate('userId', 'email')) });
  });

  return router;
}
