// How often one visitor may call the API. Counters live in the server's memory: fine for one
// small server, and they reset when it restarts. Stricter limits per route (login, checkout,
// search) are made with limit() and, from 4.2 on, also count by account email.
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

const TOO_MANY = { error: 'Too many requests. Wait a few minutes and try again.' };

export const limit = ({ minutes, max, key }) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit: max,
    standardHeaders: 'draft-8', // tells well-behaved clients how long to wait
    legacyHeaders: false,
    message: TOO_MANY,
    // IPv6 addresses are grouped by network (/56), or one person could use millions of addresses.
    keyGenerator: key ?? ((req) => ipKeyGenerator(req.ip)),
  });

// Everything together, per address: generous for people, a wall for scripts.
export const everyRequest = limit({ minutes: 15, max: 600 });
