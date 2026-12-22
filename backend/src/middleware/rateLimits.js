// How often one visitor may call the API. Counters live in the server's memory: fine for one
// small server, and they reset when it restarts. Stricter limits per route (login, checkout,
// search) are made with limit() and, from 4.2 on, also count by account email.
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { securityEvent } from '../lib/securityLog.js';

const TOO_MANY = { error: 'Too many requests. Wait a few minutes and try again.' };

export const limit = ({ minutes, max, key, ...more }) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit: max,
    standardHeaders: 'draft-8', // tells well-behaved clients how long to wait
    legacyHeaders: false,
    message: TOO_MANY,
    // shortcut: one log line for every refused request, sample them if a flood ever fills the log.
    handler: (req, res, _next, options) => {
      securityEvent(req, 'rate-limited');
      res.status(options.statusCode).send(options.message);
    },
    // IPv6 addresses are grouped by network (/56), or one person could use millions of addresses.
    keyGenerator: key ?? ((req) => ipKeyGenerator(req.ip)),
    ...more,
  });

// Everything together, per address: generous for people, a wall for scripts.
// A function, so every app (and every test) gets its own counters.
export const everyRequest = () => limit({ minutes: 15, max: 600 });

// Per account, counting failed attempts only (answers of 400 and above). The email is read before
// validation, so it is cut to a sane length here.
export const byEmail = ({ minutes, max }) =>
  limit({
    minutes,
    max,
    skipSuccessfulRequests: true,
    key: (req) => `email:${typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '-'}`,
  });

// Per logged-in account (after authenticate).
export const byUser = ({ minutes, max }) => limit({ minutes, max, key: (req) => `user:${req.user.id}` });
