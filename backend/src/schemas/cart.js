// What the cart and wishlist routes accept. There is no price, total, stock or user id anywhere:
// the server knows those itself.
import { z } from 'zod';
import { slug } from './product.js';

export const MOST_PER_LINE = 10; // pairs of one shoe in one size
export const MOST_LINES = 20;
// So one account cannot empty the stock with demo orders.
export const MOST_PAIRS_PER_ORDER = 10;
export const MOST_OPEN_ORDERS = 3; // placed or packed

// The customizer's code: one letter per part, "." for "as made", a to p for the sixteen swatches.
// Its exact length depends on the shoe, so the service checks that against the product.
export const designCode = z
  .string()
  .regex(/^[a-p.]{1,12}$/, 'Not a design code.')
  .refine((code) => /[a-p]/.test(code), 'A design without changes is the shoe as made: send null.');
export const design = designCode.nullable().default(null);

const uk = z.number().int().min(2).max(14);
export const line = z.strictObject({ slug, uk, qty: z.number().int().min(1).max(MOST_PER_LINE), design });

export const setLineBody = line;
// A DELETE has no body: the line is named in the query string (numbers arrive as text there).
export const removeLineQuery = z.strictObject({ slug, uk: z.coerce.number().int().min(2).max(14), design });
export const mergeBody = z.strictObject({ items: z.array(line).max(MOST_LINES) });

export const wishParams = z.strictObject({ slug });
