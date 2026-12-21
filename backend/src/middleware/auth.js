// Who is calling. The user id comes only from the signed access token, never from the body or URL,
// and every request checks the database: a logged-out, suspended or changed-password login stops
// working at once, not 15 minutes later.
import { isValidObjectId } from 'mongoose';
import { HttpError } from '../lib/errors.js';
import { nothingHere } from './errors.js';
import { User } from '../models/User.js';

const LOG_IN = () => new HttpError(401, 'Log in to continue.');

export const authenticate = ({ sessions, cookies }) =>
  async function requireLogin(req, _res, next) {
    const claims = sessions.readAccess(req.cookies?.[cookies.access.name] ?? '');
    if (!claims || !isValidObjectId(claims.sub)) return next(LOG_IN());
    const [user, live] = await Promise.all([User.findById(claims.sub), sessions.familyLive(claims.fam)]);
    if (!user || user.status !== 'active' || !live) return next(LOG_IN());
    req.user = user;
    req.family = claims.fam;
    next();
  };

// After authenticate. The role is read from the database (req.user), not from the token. To anyone
// else an admin address answers like one that does not exist.
export function requireAdmin(req, _res, next) {
  next(req.user?.role === 'admin' ? undefined : nothingHere());
}
