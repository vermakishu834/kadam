// Addresses and checkout. Demo data: nothing is ever delivered, but the rules are real ones.
import { z } from 'zod';
import { STATUSES } from '../models/Order.js';

const text = (max) => z.string().trim().min(1).max(max);

export const address = z.strictObject({
  name: text(60),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.'),
  line1: text(120),
  line2: z.string().trim().max(120).default(''),
  city: text(60),
  state: text(40),
  pin: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code.'),
});
export const MOST_ADDRESSES = 5;

export const objectId = z.string().regex(/^[0-9a-f]{24}$/, 'Not a valid id.');
export const addressParams = z.strictObject({ id: objectId });
export const addressPatch = address.partial().refine((patch) => Object.keys(patch).length > 0, 'Change at least one field.');

// Either a saved address or a new one, never both. Nothing about money: the server works it out.
export const checkoutBody = z
  .strictObject({ addressId: objectId.optional(), address: address.optional() })
  .refine((body) => Boolean(body.addressId) !== Boolean(body.address), 'Send either addressId or address.');

// The browser makes one key per checkout attempt (a UUID). The same key twice is the same order.
export const idempotencyKey = z.string().regex(/^[\w-]{16,64}$/, 'Send an Idempotency-Key header (16 to 64 letters, digits, - or _).');

// KD + 10 letters and digits that cannot be confused (no 0/O, 1/I/L).
export const orderNo = z.string().regex(/^KD[2-9A-HJKMNP-Z]{10}$/, 'Not an order number.');
export const orderParams = z.strictObject({ orderNo });
export const ordersQuery = z.strictObject({ page: z.coerce.number().int().min(1).max(100).default(1) });

// Admin list: q is part of an order number, so only its capital letters and digits are accepted.
export const adminOrdersQuery = z.strictObject({
  status: z.enum(STATUSES).optional(),
  q: z.string().regex(/^[A-Z0-9]{1,12}$/, 'Search by order number: capital letters and digits, at most 12.').optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
// The status and nothing else: no money, items or owner can be changed.
export const adminOrderPatch = z.strictObject({ status: z.enum(STATUSES) });
