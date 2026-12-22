// What a product is, and what the product routes accept. The seed script and (Phase 6) the admin
// forms use productInput; the shop's routes use productsQuery and slugParams.
import { z } from 'zod';

// Text to search for. Control characters are refused: MongoDB cannot take a NUL in a pattern.
export const search = (max) => z.string().trim().max(max).regex(/^[^\u0000-\u001F\u007F]*$/, 'Search with ordinary characters.');

// The parts of each 3D model, in the same order as frontend/src/data/{shoe,chelsea,loafer}.json.
// A test checks that they still match.
export const PARTS = {
  sneaker: ['upper', 'accents', 'laces', 'tabs', 'lining', 'midsole', 'outsole', 'heel', 'eyelets'],
  chelsea: ['leather', 'gore', 'tabs', 'collar', 'sole', 'tread'],
  loafer: ['vamp', 'quarters', 'strap', 'lining', 'insole', 'sole', 'heel'],
};
export const TYPES = Object.keys(PARTS);
export const SURFACES = ['on-rice', 'on-saffron', 'on-clay', 'on-indigo', 'on-night'];
export const POSES = ['quarter', 'heel', 'top', 'sole', 'leap'];
export const SORTS = ['featured', 'price-asc', 'price-desc', 'name'];

export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, digits and dashes.').max(40);
const hex = z.string().regex(/^#[0-9a-f]{6}$/, 'Use a colour like #1a2b3c.');
const text = (max) => z.string().trim().min(1).max(max);

export const productInput = z
  .strictObject({
    slug,
    name: text(40),
    hindi: text(40),
    type: z.enum(TYPES),
    line: text(120),
    description: text(600),
    price: z.number().int().min(1).max(100_000), // whole rupees
    use: text(30),
    surface: z.enum(SURFACES),
    pose: z.enum(POSES),
    regionColours: z.record(z.string(), hex),
    sizes: z
      .array(z.strictObject({ uk: z.number().int().min(2).max(14), stock: z.number().int().min(0).max(10_000) }))
      .min(1)
      .max(15),
  })
  .superRefine((product, ctx) => {
    const want = PARTS[product.type];
    const have = Object.keys(product.regionColours);
    if (have.length !== want.length || !want.every((part) => have.includes(part))) {
      ctx.addIssue({ code: 'custom', path: ['regionColours'], message: `A ${product.type} needs exactly these parts: ${want.join(', ')}.` });
    }
    const uks = product.sizes.map(({ uk }) => uk);
    if (new Set(uks).size !== uks.length) ctx.addIssue({ code: 'custom', path: ['sizes'], message: 'Each size only once.' });
  });

// Query strings are text: numbers are converted, and everything has a range.
const whole = (min, max) => z.coerce.number().int().min(min).max(max);

export const productsQuery = z
  .strictObject({
    type: z.enum(TYPES).optional(),
    q: search(40).min(1).optional(), // search in name, Hindi name, line, description, use
    minPrice: whole(0, 100_000).optional(),
    maxPrice: whole(0, 100_000).optional(),
    size: whole(2, 14).optional(), // only shoes with this UK size in stock
    sort: z.enum(SORTS).default('featured'),
    page: whole(1, 100).default(1),
    perPage: whole(1, 48).default(24),
  })
  .refine(({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice, {
    path: ['minPrice'],
    message: 'minPrice must not be above maxPrice.',
  });

export const slugParams = z.strictObject({ slug });

// What an admin may change on a shoe (step 6.3). Strict: slug, type, colours, pictures and "order"
// stay as the catalogue made them; a key that is not listed here is refused.
// Sizes: only the ones the admin changed, each with its new stock and `was`, the stock the form showed.
const stock = z.number().int().min(0).max(10_000);

export const adminProductPatch = z
  .strictObject({
    line: text(120).optional(),
    description: text(600).optional(),
    price: z.number().int().min(1).max(100_000).optional(),
    active: z.boolean().optional(),
    sizes: z
      .array(z.strictObject({ uk: z.number().int().min(2).max(14), stock, was: stock }))
      .min(1)
      .max(15)
      .refine((sizes) => new Set(sizes.map(({ uk }) => uk)).size === sizes.length, 'Each size only once.')
      .optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Change at least one thing.');

export const adminProductsQuery = z.strictObject({
  type: z.enum(TYPES).optional(),
  q: search(60).optional(),
});

export const pictureParams = z.strictObject({ slug, name: z.string().regex(/^kd-[\w-]{21}$/) });
