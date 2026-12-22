// Login tokens. The access token is a signed JWT (15 min) that says who you are and which login
// family it belongs to. The refresh token is 32 random bytes, stored only as a SHA-256 hash, and works
// exactly once: each use retires it and hands out a new one. A retired token used again means someone
// kept a copy, so the whole family ends and every device of that login must log in again.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ACCESS_MINUTES, FAMILY_DAYS, REFRESH_DAYS, REFRESH_GRACE_SECONDS } from '../config/auth.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';

const JWT = { algorithm: 'HS256', issuer: 'kadam', audience: 'kadam-api' };
const digest = (token) => createHash('sha256').update(token).digest('hex');
const later = () => mongoose.trusted({ $gt: new Date() });

export function createSessions({ secret }) {
  const signAccess = (user, family) => jwt.sign({ fam: family }, secret, { ...JWT, subject: user.id, expiresIn: ACCESS_MINUTES * 60 });

  // Starts a login (a new family), or continues one after a refresh.
  async function start(user, family = randomUUID(), since = new Date()) {
    const refresh = randomBytes(32).toString('base64url');
    // The last token of a family expires with the family, which also stops its access tokens.
    const expiresAt = new Date(Math.min(Date.now() + REFRESH_DAYS * 86_400_000, since.getTime() + FAMILY_DAYS * 86_400_000));
    await Session.create({ userId: user._id, family, familyStart: since, tokenHash: digest(refresh), expiresAt });
    return { access: signAccess(user, family), refresh };
  }

  // Two steps, in this order: first mark every row as ended, then revoke the live ones. A refresh that
  // saves its new row too late to be revoked here then finds the mark (see rotate).
  async function end(which, reason) {
    await Session.updateMany(which, { ended: true });
    await Session.updateMany({ ...which, revokedAt: null }, { revokedAt: new Date(), reason });
  }
  const endFamily = (family, reason) => end({ family }, reason);
  const endAllFor = (userId, reason) => end({ userId }, reason);

  // Uses a refresh token up. Answers { status: 'ok', user, tokens } | { status: 'stale' } | { status: 'invalid' }.
  async function rotate(refresh) {
    const tokenHash = digest(refresh);
    // One atomic step: of two requests with the same token, only one can retire it.
    const used = await Session.findOneAndUpdate({ tokenHash, revokedAt: null, expiresAt: later() }, { revokedAt: new Date(), reason: 'rotated' });
    if (used) {
      const user = await User.findById(used.userId);
      if (user?.status !== 'active') {
        await endFamily(used.family, 'suspended');
        return { status: 'invalid' };
      }
      // Rows from before familyStart count from when this token was made.
      const since = used.familyStart ?? used.createdAt;
      if (Date.now() >= since.getTime() + FAMILY_DAYS * 86_400_000) {
        await endFamily(used.family, 'expired');
        return { status: 'invalid' };
      }
      const tokens = await start(user, used.family, since);
      // A logout, password change or reuse may have ended the family while the new row was being made.
      if (!(await Session.exists({ _id: used._id, ended: mongoose.trusted({ $ne: true }) }))) {
        await endFamily(used.family, 'logout');
        return { status: 'invalid' };
      }
      return { status: 'ok', user, tokens };
    }
    const old = await Session.findOne({ tokenHash });
    if (old?.reason !== 'rotated') return { status: 'invalid' };
    // Retired a moment ago: another tab of the same browser was faster. Not theft.
    if (Date.now() - old.revokedAt.getTime() < REFRESH_GRACE_SECONDS * 1000) return { status: 'stale' };
    await endFamily(old.family, 'reuse');
    return { status: 'invalid', reuse: true };
  }

  // The family of a refresh token, to end it at logout (even when the access token has expired).
  const familyOf = async (refresh) => (await Session.findOne({ tokenHash: digest(refresh) }))?.family;

  // The claims of a valid access token, or null. Only HS256 with our issuer and audience is accepted,
  // so a token with "alg": "none" or from another app is refused.
  function readAccess(token) {
    try {
      return jwt.verify(token, secret, { algorithms: [JWT.algorithm], issuer: JWT.issuer, audience: JWT.audience });
    } catch {
      return null;
    }
  }

  // A logout or password change ends a family at once, even though its access tokens have not expired.
  const familyLive = (family) => Session.exists({ family, revokedAt: null, expiresAt: later() });

  return { start, rotate, endFamily, endAllFor, familyOf, readAccess, familyLive };
}
