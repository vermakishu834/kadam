// /api/admin/audit: what admins changed, newest first. Mounted inside routes/admin.js, behind
// authenticate and a role check that answers 403. Read only.
//   GET /api/admin/audit?action=&page=    30 per page
import { Router } from 'express';
import { maskEmail } from '../lib/maskEmail.js';
import { AuditLog } from '../models/AuditLog.js';
import { validate } from '../middleware/validate.js';
import { adminAuditQuery } from '../schemas/audit.js';

const PER_PAGE = 30;

export function adminAuditRoutes() {
  const router = Router();

  router.get('/', validate({ query: adminAuditQuery }), async (req, res) => {
    const { action, page } = req.valid.query;
    const filter = action ? { action } : {};
    const [rows, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).populate('adminId', 'email').lean(),
      AuditLog.countDocuments(filter),
    ]);
    res.json({
      // Picked field by field: no database ids.
      entries: rows.map((row) => ({ at: row.createdAt, admin: maskEmail(row.adminId?.email), action: row.action, targetType: row.targetType, target: row.target, changes: row.changes })),
      page,
      pages: Math.max(1, Math.ceil(total / PER_PAGE)),
      total,
      demo: true,
    });
  });

  return router;
}
