// A placed (demo) order. It keeps a copy of every name and price as they were when it was placed,
// so later price changes never rewrite old orders. Only the server writes it.
import mongoose from 'mongoose';

export const STATUSES = ['placed', 'packed', 'shipped', 'delivered', 'cancelled'];

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    slug: String,
    name: String,
    type: String,
    uk: Number,
    qty: Number,
    design: { type: String, default: null },
    price: Number, // whole rupees, copied from the product at checkout
    lineTotal: Number,
  },
  { _id: false },
);

const addressSchema = new mongoose.Schema({ name: String, phone: String, line1: String, line2: String, city: String, state: String, pin: String }, { _id: false });

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [itemSchema], required: true },
    address: { type: addressSchema, required: true },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, required: true },
    total: { type: Number, required: true },
    status: { type: String, enum: STATUSES, default: 'placed' },
    // `by` says who made a change; the first 'placed' entry has none.
    statusHistory: { type: [{ status: { type: String, enum: STATUSES }, at: Date, by: { type: String, enum: ['customer', 'admin'] }, _id: false }], default: [] },
    idempotencyKey: { type: String, required: true },
  },
  { timestamps: true, strict: 'throw' },
);
// The same checkout attempt (key) of the same visitor can only ever make one order.
orderSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 }); // the admin list and dashboard: everyone's, newest first

export const Order = mongoose.models.Order ?? mongoose.model('Order', orderSchema);

// What the visitor sees: no database ids, no user id, no idempotency key.
export const publicOrder = (o) => ({
  orderNo: o.orderNo,
  status: o.status,
  placedAt: o.createdAt,
  items: o.items.map(({ slug, name, type, uk, qty, design, price, lineTotal }) => ({ slug, name, type, uk, qty, design, price, lineTotal })),
  pairs: o.items.reduce((sum, { qty }) => sum + qty, 0),
  address: o.address,
  subtotal: o.subtotal,
  shipping: o.shipping,
  total: o.total,
  statusHistory: o.statusHistory.map(({ status, at }) => ({ status, at })),
  demo: true,
});
