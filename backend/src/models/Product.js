// A shoe in the shop. Prices are whole rupees and only ever come from here: carts and orders look
// them up again and never trust a price sent by the browser.
import mongoose from 'mongoose';
import { POSES, SURFACES, TYPES } from '../schemas/product.js';

const sizeSchema = new mongoose.Schema({ uk: { type: Number, required: true }, stock: { type: Number, required: true, min: 0 } }, { _id: false });

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    hindi: { type: String, required: true },
    type: { type: String, required: true, enum: TYPES },
    line: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    use: { type: String, required: true },
    surface: { type: String, required: true, enum: SURFACES },
    pose: { type: String, required: true, enum: POSES },
    regionColours: { type: Map, of: String, required: true },
    sizes: { type: [sizeSchema], required: true },
    images: { type: [String], default: [] }, // extra photos, uploaded by admins in Phase 6
    order: { type: Number, required: true }, // place in the shop ("featured")
    active: { type: Boolean, default: true }, // hidden products are not in the shop
  },
  { timestamps: true, strict: 'throw' },
);
productSchema.index({ active: 1, order: 1 });
productSchema.index({ active: 1, type: 1, price: 1 });

export const Product = mongoose.models.Product ?? mongoose.model('Product', productSchema);

// What the shop may see: no database internals, no "active" flag, no timestamps.
export const publicProduct = (p) => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  hindi: p.hindi,
  type: p.type,
  line: p.line,
  description: p.description,
  price: p.price,
  use: p.use,
  surface: p.surface,
  pose: p.pose,
  regionColours: Object.fromEntries(p.regionColours),
  sizes: p.sizes.map(({ uk, stock }) => ({ uk, stock })),
  images: p.images,
});
