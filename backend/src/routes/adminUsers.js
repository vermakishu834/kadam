// /api/admin/users: the accounts, for admins. Mounted inside routes/admin.js, behind authenticate
// and a role check that answers 403. No route here (or anywhere) changes a role: admins are made
// only by `npm run create-admin`.
//   GET   /api/admin/users?q=&status=&page=    newest first, 20 per page; q = part of a name or email
//   PATCH /api/admin/users/:id/status          { status: 'active' | 'suspended' }, customers only
import { Router } from 'express';
import { isObjectIdOrHexString } from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { maskEmail } from '../lib/maskEmail.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { byUser } from '../middleware/rateLimits.js';
import { adminUserParams, adminUserPatch, adminUsersQuery } from '../schemas/auth.js';
import { literal } from './adminProducts.js';
import { inTransaction, record } from '../services/audit.js';

const PER_PAGE = 20;

// Picked field by field: never the email, password hash, addresses or wishlist. The database id is
// shown only here, so an admin can name the account to suspend.
const adminUser = (u, orders) => ({ id: u.id, name: u.name, customer: maskEmail(u.email), role: u.role, status: u.status, joinedAt: u.createdAt, orders });

// How many orders each of these accounts has, in one query.
async function orderCounts(users) {
  const counts = await Order.aggregate([{ $match: { userId: { $in: users.map((u) => u._id) } } }, { $group: { _id: '$userId', n: { $sum: 1 } } }]);
  const byId = new Map(counts.map(({ _id, n }) => [String(_id), n]));
  return users.map((u) => adminUser(u, byId.get(u.id) ?? 0));
}

export function adminUserRoutes({ sessions }) {
  const router = Router();
  const changes = byUser({ minutes: 15, max: 120 });

  router.get('/', validate({ query: adminUsersQuery }), async (req, res) => {
    const { q, status, page } = req.valid.query;
    const filter = {};
    if (status) filter.status = status;
    if (q) filter.$or = [{ name: literal(q) }, { email: literal(q) }];
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE),
      User.countDocuments(filter),
    ]);
    res.json({ users: await orderCounts(users), page, pages: Math.max(1, Math.ceil(total / PER_PAGE)), total, demo: true });
  });

  router.patch('/:id/status', changes, validate({ params: adminUserParams, body: adminUserPatch }), async (req, res) => {
    const { id } = req.valid.params;
    const { status } = req.valid.body;
    if (!isObjectIdOrHexString(id)) throw notFound('That user');
    const target = await inTransaction(async (session) => {
      const found = await User.findById(id).session(session);
      if (!found) throw notFound('That user');
      if (found.role !== 'customer') throw new HttpError(409, 'Admins cannot be suspended here.');
      const was = found.status;
      // A login that slipped in while the account was being suspended must not come back with it.
      if (was === 'suspended' && status === 'active') await sessions.endAllFor(found._id, 'suspended');
      if (was === status) return found; // nothing changes, so no audit row
      found.status = status;
      await found.save();
      const changes = { before: { status: was }, after: { status } };
      await record({ admin: req.user, action: 'user.status', targetType: 'user', target: `${found.name} (${maskEmail(found.email)})`, targetId: found._id, changes }, { session });
      return found;
    });
    // After the save, so no new login can start in between. Repeating it is harmless.
    if (status === 'suspended') await sessions.endAllFor(target._id, 'suspended');
    const [user] = await orderCounts([target]);
    res.json({ user });
  });

  return router;
}
