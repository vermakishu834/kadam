// Moving an order: one stair forward, or cancel. Admins and customers go through this one function,
// so the rules and the transaction are the same for both.
import mongoose from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { record } from './audit.js';

// The statuses an order may come from to reach each one. Nothing leads back to "placed".
const FROM = { packed: ['placed'], shipped: ['packed'], delivered: ['shipped'], cancelled: ['placed', 'packed'] };

// `filter` says which order (a customer's also carries their userId); `by` is 'customer' or 'admin'.
// `admin` (req.user) is given for admin changes only: they also go into the audit log.
export async function moveOrder(filter, to, by, admin) {
  const session = await mongoose.startSession();
  try {
    let order;
    // Two changes at the same moment are a write conflict: withTransaction runs the loser again,
    // and it then reads what the winner saved.
    await session.withTransaction(async () => {
      const found = await Order.findOne(filter).session(session);
      if (!found) throw notFound('That order');
      // Cancelling twice is not an error, and puts nothing back a second time.
      if (to === 'cancelled' && found.status === 'cancelled') {
        order = found;
        return;
      }
      const refused = () => new HttpError(409, to === 'cancelled' ? `A ${found.status} order cannot be cancelled.` : `A ${found.status} order cannot be moved to ${to}.`);
      if (!FROM[to]?.includes(found.status)) throw refused();
      // Only if the status is still the one just read.
      order = await Order.findOneAndUpdate(
        { ...filter, status: found.status },
        { $set: { status: to }, $push: { statusHistory: { status: to, at: new Date(), by } } },
        { session, returnDocument: 'after' },
      );
      if (!order) throw refused();
      if (admin) {
        const changes = { before: { status: found.status }, after: { status: to } };
        await record({ admin, action: 'order.status', targetType: 'order', target: order.orderNo, targetId: order._id, changes }, { session });
      }
      if (to !== 'cancelled') return;
      // Every pair goes back, also to a shoe that is hidden now.
      for (const { product, uk, qty } of order.items) {
        await Product.updateOne({ _id: product, 'sizes.uk': uk }, { $inc: { 'sizes.$.stock': qty } }, { session });
      }
    });
    return order;
  } finally {
    await session.endSession();
  }
}
