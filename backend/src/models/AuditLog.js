// What admins changed, one row per change (step 6.5). The app only ever adds rows: no route changes
// or removes one, and the hooks below stop our own code from doing it by mistake.
import mongoose from 'mongoose';

export const ACTIONS = ['product.update', 'picture.add', 'picture.remove', 'order.status', 'user.status'];

const auditSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ACTIONS, required: true },
    targetType: { type: String, enum: ['product', 'order', 'user'], required: true },
    target: { type: String, required: true }, // slug, order number, or a user's name and masked email, never a full email
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true }, // never sent to the browser
    // { before, after } of the changed fields only. Never passwords, tokens, hashes or full emails.
    changes: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  // minimize: false keeps an empty "before" or "after" (a picture added or removed).
  { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw', minimize: false },
);
auditSchema.index({ createdAt: -1 });

const refuse = () => {
  throw new Error('The audit log is append-only.');
};
auditSchema.pre(['updateOne', 'updateMany', 'replaceOne', 'deleteOne', 'deleteMany', 'findOneAndUpdate', 'findOneAndReplace', 'findOneAndDelete'], { query: true, document: true }, refuse);
auditSchema.pre('bulkWrite', refuse);
auditSchema.pre('save', function saveOnce() {
  if (!this.isNew) refuse();
});

export const AuditLog = mongoose.models.AuditLog ?? mongoose.model('AuditLog', auditSchema);
