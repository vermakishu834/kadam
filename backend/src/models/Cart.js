// One cart per user. A line is a product, a UK size, a quantity and, for a shoe from the customizer,
// its design code. There is no price here on purpose: prices are looked up every time the cart is read.
import mongoose from 'mongoose';

const lineSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    uk: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    design: { type: String, default: null },
  },
  { _id: false },
);

const cartSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [lineSchema], default: [] },
  },
  // Two tabs saving at once: the second save fails instead of silently undoing the first.
  { timestamps: true, strict: 'throw', optimisticConcurrency: true },
);

export const Cart = mongoose.models.Cart ?? mongoose.model('Cart', cartSchema);
