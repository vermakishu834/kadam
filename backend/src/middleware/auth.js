// Who is calling. The user id comes only from the signed access token, never from the body or URL,
// and every request checks the database: a logged-out, suspended or changed-password login stops
// working at once, not 15 minutes later.
import { isValidObjectId } from 'mongoose';
import { HttpError } from '../lib/errors.js';
import { securityEvent } from '../lib/securityLog.js';
import { nothingHere } from './errors.js';
import { User } from '../models/User.js';

export const LOG_IN = () => new HttpError(401, 'Log in to continue.');

// { user, family } for a valid, live login of an active account, otherwise null.
export async function currentLogin(req, { sessions, cookies }) {
  const claims = sessions.readAccess(req.cookies?.[cookies.access.name] ?? '');
  if (!claims || !isValidObjectId(claims.sub)) return null;
  const [user, live] = await Promise.all([User.findById(claims.sub), sessions.familyLive(claims.fam)]);
  return user && user.status === 'active' && live ? { user, family: claims.fam } : null;
}

export const authenticate = ({ sessions, cookies }) =>
  async function requireLogin(req, _res, next) {
    const login = await currentLogin(req, { sessions, cookies });
    if (!login) return next(LOG_IN());
    req.user = login.user;
    req.family = login.family;
    next();
  };

// After authenticate. The role is read from the database (req.user), not from the token. To anyone
// else an admin address answers like one that does not exist.
export function requireAdmin(req, _res, next) {
  if (req.user?.role === 'admin') return next();
  securityEvent(req, 'admin-refused', { status: 404 });
  next(nothingHere());
}
