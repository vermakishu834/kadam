# KADAM: plan for the remaining work

Status: **approved by the owner (December 2026). Phase 6 done; Phase 7 and 8 under way.**

**Resumed 23 December 2026 (owner said "continue"). Current state:**
- **On main (all tested, not pushed):** 6.4a 805a4e7, 6.3b 81c2e17, 6.4b 49180b2, 6.4c 9960a02, 6.5 f7ed632, 7.2 0b36d6d, 7.1 ba67589, 6.7 24f4a96, 6.6 33b3717, 8.2 e8bbe45, 8.2b c47d226, 7.5 33e2aa3, 7.6 report 0339415, 8.1 6f9cf1d, 6.8 743aed6, 8.6 131e324, 7.7 9520a43, 7.7b 0b5089a, 8.3 309cdb6, 7.4 060b0c5 (after one fix round), 7.8 f7ff529 (Phase 7 review fixes: same-key checkout retry returns its order, own email refused as a new password, wrong current password logged, bag stops checkout above 10 pairs, crash page "Back home" link). Backend: 131 tests pass on main.
- **Resume order:** (1) and (2) done: 7.4 and 7.8 tested and merged, wip branches deleted; (3) done: 7.3 measured; (4) Phase 7 summary sent; (5) done: 8.4 scan PASS; (6) STOP at 8.5 for the owner: push approval, noreply email for new commits, and whether to rewrite old commits' email (K-17); (7) 8.7a review fixes done; the rest of 8.7 after the owner answers 8.5.
- No servers are running. No git worktrees are registered (two empty leftover folders under `.claude/worktrees/` are gitignored and harmless).

**Where we are:** Phase 6 done. Phase 7: all done (7.1 to 7.8). Phase 8: 8.1, 8.2, 8.2b, 8.3, 8.4, 8.6 done; **8.5 waits for the owner**; 8.7 last.

**CLAUDE.md:** each step's build task includes its `CLAUDE.md` Progress line, `SECURITY.md` rows and `LEARNING.md` entry, as CLAUDE.md's own Rule 3 asks.

Written 22 December 2026, after reading `CLAUDE.md`, `docs/PLAN.md`, `SECURITY.md`, `PRODUCT.md`, the git log and the backend and admin code.

- The full approved plan is [`docs/PLAN.md`](docs/PLAN.md) (section 10 lists the phases). This file only plans what is still left: Phase 6 (the rest), Phase 7 and Phase 8.
- Done: steps 0.1 to 6.3 (last commit `79067d3`, "Add admin shoes and picture uploads"). Backend tests: 86.
- Progress is still recorded in the Progress list in `CLAUDE.md`. Tick a box here AND there.

## Goal

Finish the back office (orders, customers, audit log). Then quality: speed, accessibility, security and the OWASP audit. Then get it ready to ship: README, cost checklist, secret scan, GitHub push and a deployment guide the owner follows himself.

## Stack (no changes)

React 19.3 + Vite + Tailwind 4 + three 0.183.2 / R3F / GSAP / Lenis / Motion / Zustand in `frontend/`. Express 5 + Mongoose + zod + JWT + bcrypt in `backend/`. Do not bump `three` or React. No new paid package or service. Any new free package gets a cost check first (free? card needed? can it ever charge?).

## How every step runs (Rule 3)

