# Security

KADAM is a portfolio demo: no real orders, no payments. It is still built as if it were real.
This file lists what protects the API and the test that proves each point.

Run every test: `cd backend && npm test` (130 tests, a throwaway database, nothing to set up).

## The attacks from the brief, in plain words

Each one is tried against the whole app in `backend/test/security/attacks.test.js`, and each must
fail safely: refused with a short answer, and nothing changed behind the refusal (no cookie, no
account, no order, no stock).

| # | The attack | What stops it | What the attacker gets |
|---|---|---|---|
| 1 | **Tampered checkout price.** Edit the request so the shoes cost ₹1. | The checkout and the cart accept no money fields at all (strict schemas). The server looks every price up in the database and adds up the total itself. | 400, and no order. |
| 2 | **Viewing another user's orders.** Change the order number in the address. | Orders are fetched by number AND by the owner from the login, in one query. | 404, word for word the same as for an order that does not exist, so they cannot even learn that it exists. |
| 3 | **Admin route as a normal user.** Call `/api/admin/stats` while logged in as a customer, or with a forged "admin" token. | Every admin address checks the login, then the role in the database on every request; the token carries no role. Forged tokens fail the signature check. | 404, identical to an address that does not exist (order, customer and audit log routes: 403, owner's choice); 401 for a forged token. A demoted admin loses access with the very next request. |
| 4 | **NoSQL injection in login.** Send `{"email": {"$ne": null}}` so the database matches any account. | Keys starting with `$` are refused before any route; the schema wants plain text; Mongoose's `sanitizeFilter` would neutralise an operator even if one got through. | 400, no login cookie. |
| 5 | **Login brute force.** Try thousands of passwords. | 8 wrong passwords per account per 15 minutes (counted by email, so changing IP does not help), and 30 tries per address. After the limit even the right password is refused, so a guesser cannot tell when they found it. bcrypt (cost 12) makes every try slow. | 429. |
| 6 | **Signup with `role: "admin"`.** Add extra fields to the signup form. | The signup schema allows only name, email and password; any other field refuses the whole request. The role is set by the server: always "customer". The same holds for `PATCH /api/me`. | 400, and no account is made. |
| 7 | **Reading secrets from answers.** Look for password hashes, tokens or ids in what the API returns. | The hash is never loaded unless a query asks for it by name (`select: false`), and every answer is built field by field (`publicUser`, `publicOrder`, ...), never by returning a database document. | Nothing: the test scans nine different answers for hashes, tokens, user ids and database internals. |
| 8 | **Guessing another person's design or order id.** Count through ids or try random ones. | Order numbers are 10 random characters (31^10); share links are nanoid's 21 random characters (about 10^37). Design ids from someone else answer 404. Link lookups are rate limited. | 404 for every guess. |
| 9 | **A very long search string** to slow down the database (ReDoS) or fill memory. | The search is at most 40 characters and matched as plain text, never as a pattern; bodies over 20 KB are refused before they are read. | 400 (413 for a huge body), and the answer does not echo the input. |

**Found and fixed by these tests (step 4.7):** a customer calling an admin address got a slightly
different 404 message than an address that does not exist, which showed that the admin area exists;
`/api/me` returned the database user id, which the browser never needs.

A tenth test in the same file sends `role`, `isAdmin`, `userId`, `price`, `total` and `stock` in the
bodies of signup, `/api/me`, the cart, checkout, designs and the admin PATCH routes: each is refused
with 400 and nothing changes.

Not covered yet (no automated test):
- Timeouts for slow clients and the clean stop on SIGTERM (checked by hand).
- The 409 when two tabs save the cart at once.
- The write limits of the cart and wishlist.
- The shared design page, and the browser-only checks of steps 5.1 to 5.3: fetching a stale CSRF token
  again, the `?next=` open-redirect guard, no price in the guest bag, lines cleared at logout.
- The limits on signup, refresh, password change, picture uploads and admin changes.

The OWASP Top 10 audit was step 7.6; its fixes are step 7.7, at the end of this file.

**Security run, 22 December 2026 (step 7.5).** `npm audit`: 0 vulnerabilities in `backend/`,
`frontend/` and `scripts/`. Headers, cookies and error answers checked in production mode. A secret
scan of the full git history was clean.

**Pre-push scan, 23 December 2026 (step 8.4).** Whole history and tracked files searched for keys,
tokens, passwords and connection strings: none real. Ignored paths (`.env`, `reference/`,
`backend/.data/`, `.playwright-mcp/`, `scripts/model/.source/`, `.claude/`) were never committed.
`.env.example` files hold only dummies. `npm audit`: 0 in all three folders. No file over 5 MB.
Open: the commit author email becomes public on push (K-17, the owner decides at step 8.5).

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
| User id only from the token; admin role read from the database; admin routes answer 404 to others (order, customer and audit log routes: 403, owner's choice) | `middleware/auth.js` | admin routes look missing to customers |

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
| Wishlist is private and CSRF-protected: the list is found from the login token only; every change needs the `X-CSRF-Token` header | `routes/wishlist.js` | `test/cart.test.js`: "each visitor only ever sees and changes their own wishlist", "a wishlist change needs the CSRF token" |

## Step 4.5: orders and addresses (`routes/orders.js`, `services/checkout.js`, `routes/me.js`)

Demo checkout: no payment of any kind, nothing is delivered.

| Protection | Where | Test (`backend/test/orders.test.js`) |
|---|---|---|
| No price, total, shipping or user id accepted; every rupee is worked out on the server from the database | `schemas/order.js`, `services/checkout.js` | an order: money is worked out on the server |
| Stock falls atomically inside one transaction (`$elemMatch` stock >= qty, then `$inc`): two buyers of the last pair cannot both succeed, stock never goes below zero, and a failure changes nothing | `services/checkout.js` | two buyers, one last pair |
| An account suspended while its checkout is on the way places no order | `services/checkout.js` re-checks `status: 'active'` inside the order transaction and answers 401 | `test/orders.test.js`: an account suspended while its checkout is on the way places no order |
| Idempotency-Key header + unique index (user, key): a double click or a retry makes one order, also when both requests arrive at the same moment | `models/Order.js`, `services/checkout.js` | a double click makes one order |
| The cart is emptied only if it is still the version that was checked (another tab's change stops the checkout) | `services/checkout.js` | (by design) |
| Orders keep a copy of names, prices and the address, so later edits rewrite no order | `models/Order.js` | an order (price change); addresses (edited after checkout) |
| Another user's order or address answers 404, the same as one that does not exist; order numbers grant nothing | `routes/orders.js`, `routes/me.js` | orders are private; addresses |
| Order numbers: 10 random characters from `crypto.randomInt` (31^10), no confusable letters | `services/checkout.js` | an order |
| Public fields only: no database ids, user id or idempotency key in answers | `models/Order.js` (`publicOrder`) | an order |
| Checkout limited to 10 per 15 minutes per account; at most 5 saved addresses (atomic check); Indian phone and PIN formats | `routes/orders.js`, `routes/me.js`, `schemas/order.js` | addresses; checkout and cancel stop at 10 tries |

## Step 4.6: saved designs and share links (`routes/designs.js`)

| Protection | Where | Test (`backend/test/designs.test.js`) |
|---|---|---|
| Share links are nanoid's 21 random characters (crypto random, 64^21): they cannot be guessed or counted through | `models/Design.js` | save, list, rename |
| The public link shows only the shoe and the colour code: no title (free text), person, dates or database ids | `routes/designs.js` (`shareRoutes`) | the share link shows nothing about the person |
| Public link lookups limited to 120 per 15 minutes per address | `routes/designs.js` | limits |
| A design is checked against its shoe: on sale, the code's length fits the type, only swatch letters, something changed; no user id accepted | `schemas/design.js`, `routes/designs.js` | a design must fit its shoe |
| Another visitor's design answers 404 for rename and delete; deleting a design ends its link; a shoe taken off sale ends its links | `routes/designs.js` | designs are private; a shoe taken off sale |
| At most 50 designs per account; saving limited to 30 per 15 minutes per account | `routes/designs.js` | limits |
| Shared design page shows no user data; design titles are rendered as React text (no `dangerouslySetInnerHTML`) | the server answers only slug, name, hindi, type and code; the page replaces itself with the customizer and has `noindex` | existing backend share test, plus a browser check on 22 December 2026 (no name or email in the answer or page, a markup title stayed text) |

## Step 4.7: admin guard (`routes/admin.js`)

| Protection | Where | Test (`backend/test/security/attacks.test.js`) |
|---|---|---|
| Every `/api/admin` address checks the login, then the role in the database; to anyone else it answers exactly like an unknown address (except the order, customer and audit log routes: 403 to logged-in non-admins, owner's choice) | `routes/admin.js`, `middleware/auth.js` (`requireAdmin`, `nothingHere`) | 3. admin routes as a normal user |
| Account answers carry no database id | `models/User.js` (`publicUser`) | 7. no answer contains a user id |

## Step 5.1: login pages (`frontend/src/lib/api.js`, `stores/account.js`, `routes/auth.js`)

| Protection | Where | Test |
|---|---|---|
| The browser never sees a token: the login stays in httpOnly cookies; the page asks `GET /api/auth/session` (read-only, always 200) who is logged in | `routes/auth.js`, `stores/account.js` | `auth.test.js`: the session check never fails |
| Every change carries the CSRF token from `GET /api/auth/csrf`; a stale token is fetched again once | `frontend/src/lib/api.js` | browser check, step 5.1 |
| After login, `?next=` accepts only a path on this site (`/shop`), never `//other.site` or a full address (no open redirect) | `frontend/src/stores/account.js` (`nextPath`) | browser check: `?next=//evil.example` goes to `/` |
| A wrong password empties the password field; the answer never says whether the email exists | `pages/account/AuthPage.jsx`, `routes/auth.js` | `auth.test.js`; browser check |

Known trade-off: signup says when an email already has an account (there is no email service to hide it behind a "check your inbox" message). The signup limit makes collecting emails this way slow.

## Step 5.2: bag page (`frontend/src/stores/cart.js`, `pages/bag/`)

| Protection | Where | Test |
|---|---|---|
| The guest bag in localStorage holds only slug, size, pairs and design code, never a price: editing it in DevTools changes nothing the server charges | `frontend/src/stores/bag.js` | browser check, step 5.2 |
| Guests see prices from `GET /api/products`; members see `GET /api/cart`, which looks every price and stock up again on each read | `stores/cart.js`, `services/cart.js` | `cart.test.js`; browser check: page subtotal equals the server's |
| At login the guest bag is merged once (one shared load, so two pages cannot merge it twice); the server caps it at the stock and names each skipped pair | `stores/cart.js` (`load`), `routes/cart.js` (`/merge`) | `cart.test.js`; browser check: a sold-out pair is named, not added |
| After logout the account's lines leave the screen at once | `stores/cart.js` | browser check, step 5.2 |

## Step 5.3: checkout and orders pages (`frontend/src/pages/checkout/`, `pages/orders/`)

| Protection | Where | Test |
|---|---|---|
| The checkout sends only an address (or the id of a saved one); prices, totals and stock come from the server | `pages/checkout/Checkout.jsx`, `services/checkout.js` | `orders.test.js`; attack 1 |
| One Idempotency-Key per attempt: a double click or a retry after a network failure gives one order, not two | `Checkout.jsx` (`newKey`), `routes/orders.js` | `orders.test.js`; browser check: double click, one order |
| Members-only pages send guests to log in, but this is only for comfort: every order and address route checks the login itself | `pages/account/useMember.js`, `middleware/auth.js` | `orders.test.js` (401 without login) |
| An order number that is not yours shows "Not found.", the same as one that does not exist | `pages/orders/Order.jsx`, `routes/orders.js` | attack 2; browser check |

Run the tests: `cd backend && npm test`.

## Admin account (step 6.1)

| Protection | Attack it stops | Test |
|---|---|---|
| No admin signup and no default password: `npm run create-admin` reads the password from `.env` | Logging in with a known demo password, or signing up as admin | `test/admin.test.js`, attack 6 |
| Weak admin passwords are refused in production and warned about in development | Guessing a short or obvious admin password | `test/admin.test.js` |
| Re-running the script ends every login of that account | A stolen admin session outliving a password change | `test/admin.test.js` (promotion) |

## Admin dashboard (step 6.2)

| Protection | Attack it stops | Test |
|---|---|---|
| Admin lists show masked emails (`as***@example.com`); a user id appears only in the admin customer list, to name the account being suspended | A leaked admin screen or screenshot exposing customers' addresses | `test/adminStats.test.js` |
| Admin screens always hide at least one letter of an email's name, however short (`lib/maskEmail.js` shows at most two letters and never the whole name) | A leaked admin screen showing a short email in full | `test/adminStats.test.js`: emails are masked |
| Customers who open /admin see the same "Not found." as an unknown address, and the server answers 404 | Finding out that an admin area exists, then attacking it | attack 3, manual check |
| Stats pipelines are fixed on the server; the route takes no input | Injecting operators into admin queries | `validate()` with no schema refuses any query; attack 3 (`?days=1` answers 400) |

## Admin shoes and uploads (step 6.3)

| Protection | Attack it stops | Test |
|---|---|---|
| Uploads only for admins, with a CSRF token, 30 per 15 minutes | Strangers filling storage or planting files | `test/adminProducts.test.js` |
| The file's first bytes must be JPEG, PNG or WebP; SVG is refused | A script or HTML page renamed to photo.png, an SVG with `onload` | same file |
| At most 2 MB, read in memory (multer stops beyond it) | Filling memory or disk with one huge upload | same file (413) |
| Renamed to `kd-` + 21 random characters; served only for names of that shape, from one folder | Overwriting files, path traversal (`../package.json`), guessing other uploads | same file |
| Cloudinary uploads are signed on the server; the secret never reaches the browser | Anyone uploading to our Cloudinary account | `app.test.js`: all three settings or none |
| PATCH accepts only line, description, price, active and the stock of the shoe's own sizes | An admin form changing slugs, colours, pictures or order through extra fields | same file (400) |

## Stock edits (step 6.3b)

| Protection | Attack it stops | Test (`backend/test/adminProducts.test.js`) |
|---|---|---|
| The shoe form sends only changed sizes, each with the stock it showed (`was`); one conditional update saves all of them only if none has moved, else 409 and nothing is saved | An old form silently undoing a checkout or cancel made while it was open (lost data, pairs sold twice) | stock that moved since the form opened; only the changed sizes |
| Each size once, only the shoe's own sizes, and `was` is required | Writing a size blind, or the old full list that overwrites everything | unknown or repeated sizes (400) |

## Admin orders and cancel (step 6.4a)

| Protection | Attack it stops | Test (`backend/test/adminOrders.test.js`) |
|---|---|---|
| Order routes need a login (401) and the admin role read from the database (403) | A customer reading or changing other people's orders | only admins, only the status; attack 3 |
| By the owner's decision these routes answer **403** to a logged-in non-admin, so they do reveal that an admin area exists; stats and products still answer 404 | (a trade-off, not a protection) | only admins, only the status |
| PATCH accepts `status` and nothing else; CSRF token; 120 per 15 minutes | Changing totals, items or the owner of an order through extra fields | only admins, only the status |
| One stair forward only; cancel only from placed or packed; the change is conditional on the current status | Skipping or undoing a step, cancelling a parcel already sent, two admins clicking at once | one stair forward only; two admins press "packed" at once |
| Status change and restock happen in one transaction; cancelling a cancelled order changes nothing | Cancelling twice (or twice at once) to invent stock | admin cancel puts the pairs back once; two cancels at the same moment |
| A customer's cancel looks the order up by number AND owner (404 otherwise); 10 per 15 minutes | Cancelling someone else's order | a customer cancels only their own order; `orders.test.js`: checkout and cancel stop at 10 tries |
| Admin answers show a masked email, no database ids or idempotency key | A leaked admin screen exposing customers | list, filter, search, pages |
| Search accepts only capital letters and digits (12 at most), matched as plain text | Regex injection, slow patterns | list, filter, search, pages |

## Admin customers (step 6.4c)

| Protection | Attack it stops | Test (`backend/test/adminUsers.test.js`) |
|---|---|---|
| Guests get 401 and logged-in non-admins 403, with the role read from the database; changes need the CSRF token | A customer or another site listing or suspending accounts | customers get 403, guests 401; attack 3 |
| The only writable field is `status`; `role`, `isAdmin`, `email`, `password` and `name` are refused, and no API changes a role | Making yourself admin or taking over an account through the back office | only the status, never an admin; attack 6 |
| Admin accounts cannot be suspended here (409, yourself included) | One stolen admin login locking out the other admins | only the status, never an admin |
| Suspending ends every login at once, and reactivating does not bring old logins back | A blocked user carrying on with a token already held | suspend ends every login at once |
| The list shows masked emails, never password hashes, tokens, addresses or wishlists | A leaked admin screen exposing customers | list: masked emails only |
| The database id appears only in admin answers; a malformed or unknown id is 404 | Using ids to probe accounts or crash the server | only the status, never an admin, never an unknown id |
| Search is at most 40 characters, matched as plain text | Regex injection and slow patterns | list: masked emails only |
| Bad input never becomes a 500: a badly encoded address answers 400 without repeating it, and searches refuse control characters (all routes, not only admin) | Crashing requests and filling the server log with junk input | `app.test.js`: bad input in the address or a search; `adminUsers.test.js`: list, only the status |
| Status changes are rate limited per admin (120 per 15 minutes) | A script suspending accounts in bulk | not tested |

## Audit log (step 6.5)

| Protection | Attack it stops | Test (`backend/test/audit.test.js`) |
|---|---|---|
| Every admin change (shoe, picture, order status, account status) writes one row: who, what, before and after | An admin, or someone using a stolen admin login, changing things without a trace | a shoe edit logs only what changed; a picture added or removed; order moves; suspend and reactivate |
| The change and its row are saved in one transaction: if the row cannot be written, nothing changes and the request fails | Changes slipping through while the log is broken | if the row cannot be written, the change is rolled back |
| Append-only: no route changes or deletes a row, and the model refuses updates and deletes from our own code (not from someone holding the database password) | Covering one's tracks through the app | only admins read it, and nothing can change or delete a row |
| Only the changed, allowed fields; accounts are named by name and masked email; never passwords, tokens, hashes or full emails | The log itself becoming a source of leaked data | each test above scans its row |
| Guests 401, logged-in non-admins 403; strict query (`action`, `page`); masked admin emails and no database ids in answers | A customer reading what admins did, or probing with ids and operators | the list; only admins read it; attack 3 |

## Step 8.2: deployment (`frontend/vercel.json`, `backend/src/middleware/security.js`)

Nothing is deployed yet. The Vercel part is checked against Vercel's documentation and a local copy of
the headers, not against a live project.

| Protection | Where | Test |
|---|---|---|
| The Render address is public, so in production the API refuses (403) every request without the secret header `X-Origin-Secret`. Vercel adds it from the project's `ORIGIN_SECRET` variable and replaces any value the visitor sent; the secret is in no file. `/health` stays open for Render | `vercel.json` (`routes` transform), `middleware/security.js` (`onlyThroughVercel`) | `app.test.js`: in production only Vercel gets in |
| Per-address limits count `X-Real-IP`, which Vercel sets, and only after the secret matched: a forged `X-Forwarded-For` changes nothing | same | same |
| Production does not start without an `ORIGIN_SECRET` of 32+ characters (a missing variable on Vercel sends the text `$ORIGIN_SECRET`, which never matches) | `config/env.js` | same |
| Site CSP: only our own files; no `unsafe-inline`, no `unsafe-eval`, no wildcard. `wasm-unsafe-eval` for the model decoder, the hash of an empty `<style>` (Motion adds one, then fills it through the CSSOM), `blob:` for textures unpacked from the models, `data:`/`blob:` pictures, Cloudinary pictures | `vercel.json` | browser check against the built site |
| No framing (`frame-ancestors 'none'`), no plugins, nosniff, HSTS, short referrer, camera, microphone and location off | `vercel.json` | browser check |

Known limits:
- Whether Render passes `X-Real-IP` through unchanged is checked after deploying (see the deployment
  guide). If it does not, visitors who come through the same Vercel server share one per-address count:
  stricter than wanted, not weaker. The per-email and per-account limits are unaffected.
- Anyone who learns `ORIGIN_SECRET` can call Render directly and name any address. Then change it on
  both services. The per-email and per-account limits still hold.
- A request refused for a missing secret is not rate limited (it does no work beyond one hash).

## Step 7.7: fixes from the OWASP audit

| Protection | Attack it stops | Test (`backend/test/owasp.test.js`) |
|---|---|---|
| K-01: at most 3 open orders (placed or packed) per account, counted inside the checkout transaction, and at most 10 pairs per order (`services/checkout.js`) | One account emptying the whole stock with demo orders | a fourth open order; checkouts at the same moment; 10 pairs, not 11 |
| K-02: the per-email login limit stays (8 wrong passwords per 15 minutes). Trade-off: whoever knows an email can lock its login for 15 minutes, so **the admin email should be private, used nowhere public (not the git email)** | Guessing one account's password from many addresses | `auth.test.js`: guessing one account is limited |
| K-03: checkout asks for made-up address details, signup says not to reuse a real password (`Checkout.jsx`, `AuthPage.jsx`) | Real personal data ending up in a demo | (page text, browser check) |
| K-04: public product answers carry no database id (`models/Product.js`) | Learning internals from the catalogue | `products.test.js`: all sixteen shoes |
| K-05: bodies nested deeper than 20 levels are refused with 400 before any recursive check (`middleware/security.js`) | Deep JSON overflowing the stack (500) | very deep JSON answers 400 |
| K-06: a refresh checks after saving its new token that the login was not ended meanwhile (`services/sessions.js`) | A login surviving a logout or password change made at the same moment | in the middle of a refresh |
| K-07: one JSON log line for a failed login (email masked), a refused request over a rate limit, a non-admin on an admin route and a reused refresh token (`lib/securityLog.js`) | Guessing and probing going unnoticed | are logged, without secrets |
| K-09: passwords of one repeated character, straight runs (digits, alphabet, keyboard rows) and about 500 common ones are refused (`schemas/auth.js`, `data/common-passwords.txt`); the admin script uses the same rule | The first guesses of any tool | repeated characters, straight runs |
| K-11: a login ends 30 days after it began, however often it is refreshed (`services/sessions.js`) | A copied cookie renewed for ever | ends 30 days after it began |
| K-12: the site sends `Cross-Origin-Opener-Policy: same-origin` (`frontend/vercel.json`) | Another window keeping a handle on the site | `vercelConfig.test.js` |
| Crafted JSON-style cookies (`j:` values) are treated as missing: auth cookies must be plain strings (`middleware/security.js`) | A 500 from an object where the token code expects text | `security/attacks.test.js`: 11. a crafted "j:" cookie |
| Step 7.8: changing the password refuses the account's own email, as signup does (`routes/auth.js`) | A password anyone who knows the email would try first | repeated characters, straight runs |
| Step 7.8: a wrong current password on a password change is logged as `password-check-failed`, email masked (`routes/auth.js`) | Someone at an open session guessing the password unnoticed | are logged, without secrets |

Accepted risks, no code change:
- **K-08, scripted signups.** A script can make accounts up to the per-address limit (10 per hour).
  Stopping more needs email checks or a captcha service; the order limits (K-01) keep one account's
  damage small, and this is a demo.
- **K-10, admin search can rebuild a masked email** by trying letters. Admins are trusted and could
  read the database anyway; the mask protects screens and screenshots.

Known limits and checks after deploying:
- K-01 limits one account, not many (see K-08).
- K-07 lines stay only as long as the host keeps its log, and nothing alerts anyone.
- K-12: open the live site and check that the `Content-Security-Policy` and
  `Cross-Origin-Opener-Policy` headers are there.
- K-13: `NODE_ENV=production` must be set on Render. Check: opening Render's `/api/health` directly
  must answer 403.
- K-14: Render's free plan has no fixed address, so Atlas must allow `0.0.0.0/0`. Use a long random
  database password and a user with readWrite on the `kadam` database only.
- K-15: after the first push, turn on Dependabot alerts, and two-factor login on every account.
- K-16: run `npm test` and `npm run build` before every push.
- K-18: uploaded photos keep their metadata (place, camera). Upload only renders and screenshots.
