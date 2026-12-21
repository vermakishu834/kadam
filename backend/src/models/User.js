// A visitor's account. Only publicUser() leaves the server: never the hash, status or internals.
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // select: false: a query must ask for it by name (.select('+passwordHash')), so it cannot leak by accident.
    passwordHash: { type: String, required: true, select: false },
    // Set only by the server: signup always makes a customer, admins come from a script (Phase 6).
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    passwordChangedAt: { type: Date },
    wishlist: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }], default: [] },
    // Delivery addresses (demo: nothing is sent). Checked by schemas/order.js before they get here.
    addresses: {
      type: [{ name: String, phone: String, line1: String, line2: String, city: String, state: String, pin: String }],
      default: [],
    },
  },
  { timestamps: true, strict: 'throw' },
);

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);

// No database id: the browser never needs it, because the server always takes the user from the login.
export const publicUser = (user) => ({ name: user.name, email: user.email, role: user.role, createdAt: user.createdAt });

export const publicAddress = ({ id, name, phone, line1, line2, city, state, pin }) => ({ id, name, phone, line1, line2, city, state, pin });
