// A design saved by a visitor. Its shareId makes a public link that shows only the design.
import mongoose from 'mongoose';
import { nanoid } from 'nanoid';

const designSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    code: { type: String, required: true },
    title: { type: String, default: '' },
    // 21 random characters from crypto.getRandomValues: impossible to guess or count through.
    shareId: { type: String, required: true, unique: true, default: () => nanoid() },
  },
  { timestamps: true, strict: 'throw' },
);
// The same design saved twice by the same visitor is one design.
designSchema.index({ userId: 1, product: 1, code: 1 }, { unique: true });
designSchema.index({ userId: 1, createdAt: -1 });

export const Design = mongoose.models.Design ?? mongoose.model('Design', designSchema);
