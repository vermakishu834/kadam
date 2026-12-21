// The cart's rules: every line is checked against the product in the database (it exists, is on
// sale, has that size, has the stock, the design fits the shoe), and every total is worked out here.
import mongoose from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { PARTS } from '../schemas/product.js';
import { MOST_LINES, MOST_PER_LINE } from '../schemas/cart.js';

export const loadCart = async (userId) => (await Cart.findOne({ userId })) ?? new Cart({ userId, items: [] });

const sameLine = (a, product, uk, design) => a.product.equals(product._id) && a.uk === uk && (a.design ?? null) === design;

// Why a line cannot be bought as asked, or null. `qty` is the quantity the line would have.
export function problem(product, uk, qty, design) {
  if (!product?.active) return 'This shoe is no longer sold.';
  const size = product.sizes.find((s) => s.uk === uk);
  if (!size) return `${product.name} does not come in UK ${uk}.`;
  if (design && design.length !== PARTS[product.type].length) return 'This design does not fit this shoe.';
  if (size.stock === 0) return `UK ${uk} is sold out.`;
  if (qty > size.stock) return `Only ${size.stock} left in UK ${uk}.`;
  return null;
}

// Sets one line to exactly `qty` pairs. With `add` the pairs are added to the line, and with `cap`
// a quantity above the stock becomes the stock (merging an old guest bag) instead of an error.
export async function setLine(cart, { slug, uk, qty, design }, { add = false, cap = false } = {}) {
  const product = await Product.findOne({ slug });
  if (!product) throw notFound('That shoe');
  const found = cart.items.find((item) => sameLine(item, product, uk, design));
  let want = add && found ? Math.min(MOST_PER_LINE, found.qty + qty) : qty;
  const stock = product.sizes.find((s) => s.uk === uk)?.stock ?? 0;
  if (cap && stock > 0) want = Math.min(want, stock);
  const reason = problem(product, uk, want, design);
  if (reason) throw new HttpError(409, reason);
  if (found) found.qty = want;
  else if (cart.items.length >= MOST_LINES) throw new HttpError(409, `A bag holds at most ${MOST_LINES} different shoes.`);
  else cart.items.push({ product: product._id, uk, qty: want, design });
}

export async function removeLine(cart, { slug, uk, design }) {
  const product = await Product.findOne({ slug });
  if (product) cart.items = cart.items.filter((item) => !sameLine(item, product, uk, design));
}

// Saves, or tells the visitor that another tab was faster.
export async function save(cart) {
  try {
    await cart.save();
  } catch (err) {
    // VersionError: an older copy was saved over. 11000: two tabs created the first cart at once.
    if (err.name === 'VersionError' || err.code === 11000) throw new HttpError(409, 'Your bag changed in another tab. Try again.');
    throw err;
  }
}

// What the visitor sees: today's price and stock for every line, and totals worked out here.
// Lines that cannot be bought any more stay visible, marked, and do not count.
export async function viewCart(cart) {
  const ids = cart.items.map(({ product }) => product);
  const products = await Product.find({ _id: mongoose.trusted({ $in: ids }) });
  const byId = new Map(products.map((p) => [p.id, p]));
  const items = cart.items.map(({ product: id, uk, qty, design }) => {
    const product = byId.get(String(id));
    const stock = product?.sizes.find((s) => s.uk === uk)?.stock ?? 0;
    const reason = problem(product, uk, qty, design);
    return {
      slug: product?.slug ?? null,
      name: product?.name ?? 'A shoe no longer sold',
      type: product?.type ?? null,
      uk,
      qty,
      design,
      price: product?.price ?? null,
      lineTotal: reason ? 0 : product.price * qty,
      stock,
      available: !reason,
      problem: reason,
    };
  });
  const counted = items.filter(({ available }) => available);
  return {
    items,
    pairs: counted.reduce((sum, { qty }) => sum + qty, 0),
    subtotal: counted.reduce((sum, { lineTotal }) => sum + lineTotal, 0),
  };
}
