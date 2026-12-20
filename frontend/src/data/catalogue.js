// The shop's products, read from products.json. The same file will fill the database in Phase 4.
// Demo data: the prices and the stock are invented.
import products from './products.json';

export const PRODUCTS = products;
export const USES = [...new Set(products.map(({ use }) => use))];

export const findProduct = (slug) => products.find((product) => product.slug === slug);
export const rupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;

// Pictures are made by `cd scripts && npm run products`. Every shoe has two: the side, and `pose`.
// All side pictures are cut to the same outline (900 x 518) and stand on the bottom edge; the
// poses sit in the middle of 900 x 675.
export const picture = (slug, pose = 'side') => `/products/${slug}-${pose}.webp`;
export const pictureSet = (slug, pose = 'side') => `/products/${slug}-${pose}-450.webp 450w, ${picture(slug, pose)} 900w`;
