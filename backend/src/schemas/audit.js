// The admin audit log is read only: a filter and a page, nothing else.
import { z } from 'zod';
import { ACTIONS } from '../models/AuditLog.js';

export const adminAuditQuery = z.strictObject({
  action: z.enum(ACTIONS).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
