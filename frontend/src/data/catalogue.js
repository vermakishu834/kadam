// The shop's products, read from products.json. The same file will fill the database in Phase 4.
// Demo data: the prices and the stock are invented.
import products from './products.json';
import sides from './pictures.json';

export const PRODUCTS = products;
// The three kinds of shoe, in shop order. `id` is the 3D model (src/three/shoe/models.js).
export const TYPES = [
  { id: 'sneaker', label: 'Sneakers', word: 'sneakers' },
  { id: 'chelsea', label: 'Boots', word: 'boots' },
  { id: 'loafer', label: 'Loafers', word: 'loafers' },
];

export const findProduct = (slug) => products.find((product) => product.slug === slug);
export const rupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;

// Pictures are made by `cd scripts && npm run products`. Every shoe has two: the side, and `pose`.
// Side pictures are 900 wide, stand on the bottom edge and share one scale: a boot is taller than a
// sneaker, so its picture is too. Their heights per type are in pictures.json (written by the
// script). The poses sit in the middle of 900 x 675.
export const sideHeight = (type) => sides[type];
export const picture = (slug, pose = 'side') => `/products/${slug}-${pose}.webp`;
export const pictureSet = (slug, pose = 'side') => `/products/${slug}-${pose}-450.webp 450w, ${picture(slug, pose)} 900w`;