1. One step at a time. The orchestrator gives the step to one agent with everything it needs (goal, files, rules, how to check).
2. **tester** checks it: `cd frontend && npm run build` must pass. For backend changes, `cd backend && npm test` must pass. For visual steps, Playwright at 3 or 4 scroll positions, desktop and phone, with the console read. If it fails, the exact error goes back to the builder. After 3 failed tries, stop and ask the owner.
3. When it passes: tick it here, update the `CLAUDE.md` Progress list (and the matching `CLAUDE.md` section), add rows to `SECURITY.md` for any security change, and make one local commit. **Never push** without the owner's OK.
4. Add the step to `LEARNING.md`: its name, a simple explanation of up to 10 lines (what was built, how it works, how to run it), and 2 interview questions with short answers. Give the owner a one-line update in chat.
5. Go straight on to the next step of the phase (owner's rule, December 2026). Stop and ask only at the end of a phase, when a decision is the owner's, when anything could cost money, or when something still fails after 3 tries. At the end of a phase: a short summary, "Cost check: ₹0 ✅", and what was added to `LEARNING.md`.
6. New UI follows the installed skills **impeccable** and **emil-design-eng** (load both first) and the brief in `.impeccable/surfaces/frontend-src-pages-admin.md`. Do not redesign sections that are already built.
7. The owner's email is private. Never put it in a file, a commit message, a test or a request.
8. The **reviewer** checks all changes at the end of each phase. Every MUST FIX item gets fixed and tested again before the next phase.

Agents: **researcher** (reads only), **coder** (backend, logic, config), **ui-designer** (pages, layout, motion), **tester** (build, tests, browser checks), **reviewer** (review and audits, changes nothing).

---

## Phase 6: back office (the rest)

### [x] 6.4a Admin orders API
- Done: 93 backend tests; live check passed (four cancels at once restocked once). Found by the tester, for the Phase 6 review: the 6.3 shoe edit saves stock as an absolute number, so a cancel (or checkout) between opening and saving the edit form is overwritten. Fix candidate: send the stock the admin saw and refuse with 409 if it changed (optimistic check), or save only changed sizes.
- **Goal:** admins can list all orders, open one, and move it forward: placed > packed > shipped > delivered, or cancel it.
- **Routes** (new file `backend/src/routes/adminOrders.js`, mounted inside `routes/admin.js`, so they are behind `authenticate` + `requireAdmin`):
  - `GET /api/admin/orders?status=&q=&page=`: 20 per page, newest first. `q` is an order number only (escaped, max 12 characters). Customer shown as a masked email.
  - `GET /api/admin/orders/:orderNo`: the full order with its status history. An unknown number answers 404.
  - `PATCH /api/admin/orders/:orderNo` with body `{ status }` and nothing else (strict zod).
  - **Owner's decision:** a logged-in user who is not an admin gets **403** from these order routes (a guest without a login still gets 401). The older admin routes (stats, products) answer 404; keep them as they are and note the difference in SECURITY.md.
- **Customer cancel (owner's decision):** `POST /api/orders/:orderNo/cancel` lets a customer cancel only their own order (someone else's or an unknown number: 404, as everywhere), with the same rules and the same transaction as the admin cancel. Admins can cancel any order.
- **Rules:**
  - The status only moves one stair forward. It never goes back, and a delivered order never changes.
  - Cancel is allowed only from placed or packed (owner approved).
  - Cancel puts every pair back into stock (`$inc` per item, also for a shoe that is now hidden) and sets the status, in ONE transaction (`session.withTransaction`).
  - The change is conditional on the status the admin saw (`findOneAndUpdate` on `{ orderNo, status: from }`). Two admins clicking at once cannot cancel twice or restock twice. The loser gets 409.
  - **Cancel is idempotent (owner's rule):** cancelling an order that is already cancelled answers 200 with the order as it is and puts nothing back in stock; the restock happens only together with the status change, in the same transaction.
  - Every change adds a row to `statusHistory`. Prices and totals never change.
  - Answers are built field by field: no database ids, no idempotency key.
  - Rate limit with `byUser` (like 6.3).
- **Files:** `routes/adminOrders.js` (new), `routes/admin.js`, a new admin schema file or `schemas/order.js`, `models/Order.js` (only if the public answer needs an admin version), `test/adminOrders.test.js` (new), `SECURITY.md`.
- **Tests:** list, filter and page; detail; each allowed move; refused moves (backwards, skip a stair, change a delivered order, cancel a shipped order); cancel restores the exact stock; a double cancel (one after the other and two at once) restocks once; extra fields (`total`, `userId`, `items`) give 400; customer gets 403 on admin order routes; a customer can cancel their own order but gets 404 for someone else's; no CSRF token gets 403; no internals in answers. Add the admin-orders case to `test/security/attacks.test.js` (attack 3).
- **Agent:** coder, then tester.

### [x] 6.3b Fix: a stock edit can no longer overwrite newer stock
- **Why:** the 6.3 shoe form saved stock as absolute numbers. A checkout or cancel that happened while the form was open was silently undone (lost data).
- **Fix (server side, with tests):** the form sends only the sizes the admin changed, each with the stock it showed (`{ uk, stock, was }`). The server changes them in one atomic conditional update. If any of them has moved, nothing is saved and it answers 409 "Stock changed since you opened this shoe". The form then shows the new numbers.
- **Files:** `backend/src/routes/adminProducts.js`, `backend/src/schemas/product.js`, `backend/test/adminProducts.test.js`, `frontend/src/pages/admin/ProductEdit.jsx` (send changed sizes, handle 409), `SECURITY.md`, `CLAUDE.md`, `LEARNING.md`.
- **Agent:** coder, then tester. This runs in parallel with 6.4b (no shared files), with its own commit.

### [x] 6.4b Admin orders pages
- **Goal:** `/admin/orders` (list) and `/admin/orders/:orderNo` (detail), plus an "Orders" tab.
- **List:** a ruled ledger like the dashboard. It has status filter chips, an order number search and pages. Each row shows the order number, date, masked customer, pairs, total and `StatusStairs small`.
- **Detail:** items, address, totals and the status staircase. The admin moves the status by pressing the next stair. Cancel asks to confirm with a native `<dialog>`. Every number says "demo".
- **Customer cancel button** (uses the 6.4a route `POST /api/orders/:orderNo/cancel`): on the customer's own order page (`frontend/src/pages/orders/Order.jsx`), a quiet "Cancel order" button while the order is placed or packed, with the same confirm dialog; afterwards the status staircase shows "cancelled". Small addition, no redesign of the page.
- **Motion** (from the admin brief):
  - Entrance: short fades (0.3 s, `stride`).
  - Scroll: the bar compacts (already built in `AdminFrame`).
  - Interaction: rows tint under the pointer. The step mark hops to the new stair (GSAP, `spring`). After a cancel, the stock numbers roll back (`RollingNumber` or `Amount`).
  - Reduced motion: plain fades.
- **Files:** `frontend/src/pages/admin/Orders.jsx`, `OrderDetail.jsx` (new), `AdminFrame.jsx` (`TABS`), `frontend/src/app/router.jsx`, `frontend/src/pages/orders/Order.jsx` (cancel button only), maybe `components/shop/StatusStairs.jsx` (one `interactive` option only, no redesign).
- **Checks:** build; Playwright desktop and phone with a seeded demo order (move it to packed, then cancel it; check the stock on `/admin/products/:slug`); keyboard-only run; a customer sees "Not found."; console clean.
- **Agent:** ui-designer, then tester.

### [x] 6.4c Admin customers (API and page)
- Done: 101 backend tests; page passed the tester at 1440 and 390. Minor, for the Phase 6 review (`Users.jsx`): after reactivating in the `?status=suspended` filter the row and count stay until reload (fixed in 6.7); Ctrl/Cmd-click within 300 ms of typing drops the pending search (fixed in 6.7); while one row saves, other rows' buttons ignore clicks silently (fixed in 6.7).
- **Goal:** a customer list, and suspending or reactivating an account.
- **API:**
  - `GET /api/admin/users?q=&page=`: masked email, name, joined date, orders count, status, role. `q` searches name or email (escaped, max 40 characters).
  - `PATCH /api/admin/users/:id/status` with body `{ status: 'active' | 'suspended' }`. The strict schema refuses everything else.
- **Rules:**
  - **No API can ever change a role.** `role`, `isAdmin`, `email` or `password` in the body give 400. Admins are made only by `npm run create-admin`.
  - An admin cannot suspend himself or another admin. That gives 409 "Admins cannot be suspended here." (the admin already sees roles in the list, so no hint is lost).
  - Suspending ends every login of that user at once (`endAllFor(userId, 'suspended')`).
  - Access like the admin order routes (owner's rule for the new admin routes): guest 401, logged-in non-admin 403. Stats and products keep their 404.
  - The id is the database id, shown only inside admin answers. A malformed id gives 404, never 500.
- **Page:** `/admin/users`, a "Customers" tab, a ledger list. There is a Suspend / Reactivate button, and a confirm dialog before suspending.
- **Files:** `routes/adminUsers.js` (new), `routes/admin.js`, a schema, `services/sessions.js` (export `endAllFor` if needed), `test/adminUsers.test.js` (new), `frontend/src/pages/admin/Users.jsx` (new), `AdminFrame.jsx`, `router.jsx`, `SECURITY.md`. Update the 6.2 row in `SECURITY.md` that says "never user ids" so it stays true.
- **Tests:** list with masked emails only; suspend ends the sessions (the next request gets 401) and login answers "suspended"; reactivate works; role change refused; self and admin suspension refused (409); customer gets 403, guest 401; CSRF needed; badly encoded ids and control characters in search answer 4xx, never 500. Browser check as in 6.4b.
- **Agent:** coder (API), then ui-designer (page), then tester.
- **For the Phase 6 review (found by the tester, minor):**
  - A checkout already past the login check can still finish just after the user is suspended (`placeOrder` does not re-check `status`). The window is tiny. (fixed in 6.7)
  - Emails with a one- or two-letter name show in full in `maskEmail`. (fixed in 6.7)

### [x] 6.5 Audit log
- Done: 108 backend tests; parallel probes (10 price edits, 6 stale stock edits, 10 uploads, 5 deletes, 8 suspends) gave no 500 and one audit row per real change. Minor, for the Phase 6 review: at 320 px the admin header wraps to about 190 px tall and `/admin` overflows by 1 px; a 140-character unbroken word leaves the arrow alone on its line; the upload `catch` could delete a file if a commit result is unknown (very unlikely) (6.7: a failing delete no longer hides the real error; the unknown-commit case stays); no test for parallel product edits (fixed in 6.7).
- **Goal:** every admin change leaves a record that the app only ever adds to, and admins can read it.
- **Model:** `AuditLog` with adminId, action (`product.update`, `picture.add`, `picture.remove`, `order.status`, `user.status`), targetType, targetId (slug, order number or user), `changes` (before and after of the allowed fields only, never secrets or passwords), and `createdAt`. No update or delete route.
- **Writing:** the 6.3 product routes and the 6.4 order and user routes write their log row. Where a transaction exists, the row goes inside it.
- **Reading:** `GET /api/admin/audit?action=&page=` shows admins as masked emails. Add an "Audit log" tab and the page `/admin/audit`, a ledger with a "what changed" column.
- **Files:** `models/AuditLog.js` (new), `services/audit.js` (new), `routes/adminProducts.js`, `adminOrders.js`, `adminUsers.js`, a new route, `test/audit.test.js`, `frontend/src/pages/admin/Audit.jsx`, `AdminFrame.jsx`, `router.jsx`, `SECURITY.md`.
- **Tests:** each admin action writes exactly one row; a refused action writes none; the log route takes only its strict query; there is no way to change or delete a row through the API; customer gets 403, guest 401 (like the other new admin routes); no-ops (same values, a second cancel or suspend) and customer cancels write no row.
- **Agent:** coder, then ui-designer (page), then tester.

### [x] 6.6 Saved designs, share page and wishlist in the site (owner said YES)
- **Why:** the backend already has saved designs, share links (`/api/share/:shareId`) and the wishlist (steps 4.4 and 4.6). But no page uses them. `docs/PLAN.md` lists a `/d/:shareId` page. The login page already promises "your saved designs are waiting". That promise is not true yet (PRODUCT.md: "honest demo").
- **Owner's words:** keep it simple and reuse the components already built. Share links use a random nanoid of 21+ characters, and the shared page shows nothing about the user.
- **Build:**
  - A "Save design" button in the customizer dock, for members (guests go to log in).
  - A small "Saved" area on the logged-in `/login` view: designs and wishlist, with rename and delete.
  - A `/d/:shareId` page that opens the customizer with the shared design.
  - A heart button on the product page.
- **Files (if yes):** `pages/customize/` (dock only), `pages/account/AuthPage.jsx`, a new `pages/share/Share.jsx`, `router.jsx`, `stores/` (a small designs store). No backend change is expected.
- **Agent:** ui-designer, then tester. Phase 6 ends with the reviewer over all Phase 6 changes.

- [x] 6.7 Phase 6 review fixes (reviewer found no MUST FIX; 3 SHOULD FIX and small items fixed)
- [x] 6.8 Step 6.6 review fixes (12 items; reviewer found no MUST FIX)

---

## Phase 7: quality

### [x] 7.1 Designed 404 page
- Decided: unknown product, order and share links keep their own in-page messages ("We have no shoe with that name." with "See all shoes"; the order page's "Not found."), because they keep the visitor in context. The designed page is for unknown addresses (`*`).
- **Goal:** unknown addresses (and unknown product, order or share links that end up "Not found") show a designed KADAM page: "Wrong step." and a way back to the shop and home. It has motion: entrance, scroll and interaction (for example the step mark missing a stair and climbing back). It ends with the Footer.
- **Files:** `frontend/src/pages/notfound/NotFound.jsx` (new); `router.jsx` (catch-all `*` route inside the Shell, and an `errorElement` so a crashed page shows a calm message, not a blank screen).
- **Checks:** build; Playwright on `/nope`, desktop and phone, with reduced motion; Back still works; console clean. Admin pages keep their own plain "Not found." for customers.
- **Agent:** ui-designer, then tester.

### [x] 7.2 Fix the ScrollTrigger error in /brand
- Done: root cause was `once: true` on timeline scrollTriggers (killed mid-refresh when reduced motion toggles); removed on /brand, shop, lookbook and brand lab. Tester confirmed the old code throws and the new code does not.
- **Goal:** switching reduced motion on or off while scrolled deep in `/brand` once threw a ScrollTrigger error. Reproduce it, find the cause, fix it with a small targeted change.
- **Files:** probably a section in `frontend/src/pages/brand/` or a shared hook in `src/motion/`. The researcher finds it first.
- **Checks:** Playwright `emulateMedia({ reducedMotion })` toggled at 3 scroll depths, on `/brand` and on the other long pages (home, shop, lookbook); console clean.
- **Agent:** researcher (find the cause), coder (fix), tester.

### [x] 7.3 Performance pass
- **Done 23 Dec (measure only):** Lighthouse 13.9.1, production build, one run at a time. Mobile: / 62-68, /customize 76, /lookbook 85, /brand 87, /size-guide 90, /bag 92, /product 94-95 (3D not started yet in the test), /shop 96, /login 96, 404 96. Desktop 98-100 except / 81-88. Accessibility 100 everywhere; best practices 96 only from the backend being off; 404 SEO 63 from its deliberate noindex.
- Home vs 309cdb6 (before 7.4), alternating python-served runs: medians 51/50 mobile, 76/76 desktop; identical builds swing 72-87 on desktop. No regression; the machine (about 0.5 GB free memory) is too noisy to measure fixes, so no code was changed. Remaining costs: home and customizer main-thread work, about 200 KB unused JS, 280 ms render-blocking CSS. No outside hosts, at most 2 WebGL contexts, DPR capped. Suggest re-measuring on a quiet machine or after deploying.
- **Zero cost (owner's reminder):** measure only with free local tools (Chrome's built-in Lighthouse or the `lighthouse` npm package, MIT, no account). Do the cost check before installing anything: is it free, does it need a card, can it ever charge? No paid or online services.
- **Goal:** measure every public page on the **production build** (`npm run build && npm run preview`, headless browser, mobile and desktop Lighthouse). Compare with the previous commit, not with old numbers. Fix the biggest losses without removing motion. Targets from the plan: mobile about 80, desktop 100.
- **Also check:**
  - Bundle sizes per page (the admin, Flip, Draggable and Motion code must not load on the home page).
  - The 2-WebGL-context limit.
  - DPR cap 2.
  - Self-hosted fonts and decoders (no CDN requests).
  - Image sizes.
- **Files:** depends on findings.
- **Checks:** the measured numbers before and after, written into the `CLAUDE.md` Lighthouse notes.
- **Agent:** tester (measure), coder (fixes), tester again.

### [x] 7.4 Accessibility (WCAG 2.2 AA) and reduced motion
- **Done:** audit found 5 blockers (invisible layer over story buttons and hero logo, marquees without a pause, AR popover and wake note covering focus, aria-label on a plain div), all fixed. The tester then found 2 more (product header links blocked by the fading name; a Tab loop in the hotspot cards), fixed in one round. Re-test PASS: axe 0 violations on 7 pages at 1440 and 390 (56 runs), keyboard order without loops, full-motion regression on /, /brand, /product/kesar, /shop, /lookbook, reduced motion toggled deep on /brand without errors. The notes below (order heading, Saved names, 390 px wrap, OPTIONS 204, empty-checkout GSAP warning, checkout race) stay open for 8.7.
- **Zero cost:** `@axe-core/playwright` / `axe-core` only after the cost check (MPL-2.0, free, no account, runs locally). Never an online or paid scanner.
- **Look into (found by the 7.2 tester):** on `/brand` with full motion, some upper headings ("The brand", "Three equal steps", "Two angles") read as hidden (opacity or visibility) once you are at the bottom. Check that this is a deliberate scrubbed exit and that screen readers still get them (CLAUDE.md says to hide with opacity or masks, never `visibility`). After switching to reduced motion mid-page, headings further down stay hidden until scrolled to. Reduced motion should show them at once.
- `once: true` is still used on plain tweens in `CountUp`, `RevealText`, `RollingNumber`, `brand/Type.jsx` and `home/StoryStills.jsx`. Run the same reduced-motion toggle test on `/` (home) as well.
- Order page: a cancelled order opened from its confirmation still shows the heading 'Order placed.' (pages/orders/Order.jsx, state.placed)
- Saved designs: renaming a design to exactly an automatic name such as 'Kesar design (2)' gives two rows the same name (labelled() in pages/account/Saved.jsx)
- At 390 px the product page buttons wrap ('Make it yours' on its own line)
- OPTIONS on any path answers 204 without the origin secret (CORS runs first; no data reached)
- /checkout with an empty bag warns `GSAP target .co-ledger not found.`
- checkout.js reads the user inside the transaction; a suspension committed after the snapshot could still let one order through (narrow race, accepted for the demo)
- **Goal:** every page passes WCAG 2.2 AA. The pass covers:
  - Contrast on every surface.
  - Full keyboard use and visible focus.
  - Focus not hidden under the sticky bar, the bag chip or the phone bag bar (2.4.11).
  - Targets at least 24 px (2.5.8).
  - Labels and `role="status"` messages.
  - `lang="hi"` on Hindi text.
  - Dialogs and popovers that trap and return focus.
  - Reduced motion that removes no content, on every page.
- **Tool:** `@axe-core/playwright` as a dev tool (MIT, free, no account; a cost check is done before adding it), plus a manual keyboard run and a screen-reader spot check of headings and landmarks.
- **Rule:** fix accessibility bugs only. No redesign of built sections.
- **Agent:** tester (audit), ui-designer (fixes), tester again.

### [x] 7.5 Full security run
- **Result (22 Dec):** npm audit 0/0/0; production headers, cookies and errors correct; history secret scan clean; low findings (per-email login lockout, demo stock can be emptied by scripted orders, product answers include a database `id`) and info items go to the 7.6 report for the owner.
- **Goal:** every backend test passes. `npm audit` runs in `frontend/`, `backend/` and `scripts/`. High and critical problems are fixed without bumping the pinned `three` or React; anything that cannot be fixed is explained.
- **More checks:**
  - `attacks.test.js` covers the new admin routes (orders, users, audit) and a role sent in any body.
  - Headers are checked on a running server.
  - The `SECURITY.md` test count and the "Not covered yet" line are brought up to date.
- **Agent:** coder, then tester.

### [x] 7.6 OWASP Top 10 audit (report only), then WAIT  ← owner answered "approve recommended" (22 Dec)
- **Result (OWASP 2025):** 0 Critical, 0 High, 1 Medium, 8 Low, 9 Info; every fix ₹0.
  - Medium K-01: one account can empty all stock (cap open orders at 3 per account, 10 pairs per order).
  - Low: K-02 per-email login lockout (keep, document, private admin email); K-03 "use made-up details" notes at checkout and signup; K-04 product answers include the database `id`; K-05 deeply nested JSON gives 500 (answer 400); K-06 refresh racing a password change can survive it; K-07 no log lines for security events; K-08 scripted signups (accept); K-09 weak-password list has 10 entries.
  - Info: K-10 admin search can rebuild a masked email (accept); K-11 logins renew forever (cap 30 days); K-12 add Cross-Origin-Opener-Policy, check CSP live; K-13 NODE_ENV on Render; K-14 Atlas 0.0.0.0/0 needs a strong password, tidy SECURITY.md text; K-15 Dependabot and 2FA after the push; K-16 tests before every push; K-17 commit email becomes public (decided at 8.5); K-18 uploads keep photo metadata.
  - Recommended to approve: K-01, K-02, K-03, K-04, K-05, K-06, K-07, K-09, K-11, K-12 header. Docs items go into SECURITY.md and DEPLOY.md anyway.
- **Goal:** the reviewer audits the whole app against the latest OWASP Top 10, list by list (access control, misconfiguration, supply chain, cryptography, injection, insecure design, authentication, integrity, logging and alerting, error handling).
- **Output:** a list of issues sorted by severity, each with the file, the line, the risk in plain words and the suggested fix.
- Nothing is changed in this step.
- **OWNER APPROVES** which fixes to make (a choice point in `CLAUDE.md`).
- **Agent:** reviewer.

### [x] 7.7 OWASP fixes (only the ones the owner approved)
- Done 22–23 Dec: K-01, K-02 (documented), K-03, K-04, K-05, K-06, K-07, K-09, K-11, K-12 COOP; K-08 and K-10 accepted in SECURITY.md; K-13 to K-16, K-18 in SECURITY.md and DEPLOY.md; K-17 at 8.5.
- **Goal:** each approved fix gets a test and a `SECURITY.md` row. One commit, or one per group if there are many.
- **Agent:** coder, then tester. Phase 7 ends with the reviewer over all Phase 7 changes and "Cost check: ₹0".
- Optional, owner's choice: a 5-minute real-phone check with `npm run phone` (AR, touch, smoothness). Steps 1.7, 2.6 and 3.7 were never tried on a real phone, and Playwright cannot test AR or real smoothness.

### [x] 7.7b Crafted cookies (found by the 7.7 tester)
- Done: a `j:` cookie no longer causes a 500; non-string cookies count as missing. 130 tests.

### [x] 7.8 Phase 7 review fixes
- The reviewer found no MUST FIX; its 2 SHOULD FIX and 4 NICE items were all fixed: same-key checkout retry returns its order even if the first request commits mid-way (race test), the account email refused as a new password, a wrong current password logged with a masked email, short passwords get the length message, the bag explains the 10-pair cap and stops checkout above it, the crash page links home.
- Tester PASS: 131 tests, build, bag at 11 and 10 pairs (guest and member), crash page triggered and its link works, axe on /bag clean. One small follow-up from the test was fixed before the commit: the checkout button remounts when it crosses the cap (its magnetic effect bound to the old element) and the disabled button points to the note with `aria-describedby`.

---

## Phase 8: ship

### [x] 8.1 README and SECURITY.md
- Final pass in 8.7: remove 'Review fixes for designs and the wishlist' and the OWASP fixes from the README status once merged; retake `phones.webp` (third phone caught mid-transition) and `admin-dashboard.webp` (tidier demo data over several days); SECURITY.md still says 'The full OWASP Top 10 audit is step 7.6'.
- **Owner's reminder (zero cost is the main goal):** the README gets a clear "₹0 cost checklist" section: only free tiers that need no card, never add a card anywhere, what each service's free plan is.
- **Goal:** a `README.md` for recruiters:
  - What KADAM is, with the demo notice.
  - Screenshots from the existing review images.
  - Features and the techniques behind them.
  - The stack.
  - How to run the frontend, the backend, the tests and the scripts.
  - Credits: "Shoe model © 2021 Shopify, CC BY 4.0, modified.", the two Sketchfab models (CC BY 4.0), fonts (OFL).
  - Cost: ₹0.
- `SECURITY.md` gets its final pass.
- **Agent:** coder (writing), reviewer (checks every claim is true).

### [x] 8.2 Deployment files (nothing is deployed)
- [x] 8.2b guard test for vercel.json (Vercel docs Oct 2026 allow routes with rewrites/headers; checked)
- **Goal:** `frontend/vercel.json`, which:
  - Rewrites `/api/*` to the Render address (a placeholder until the owner has one), so login cookies stay first-party.
  - Sends every other path to the page (SPA fallback).
  - Sets a strict CSP: `wasm-unsafe-eval` for the model decoder, `img-src` including `https://res.cloudinary.com`, self-hosted fonts.
  - Sets security headers.
  - Sets long cache times for `/models`, `/products`, `/looks`, `/story` and hashed assets.
- **Also:**
  - The og:image, og:url and canonical tags get the full site address from one build-time setting (for example `VITE_SITE_URL`, public and not a secret). Social sites cannot read `/social.png` without it.
  - Check the backend's production settings: `FRONTEND_ORIGIN`, `TRUST_PROXY` for the Vercel to Render hop, `__Host-` cookie names, a Node version in `engines`, and the health check path.
  - **Direct calls to Render** (found while drafting DEPLOY.md): the Render address is public, so a caller can skip Vercel and send a fake `X-Forwarded-For`. A `TRUST_PROXY` value that is right for the Vercel path could then let them change the IP the rate limits see. Decide a safe design, for example a shared secret header that Vercel adds and the API requires in production. A secret in `vercel.json` would be public, so check what Vercel rewrites can do for free, and keep per-email and per-account limits as the main guard. Add a test.
  - Confirm `bcrypt` installs on Render with install scripts blocked (it should use its bundled prebuilt binary).
  - Add `.claude/worktrees/` to `.gitignore`. Agent worktrees live there and show as untracked folders on main.
- **Checks:** build; `vercel.json` checked with a local test of the CSP on `npm run preview` (no Vercel account needed); backend tests.
- **Agent:** coder, then tester.

### [x] 8.3 Cost checklist
- Numbering: docs/PLAN.md section 10 numbers these steps differently; this PLAN.md's numbers are the ones used in commits.
- **Goal:** a short section in the README (or `docs/DEPLOY.md`). For each service (Vercel Hobby, Render free, MongoDB Atlas M0, Cloudinary free, GitHub) it gives the free limit, what happens at the limit, and the rule.
- The rules, in bold: **never add a card** (Render bills extra bandwidth only with a card); choose Free/M0 only; Vercel Hobby is non-commercial.
- **Agent:** coder.

### [x] 8.4 Secret scan and audit before pushing
- **Done 23 Dec, PASS:** whole history (76 commits) and tracked files searched for keys, tokens, passwords and connection strings: none real. No forbidden path ever committed; all ignored. `.env.example` files dummies only. `npm audit` 0/0/0. No file over 5 MB (largest 2.4 MB). Credits in README and footer; font OFL texts committed. `.impeccable/surfaces/` committed, its mocks/questions/review ignored (question 3 answered). gitleaks not used (not installed). Open for 8.5: every commit's author email is a personal address (K-17); no LICENSE file yet.
- **Goal:**
  - Confirm `.env`, `reference/`, `backend/.data/`, `.playwright-mcp/` and `scripts/model/.source/` are ignored and were **never** committed (check the whole history, not just today's files).
  - Scan every committed file and the history for keys, passwords, tokens and connection strings.
  - Confirm `.env.example` holds only dummies.
  - Run `npm audit` again.
  - Decide what to do with the untracked `.impeccable/` folder (see question 3).
- **Tool:** git commands and pattern searches. A free scanner such as gitleaks only after a cost and safety check, and only if the owner agrees.
- **Agent:** coder (scan), reviewer (second look).

### [ ] 8.5 Push to a new public GitHub repo "kadam": WAIT for approval
- **Before asking:** show the scan result. Remind the owner that **the email address in every commit becomes public** once the repo is public. He can keep it, or switch to GitHub's private "noreply" address. Switching for old commits means rewriting the history, which is a destructive step that needs his separate OK.
- **Only after the owner says yes:** create the repo with `gh repo create kadam --public` (gh is already logged in on this computer), add it as `origin`, push `main`. No deploy.
- **Agent:** orchestrator runs git, after the owner's OK.

### [x] 8.6 Deployment guide for the owner (`docs/DEPLOY.md`)
- **Owner's reminder:** only Atlas M0, Render free (never add a card: with one, extra bandwidth is billed), Vercel Hobby (non-commercial) and Cloudinary free. At EVERY place where a site might ask for a card, a clear warning "Stop and pick the free option.", and a general note "If you see a payment screen, stop."
- **Goal:** a step-by-step guide the owner follows himself. Claude never signs up, never deploys, never enters payment details.
  1. **MongoDB Atlas (M0 free, no card):**
     - A cluster.
     - A database user with **readWrite on the `kadam` database only**.
     - Network access: Render's free plan has no fixed outgoing address, so Atlas needs `0.0.0.0/0`. The guide explains why that is acceptable here (strong generated password, readWrite-only user) and what it risks.
     - Copy the connection string into Render only.
  2. **Cloudinary (free, no card):** copy the cloud name, API key and secret into Render only (never into a `VITE_` variable).
  3. **Render (free web service, NO card):**
     - Root `backend`, build `npm install`, start `npm start`, health check `/health`.
     - Every environment variable listed (`NODE_ENV`, `MONGODB_URI`, `JWT_SECRET` (how to make one), `FRONTEND_ORIGIN`, `TRUST_PROXY`, `CLOUDINARY_*`).
     - Run `npm run seed` and `npm run create-admin` once against Atlas from his own computer.
     - The note that the server sleeps after 15 minutes.
  4. **Vercel (Hobby, non-commercial):**
     - Root `frontend`.
     - Put the Render address into `vercel.json`'s rewrite.
     - Set `VITE_SITE_URL` to the Vercel address and rebuild, so og:image works.
  5. **After it is live:**
     - A smoke test checklist: signup, login, bag, demo order, admin, AR link, share link.
     - Lighthouse on the live site.
     - Check that rate limits see the real visitor address.
     - Check that cookies work through the rewrite.
- Use the 8.2 notes: two secrets (JWT_SECRET, ORIGIN_SECRET) from `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`; Render free: root backend, build `npm ci --omit=dev`, start `npm start`, health path /health, vars NODE_ENV, MONGODB_URI, FRONTEND_ORIGIN, TRUST_PROXY=1, JWT_SECRET, ORIGIN_SECRET, all or none of CLOUDINARY_*; replace `<your-render-service>` in vercel.json; Vercel Hobby: root frontend, vars ORIGIN_SECRET and VITE_SITE_URL; after-deploy checks (Render /health 200 and /api/health 403; site /api/health 200; X-Real-IP rate-limit check); drop the draft's NODE_VERSION note; if Vercel asks for a card, stop.
- **Agent:** coder (writing), reviewer (checks every step against today's free plans and that no step asks for a card).
- Unverified until the owner deploys: exact menu names, Vercel's Sensitive/Secret env type with the header transform, Render passing X-Real-IP, bcrypt install on Render.

### [ ] 8.7 Final review and report
- **8.7a done 23 Dec (before the push, does not depend on it):** the reviewer read all changes since 6.3: no security hole or data-loss bug. MUST FIX were stale public docs (README status, SECURITY.md test count). Fixed with 5 small items: upload 503 shows its message instead of "waking" (api.js), "Order cancelled." on a cancelled confirmation, no GSAP warning on an empty checkout, distinct saved-design labels, admin chart covers the whole oldest Indian day (with a test). Tester PASS, 131 tests. Open notes 3, 4, 6, 7 accepted (390 px wrap by design, CORS preflight carries no data, narrow suspension race, THREE.Clock warning comes from R3F). The new stats test guards 18.5 of 24 hours (not between 00:00 and 05:30 IST); fine for now.
- **8.7b done:** `phones.webp` and `admin-dashboard.webp` retaken (8853434); the dashboard revenue figure overflowed its column from ₹1 lakh, fixed with container units (checked 320 to 1920 px up to ₹99,99,999). LEARNING entry for 8.7b goes in with the final 8.7 docs.
- **Still to do after the owner's 8.5 answer:** README licence and live address; final report.
- The reviewer goes over all changes since 6.3. Every MUST FIX is fixed and tested.
- `CLAUDE.md` Progress is complete.
- The owner gets the final summary: what was built, what was tested, what is left, and the exact commands.
- "Cost check: ₹0 ✅".

### Later (not planned in detail)
- The redesign pass of the sections built before the design skills were added. `CLAUDE.md` plans it for after the site is complete, and the owner decides when.

---

## Owner's answers (December 2026)

1. Step 6.6: yes, build saved designs, the share page and the wishlist screens. Simple, reuse built components, nanoid 21+, no user data on the shared page.
2. Cancel rule approved: only while placed or packed, pairs go back to stock, status never goes back. Also: cancel is idempotent (stock comes back once), the restock is atomic, a customer can cancel only their own order, an admin any order.
3. `.impeccable/`: commit the design briefs; screenshots, mocks and logs are in `.gitignore`.
4. At the push (8.5): use GitHub's noreply email.
5. Admin orders API: only admins; any other logged-in user gets 403.
6. New way of working: see "How every step runs" (no waiting for "next" inside a phase; `LEARNING.md` after each step).

The fixed choice points stay: the OWASP fixes (7.6) and the GitHub push (8.5).
