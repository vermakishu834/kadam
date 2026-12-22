// /api/orders: the visitor's own orders. Demo only: no payment, nothing is delivered.
//   POST /api/orders   { addressId } or { address }   header Idempotency-Key: <uuid>
//   GET  /api/orders[?page=2]                            newest first, 10 per page
//   GET  /api/orders/KD7Q4M9XA2BC
//   POST /api/orders/KD7Q4M9XA2BC/cancel                 while placed or packed; the pairs go back in stock
// Somebody else's order answers 404, exactly like one that does not exist: an order number grants nothing.
import { Router } from 'express';
import { HttpError, notFound } from '../lib/errors.js';
import { Order, publicOrder } from '../models/Order.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { byUser } from '../middleware/rateLimits.js';
import { checkoutBody, idempotencyKey, orderParams, ordersQuery } from '../schemas/order.js';
import { placeOrder } from '../services/checkout.js';
import { moveOrder } from '../services/orderStatus.js';

const PER_PAGE = 10;

export function orderRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));

  router.post('/', byUser({ minutes: 15, max: 10 }), validate({ body: checkoutBody }), async (req, res) => {
    const key = idempotencyKey.safeParse(req.get('Idempotency-Key') ?? '');
    if (!key.success) throw new HttpError(400, key.error.issues[0].message);
    const { addressId, address } = req.valid.body;
    // A saved address is looked up among the caller's own; another person's id is simply not there.
    const saved = addressId && req.user.addresses.id(addressId);
    if (addressId && !saved) throw notFound('That address');
    // The order keeps its own copy of the address: editing the saved one later changes no old order.
    const { name, phone, line1, line2, city, state, pin } = saved ?? address;
    const { order, created } = await placeOrder(req.user, { name, phone, line1, line2, city, state, pin }, key.data);
    res.status(created ? 201 : 200).json({ order: publicOrder(order) });
  });

  router.get('/', validate({ query: ordersQuery }), async (req, res) => {
    const { page } = req.valid.query;
    const filter = { userId: req.user._id };
    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE),
      Order.countDocuments(filter),
    ]);
    res.json({ orders: orders.map(publicOrder), total, page, pages: Math.max(1, Math.ceil(total / PER_PAGE)) });
  });

  router.get('/:orderNo', validate({ params: orderParams }), async (req, res) => {
    // Both conditions in one query: the number and the owner.
    const order = await Order.findOne({ orderNo: req.valid.params.orderNo, userId: req.user._id });
    if (!order) throw notFound('That order');
    res.json({ order: publicOrder(order) });
  });

  router.post('/:orderNo/cancel', byUser({ minutes: 15, max: 10 }), validate({ params: orderParams }), async (req, res) => {
    const order = await moveOrder({ orderNo: req.valid.params.orderNo, userId: req.user._id }, 'cancelled', 'customer');
    res.json({ order: publicOrder(order) });
  });

  return router;
}
