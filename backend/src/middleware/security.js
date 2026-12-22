// Headers and checks every request passes before it reaches a route.
import helmet from 'helmet';
import cors from 'cors';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import mongoSanitize from 'express-mongo-sanitize';
import { HttpError } from '../lib/errors.js';

// The API only answers with JSON, so its pages may load nothing and be framed by nobody.
// (The site's own policy, for scripts, fonts and the 3D model, is set by Vercel in Phase 8.)
export const headers = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
  referrerPolicy: { policy: 'no-referrer' },
});

// Answers can hold personal data: no browser or proxy may keep a copy.
export function noStore(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

// One id per request, in the answer and in the server log, so a visitor's error can be found.
export function requestId(req, res, next) {
  req.id = randomUUID();
  res.set('X-Request-Id', req.id);
  next();
}

// The browser calls the API through the site's own address (a Vercel rewrite, the Vite proxy locally),
// so CORS is a second lock: only our site, and only these methods and headers.
export const crossOrigin = (origin) =>
  cors({
    origin: [origin], // a list: the header is sent only when the caller matches
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Idempotency-Key'],
    maxAge: 600,
  });

// The Render address is public, but only Vercel knows ORIGIN_SECRET (vercel.json adds it, replacing
// anything the visitor sent). So a request that carries it came through Vercel, and its X-Real-IP
// is the visitor's address as Vercel saw it: the rate limits count that, whatever TRUST_PROXY says.
// /health stays open for Render's own health check. Without a secret (development) nothing changes.
const sha256 = (text) => createHash('sha256').update(text).digest();

export function onlyThroughVercel(secret) {
  const expected = secret && sha256(secret);
  return (req, _res, next) => {
    if (!expected || req.path === '/health') return next();
    if (!timingSafeEqual(sha256(req.get('x-origin-secret') ?? ''), expected)) {
      return next(new HttpError(403, 'Please use the website.'));
    }
    const visitor = req.get('x-real-ip');
    if (isIP(visitor ?? '')) Object.defineProperty(req, 'ip', { value: visitor });
    next();
  };
}

// Keys that start with $ or contain a dot are MongoDB operators or paths ({ "email": { "$ne": "" } }).
// No route ever needs one, so the whole request is refused. (The package's own middleware rewrites
// req.query, which Express 5 does not allow, so we only use its check.)
// That check calls itself for every level, so very deep JSON would overflow the stack: refused first,
// with a loop.
const MOST_DEEP = 20; // our deepest body has 4 levels

function tooDeep(value) {
  const stack = [[value, 1]];
  while (stack.length) {
    const [now, depth] = stack.pop();
    if (now === null || typeof now !== 'object') continue;
    if (depth > MOST_DEEP) return true;
    for (const child of Object.values(now)) stack.push([child, depth + 1]);
  }
  return false;
}

export function rejectOperators(req, _res, next) {
  if (tooDeep(req.body)) return next(new HttpError(400, 'The request is nested too deeply.'));
  if (mongoSanitize.has(req.body) || mongoSanitize.has(req.query) || mongoSanitize.has(req.params)) {
    return next(new HttpError(400, 'The request contains characters that are not allowed in field names.'));
  }
  next();
}

// After cookie-parser, which turns a "j:..." value into an object: only text cookies are kept, so
// any other counts as missing everywhere (no login, failed CSRF check) instead of crashing.
export function dropOddCookies(req, _res, next) {
  for (const [name, value] of Object.entries(req.cookies)) {
    if (typeof value !== 'string') delete req.cookies[name];
  }
  next();
}
