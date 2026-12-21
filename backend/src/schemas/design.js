// Saved designs from the customizer. A design is a shoe and its colour code (schemas/cart.js),
// plus a name the visitor may give it. Nothing else: no price, no user id.
import { z } from 'zod';
import { slug } from './product.js';
import { designCode } from './cart.js';
import { objectId } from './order.js';

export const MOST_DESIGNS = 50;
const title = z.string().trim().max(40);

export const saveDesignBody = z.strictObject({ slug, code: designCode, title: title.default('') });
export const renameDesignBody = z.strictObject({ title });
export const designParams = z.strictObject({ id: objectId });
// nanoid's default: 21 characters from A-Z a-z 0-9 _ -  (64^21, about 10^37 links).
export const shareParams = z.strictObject({ shareId: z.string().regex(/^[\w-]{21}$/, 'Not a share link.') });
