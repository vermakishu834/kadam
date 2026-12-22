// Writing the admin audit log. A change and its row are saved in one transaction: both or neither.
import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog.js';

// Runs `work(session)` in a transaction and answers what it returns. A write conflict runs it again,
// so `work` must read what it needs inside.
export async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

// `admin` is the logged-in admin (req.user).
export const record = ({ admin, action, targetType, target, targetId, changes }, { session }) =>
  AuditLog.create([{ adminId: admin._id, action, targetType, target, targetId, changes }], { session });
