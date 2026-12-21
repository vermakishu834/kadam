// CSRF: another site must not be able to make your browser change something here (log you out, place
// an order). Every request that changes something must carry, in the X-CSRF-Token header, the same
// random value that is in our cookie. Other sites cannot read our cookie or our answers, so they cannot
// know it. SameSite=strict cookies are a second lock. Get the token from GET /api/auth/csrf.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpError } from '../lib/errors.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

// Compares in constant time, so the answer time does not reveal how many characters were right.
const same = (a, b) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
};

export const checkCsrf = (cookies) =>
  function csrf(req, _res, next) {
    if (SAFE.has(req.method)) return next();
    const cookie = req.cookies?.[cookies.csrf.name];
    const header = req.get('X-CSRF-Token');
    if (!cookie || !header || !same(cookie, header)) return next(new HttpError(403, 'This page is out of date. Reload it and try again.'));
    next();
  };

// Keeps the visitor's token if there is one, so several tabs share it.
export function issueCsrf(req, res, cookies) {
  const current = req.cookies?.[cookies.csrf.name];
  const token = current && /^[\w-]{43}$/.test(current) ? current : randomBytes(32).toString('base64url');
  res.cookie(cookies.csrf.name, token, cookies.csrf.options);
  return token;
}
