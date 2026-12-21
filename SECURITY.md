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

## Step 4.2: accounts and logins (`routes/auth.js`, `services/sessions.js`)

| Protection | Where | Test (`backend/test/auth.test.js`) |
|---|---|---|
| Passwords hashed with bcrypt cost 12; 8 characters minimum, 72 bytes maximum (bcrypt ignores the rest), common ones refused | `services/passwords.js`, `schemas/auth.js` | password rules |
| Signup cannot set role, status or any other field (strict schema); every account starts as an active customer | `schemas/auth.js`, `models/User.js` | nobody can sign up as an admin |
| Answers never contain the password hash or tokens (`publicUser`, hash is `select: false`) | `models/User.js` | signup returns no secrets |
| Unique email, also under two signups at the same moment | `models/User.js`, `middleware/errors.js` | the same email cannot sign up twice |
| Same answer and about the same time for an unknown email and a wrong password | `services/passwords.js` | a wrong email and a wrong password |
| Login cookies: httpOnly, SameSite=Strict, Secure and `__Host-`/`__Secure-` names in production; refresh cookie only sent to `/api/auth` | `config/auth.js` | signup sets safe cookies |
| Access token: JWT, 15 minutes, HS256 only, our issuer and audience | `services/sessions.js` | forged access tokens are refused |
| Refresh token: random, 7 days, stored as a SHA-256 hash, works once; reuse after 10 seconds ends the whole login family | `services/sessions.js` | refresh hands out a new token |
| Every request checks the user and the login in the database: logout, password change and suspension work at once | `middleware/auth.js` | logout ends the login at once; a suspended account stops working |
| Changing the password needs the current one and ends every other login | `routes/auth.js` | changing the password logs out every other device |
| CSRF: every change needs the `X-CSRF-Token` header equal to our httpOnly cookie (constant-time compare) | `middleware/csrf.js` | changes need the CSRF token |
| Rate limits: signup 10 per hour per IP, login 30 per 15 min per IP and 8 failures per 15 min per email, refresh 60, password change 6 per account | `routes/auth.js`, `middleware/rateLimits.js` | guessing one account is limited |
| User id only from the token; admin role read from the database; admin routes answer 404 to others | `middleware/auth.js` | admin routes look missing to customers |

## Step 4.3: products (`routes/products.js`)

| Protection | Where | Test (`backend/test/products.test.js`) |
|---|---|---|
| Read only and public; only active products are shown, without database internals | `routes/products.js`, `models/Product.js` | all sixteen shoes; hidden and unknown shoes |
| Every query value has a type and a range; unknown or repeated parameters are refused | `schemas/product.js` | unknown or malformed query values |
| Search text is escaped and at most 40 characters: no regex injection, no slow patterns (ReDoS) | `routes/products.js` | search text is literal |
| Search has its own rate limit (30 per minute) | `routes/products.js` | searching too fast is limited |
| The catalogue is checked like an admin form before it is written (parts per type, whole rupees, no extra fields) | `schemas/product.js`, `services/catalogue.js` | a broken catalogue entry is refused |
| Prices live only in the database; carts and orders will look them up again | `models/Product.js` | (step 4.4 and 4.5) |

## Step 4.4: cart and wishlist (`routes/cart.js`, `routes/wishlist.js`, `services/cart.js`)

| Protection | Where | Test (`backend/test/cart.test.js`) |
|---|---|---|
| Login and CSRF token required; the cart and wishlist are always the caller's, with no user id in any address or body | `routes/cart.js`, `routes/wishlist.js` | the cart needs a login; each visitor only ever sees their own cart |
| No price, total or stock is accepted; prices are looked up every time the cart is read, totals worked out on the server | `models/Cart.js`, `services/cart.js` | prices and totals come from the database |
| Every line checked against the product: on sale, size exists, stock, 1 to 10 pairs, design code fits the shoe | `services/cart.js`, `schemas/cart.js` | stock, sizes and limits; a design must fit the shoe |
| At most 20 lines per cart and 100 shoes per wishlist (the wishlist check and the add are one atomic step) | `services/cart.js`, `routes/wishlist.js` | the guest bag merges at login |
| Two tabs saving at once: the second gets a clear 409 instead of silently undoing the first (optimistic concurrency) | `models/Cart.js` | (by design) |
| Writes limited to 150 per 15 minutes per account | `routes/cart.js`, `routes/wishlist.js` | (shared limiter, tested in 4.2) |

## Step 4.5: orders and addresses (`routes/orders.js`, `services/checkout.js`, `routes/me.js`)

Demo checkout: no payment of any kind, nothing is delivered.

| Protection | Where | Test (`backend/test/orders.test.js`) |
|---|---|---|
| No price, total, shipping or user id accepted; every rupee is worked out on the server from the database | `schemas/order.js`, `services/checkout.js` | an order: money is worked out on the server |
| Stock falls atomically inside one transaction (`$elemMatch` stock >= qty, then `$inc`): two buyers of the last pair cannot both succeed, stock never goes below zero, and a failure changes nothing | `services/checkout.js` | two buyers, one last pair |
| Idempotency-Key header + unique index (user, key): a double click or a retry makes one order, also when both requests arrive at the same moment | `models/Order.js`, `services/checkout.js` | a double click makes one order |
| The cart is emptied only if it is still the version that was checked (another tab's change stops the checkout) | `services/checkout.js` | (by design) |
| Orders keep a copy of names, prices and the address, so later edits rewrite no order | `models/Order.js` | an order (price change); addresses (edited after checkout) |
| Another user's order or address answers 404, the same as one that does not exist; order numbers grant nothing | `routes/orders.js`, `routes/me.js` | orders are private; addresses |
| Order numbers: 10 random characters from `crypto.randomInt` (31^10), no confusable letters | `services/checkout.js` | an order |
| Public fields only: no database ids, user id or idempotency key in answers | `models/Order.js` (`publicOrder`) | an order |
| Checkout limited to 10 per 15 minutes per account; at most 5 saved addresses (atomic check); Indian phone and PIN formats | `routes/orders.js`, `routes/me.js`, `schemas/order.js` | addresses |

## Step 4.6: saved designs and share links (`routes/designs.js`)

| Protection | Where | Test (`backend/test/designs.test.js`) |
|---|---|---|
| Share links are nanoid's 21 random characters (crypto random, 64^21): they cannot be guessed or counted through | `models/Design.js` | save, list, rename |
| The public link shows only the shoe and the colour code: no title (free text), person, dates or database ids | `routes/designs.js` (`shareRoutes`) | the share link shows nothing about the person |
| Public link lookups limited to 120 per 15 minutes per address | `routes/designs.js` | limits |
| A design is checked against its shoe: on sale, the code's length fits the type, only swatch letters, something changed; no user id accepted | `schemas/design.js`, `routes/designs.js` | a design must fit its shoe |
| Another visitor's design answers 404 for rename and delete; deleting a design ends its link; a shoe taken off sale ends its links | `routes/designs.js` | designs are private; a shoe taken off sale |
| At most 50 designs per account; saving limited to 30 per 15 minutes per account | `routes/designs.js` | limits |

Known trade-off: signup says when an email already has an account (there is no email service to hide it behind a "check your inbox" message). The signup limit makes collecting emails this way slow.

Run the tests: `cd backend && npm test`.
