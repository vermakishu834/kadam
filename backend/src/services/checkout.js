// The demo checkout: the cart becomes an order in one transaction. Either everything happens (stock
// falls for every line, the order is saved, the cart is emptied) or nothing does.
import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import { HttpError } from '../lib/errors.js';
import { LOG_IN } from '../middleware/auth.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { MOST_OPEN_ORDERS, MOST_PAIRS_PER_ORDER } from '../schemas/cart.js';
import { viewCart } from './cart.js';

const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const newOrderNo = () => `KD${Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join('')}`;
const SHIPPING = 0; // a demo: nothing is ever sent

class SoldOut extends HttpError {}

// Places the order for `user` from their cart. Answers { order, created }: created is false when this
// key already made an order (a double click, a retry after a lost answer), which is then returned again.
export async function placeOrder(user, address, key) {
  const earlier = await Order.findOne({ userId: user._id, idempotencyKey: key });
  if (earlier) return { order: earlier, created: false };

  // From the cart read on: a same-key request that commits now leaves an empty bag or too little stock,
  // and the catch below must answer with its order, not with that error.
  let session;
  try {
    const cart = await Cart.findOne({ userId: user._id });
    const view = cart ? await viewCart(cart) : { items: [] };
    if (!view.items.length) throw new HttpError(409, 'Your bag is empty.');
    const problems = view.items.filter(({ available }) => !available);
    if (problems.length) throw new HttpError(409, 'Some of your bag cannot be bought. Change it and try again.', problems.map(({ slug, uk, problem }) => ({ slug, uk, problem })));

    // The order is made from exactly these lines (the __v check below), so counting them here is enough.
    if (cart.items.reduce((sum, { qty }) => sum + qty, 0) > MOST_PAIRS_PER_ORDER) throw new HttpError(409, `An order can hold at most ${MOST_PAIRS_PER_ORDER} pairs.`);

    // withTransaction runs the callback again by itself if it meets another buyer's transaction (a write
    // conflict). Mongoose's connection.transaction() would also reset created documents before a retry,
    // which fails on strict schemas; nothing here needs it, because every retry builds the order anew.
    session = await mongoose.startSession();
    let order;
    await session.withTransaction(async () => {
      // The account may have been suspended since the request was let in.
      if (!(await User.exists({ _id: user._id, status: 'active' }).session(session))) throw LOG_IN();
      // Two checkouts at once cannot both slip past this: each must empty the same cart below, so one is
      // run again and meets the changed cart.
      const open = await Order.countDocuments({ userId: user._id, status: mongoose.trusted({ $in: ['placed', 'packed'] }) }).session(session);
      if (open >= MOST_OPEN_ORDERS) throw new HttpError(409, `You already have ${MOST_OPEN_ORDERS} open orders. Wait for one to ship or cancel one.`);
      const items = [];
      for (const { product: id, uk, qty, design } of cart.items) {
        // One conditional step: lower the stock only if there is still enough. Two buyers of the last
        // pair cannot both succeed, and stock can never go below zero.
        const product = await Product.findOneAndUpdate(
          { _id: id, active: true, sizes: mongoose.trusted({ $elemMatch: { uk, stock: { $gte: qty } } }) },
          { $inc: { 'sizes.$.stock': -qty } },
          { session, returnDocument: 'after' },
        );
        if (!product) {
          const now = await Product.findById(id).session(session);
          const left = now?.sizes.find((s) => s.uk === uk)?.stock ?? 0;
          throw new SoldOut(409, left ? `Only ${left} left of ${now.name} in UK ${uk}.` : `${now?.name ?? 'A shoe'} in UK ${uk} has just sold out.`);
        }
        items.push({ product: product._id, slug: product.slug, name: product.name, type: product.type, uk, qty, design, price: product.price, lineTotal: product.price * qty });
      }
      const subtotal = items.reduce((sum, { lineTotal }) => sum + lineTotal, 0);
      const now = new Date();
      const [created] = await Order.create(
        [{ orderNo: newOrderNo(), userId: user._id, items, address, subtotal, shipping: SHIPPING, total: subtotal + SHIPPING, statusHistory: [{ status: 'placed', at: now }], idempotencyKey: key }],
        { session },
      );
      // Only the cart as it was read: if another tab changed it meanwhile, stop and let the visitor look again.
      const emptied = await Cart.updateOne({ _id: cart._id, __v: cart.__v }, { $set: { items: [] }, $inc: { __v: 1 } }, { session });
      if (!emptied.modifiedCount) throw new HttpError(409, 'Your bag changed in another tab. Check it and try again.');
      order = created;
    });
    return { order, created: true };
  } catch (err) {
    // The same key at the same moment (a double click): the other request made the order, and this one
    // then meets an emptied bag, a duplicate key, the last pair gone or the open-orders limit.
    const made = await Order.findOne({ userId: user._id, idempotencyKey: key });
    if (made) return { order: made, created: false };
    if (err.code === 11000 && err.keyPattern?.idempotencyKey) throw new HttpError(409, 'This order is being placed. Wait a moment.');
    throw err;
  } finally {
    await session?.endSession();
  }
}
