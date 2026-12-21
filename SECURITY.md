# Security

KADAM is a portfolio demo: no real orders, no payments. It is still built as if it were real.
This file lists what protects the API and the test that proves each point. Phase 4 adds to it step by step.

## Step 4.1: server hardening (`backend/src/app.js`)

| Protection | Where | Test (`backend/test/`) |
|---|---|---|
| Settings checked at start; errors name the setting, never its value; production needs a database address and https | `config/env.js` | wrong settings stop the server |
| Security headers (CSP `default-src 'none'`, no framing, nosniff, HSTS, no referrer), `X-Powered-By` removed | `middleware/security.js` | security headers are set |
| `Cache-Control: no-store` on every answer | `middleware/security.js` | security headers are set |
| CORS only for `FRONTEND_ORIGIN`, fixed methods and headers | `middleware/security.js` | only our own site may call the API |
| Rate limit per IP (600 per 15 min; stricter per route later), IPv6 grouped by network | `middleware/rateLimits.js` | the rate limit answers 429 |
| JSON bodies only, 20 KB max | `app.js` | broken or oversized JSON |
| Keys with `$` or `.` (MongoDB operators) refused with 400 | `middleware/security.js` | MongoDB operators are refused |
| Query strings never become objects (`query parser: simple`) | `app.js` | nested query objects are not parsed |
| Strict zod schema for every part of every request (`validate`) | `middleware/validate.js` | health accepts no query |
| Mongoose `strictQuery` and `sanitizeFilter`: smuggled operators are never run | `config/db.js` | an operator smuggled into a filter |
| Errors: short message and request id, no stack trace or internals; the log never holds request bodies | `middleware/errors.js` | a crash inside a route |
| Timeouts for slow clients, clean stop on SIGTERM | `server.js` | (manual) |
| Database always `kadam`; transactions available for stock | `config/db.js`, `config/localDb.js` | a transaction takes the last pair only once |

Run the tests: `cd backend && npm test`.
