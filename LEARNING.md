# What I learned building KADAM

One entry per step, written right after the step is committed: what was built, how it works, how to run it, and two interview questions with short answers. The earlier steps (0.1 to 6.3) are summarised in the Progress list of `CLAUDE.md` and in `SECURITY.md`.

## 6.4a Admin orders API

- Built: admins can list, search and open every order, and move it placed > packed > shipped > delivered.
- Customers can cancel their own order; admins can cancel any order, only while placed or packed.
- One function, `services/orderStatus.js`, holds the rules for both.
- Status change and restock run in one transaction: both happen or neither does.
- The update only matches the status that was just read, so a late click cannot overwrite a newer one.
- Cancelling a cancelled order answers 200 and puts nothing back (idempotent).
- Non-admins get 403 on order routes; emails are shown masked.
- Run: `cd backend && npm test`.

### Interview questions

1. **Why can't a double cancel restock twice?** The status change and the stock increase are in one transaction. The second request hits a write conflict or finds the order already cancelled; on retry it sees "cancelled" and changes nothing.
2. **403 or 404 for a non-admin?** 403 says "you are logged in but not allowed" and is clear to developers. 404 hides that the address exists. Here the order routes use 403 (owner's choice) and the older admin routes use 404.

## 6.3b Stock edits that cannot overwrite newer stock

- Bug: the shoe form saved the stock of every size, as it was when the form opened.
- A checkout or cancel made in between was silently undone ("lost update").
- Fix: the form sends only the sizes you changed, each with the old number (`was`).
- The database changes them only if each one still equals `was`. This is called compare-and-set.
- It is also called optimistic concurrency: no locking, just check at the moment of saving.
- Check and write are one update, so nothing can slip in between them.
- If a number moved, nothing is saved: the server answers 409 (conflict) with today's stock.
- The form shows the new numbers and keeps your other typing.
- Run: `cd backend && npm test`.

### Interview questions

1. **Why not read the stock, compare in JavaScript, then save?** A checkout can happen between the read and the save. Putting the old value in the update's filter makes the database do both as one step.
2. **Optimistic or pessimistic locking?** Pessimistic locks the record while someone edits it. Optimistic lets everyone edit and refuses a save made from old data. It suits web forms, which can stay open for hours.

## 6.4b Admin orders pages

- Built: a list of all demo orders for admins, a page for one order, and a Cancel button for customers.
- The filter, search and page number are kept in the address, so Back and reload keep them.
- To move an order you press the next stair. The server allows only one step forward.
- Cancel opens a native `<dialog>`, which keeps the keyboard inside and closes on Escape.
- If someone else changed the order first, the server answers 409 and the page reads it again.
- Cancelling puts the pairs back in stock, and the number on the page rolls up.
- Motion: GSAP hops the step mark; CSS opens the dialog from the button you pressed.
- Run: `cd backend && npm run dev`, then `cd frontend && npm run dev`, log in as admin, open /admin/orders.

### Interview questions

1. **Why use a native `<dialog>` with `showModal()`?** It gives a focus trap, Escape to close and a top layer without extra code or libraries.
2. **The page only shows the next stair as a button. Why must the server still check the move?** Anyone can send a request without the page, and the order may have changed since it loaded. The server is the real guard.

## 6.4c Admin customers

- Built: a Customers page where an admin can see accounts, search them, and suspend or reactivate one.
- The server sends masked emails (`as***@example.com`), so a screenshot gives nobody away.
- The only thing the API can change is `status`. No request can make someone an admin.
- Suspending also ends every login of that user, so they are out at once on every device.
- Admin accounts cannot be suspended, so one admin cannot lock out another.
- A badly written address or search answers 400 (your mistake), never 500 (server broke).
- The page keeps the filter, search and page number in the address, like the orders page.
- After a change the row updates in place and the keyboard focus goes to the message.
- Run: `cd backend && npm run dev`, then `cd frontend && npm run dev`, log in as admin, open /admin/users.

### Interview questions

1. **Why must suspending end sessions in the database and not only set a flag?** Login tokens already given out stay usable until something rejects them. Ending the sessions stops them, and old logins stay dead even after reactivating.
2. **Why should bad input answer 400 and not 500?** 400 says the request was wrong, 500 says the server failed. If junk input can cause 500s, anyone can fill the logs with errors and hide real bugs.

## 6.5 Audit log

- Built: a record of every admin change, and a page at /admin/audit to read it.
- A row says who (masked email), what, on which shoe, order or account, and the value before and after.
- The change and its row are saved in one transaction: both happen, or neither does.
- The app only adds rows. There is no route to edit or delete one, and the model refuses it too.
- Passwords, tokens and full emails are never written into the log.
- The page filters by kind and keeps the filter and page number in the address.
- Motion: GSAP fades the rows up once; CSS tints a row and moves its arrow under the pointer.
- Run: `cd backend && npm run dev`, then `cd frontend && npm run dev`, log in as admin, open /admin/audit.

### Interview questions

1. **Why write the audit row in the same transaction as the change?** If they were saved separately, a crash between the two could leave a change with no record, or a record of a change that never happened.
2. **What does "append-only" mean here, and what are its limits?** The app can add rows but has no way to change or delete them. It does not stop someone who holds the database password; that needs database permissions or a copy of the log kept elsewhere.

## 7.2 ScrollTrigger and reduced motion

- We fixed a crash on the /brand page that happened when reduced motion was switched on or off while scrolled down.
- `gsap.matchMedia` removes and rebuilds animations when that setting changes.
- Four tiles had triggers with `once: true`, which delete themselves after playing.
- During the rebuild they were already scrolled past, so they deleted themselves while GSAP was still looping over its list of triggers, and the loop read an item that was gone.
- The fix: remove `once: true`. A timeline still plays only once by default. The same change was made on the shop, the lookbook and the brand lab.
- Run: `cd frontend && npm run dev`, open /brand, scroll down, switch "Emulate prefers-reduced-motion" in DevTools (Rendering tab) and watch the console.

### Interview questions

1. **What does `gsap.matchMedia()` do?** It runs animation code only while a media query matches, and undoes it when the query stops matching.
2. **Why can removing items from a list while looping over it cause a bug?** The positions shift, so the loop can skip items or read past the end and get `undefined`.

## 7.1 Designed 404 page

- We made a page for addresses that do not exist. In the router, the path `*` means "anything else", so it goes last.
- The page shows a staircase with one stair missing. The logo's step mark walks up, falls in the gap and climbs back.
- A button puts the stair back, and the mark hops to the top.
- The hop looks like a curve because one box moves sideways while a box inside it moves up and down.
- Scrolling pulls the two words of the headline apart. With reduced motion nothing travels: things only fade or change at once.
- We also added an `errorElement`: if a page crashes, the visitor sees "Something broke." and a Reload button.
- Run: `cd frontend && npm run dev`, then open http://localhost:5173/nope

### Interview questions

1. **How does React Router show a page for an unknown address?** A route with `path: '*'` matches whatever no other route matched. It sits inside the shell, so the page transition still works.
2. **Why does the crash page use no animation library or shared components?** It appears when something has already broken. The fewer things it depends on, the less likely it is to break too.

## 6.7 Phase 6 review fixes

- A review found small bugs in the back office, and we fixed them.
- Saving a shoe now sends only what you changed, so an old tab cannot undo newer changes.
- Short emails keep at least one letter hidden.
- Checkout asks again, inside its transaction, whether the account is still active.
- Order dates show Indian time wherever you open the site from.
- If a move's answer is lost, the page reads the order and sees that it worked.
- The confirm box stays open while saving, even if you press Escape twice.
- Run: `cd backend && npm test`, then `npm run dev` in `backend` and `frontend`, and open /admin.

### Interview questions

1. **Why send only the changed fields in a PATCH?** Sending everything writes old values back over newer ones. Sending only changes leaves the other fields alone.
2. **Why check the account again during checkout?** The login was checked when the request arrived, and an admin may suspend the account before the order is saved.

## 6.6 Saved designs, share links and wishlist
The customizer now has "Save design". A member's colours are stored as a short code in their account.
Each saved design has a share link, /d/ followed by 21 random characters.
Opening the link asks the server for the shoe and the code only, then opens the customizer with them.
The /login page lists your designs (open, copy, rename, delete) and your wishlist.
The heart on a product page changes at once and goes back if the server says no (optimistic update).
If the browser cannot use the clipboard, the link is shown selected so you can copy it yourself.
Guests are sent to log in and brought back with ?next=.
Run: cd backend && npm run dev, then cd frontend && npm run dev, and open /customize/kesar.

### Interview questions
1. What is an optimistic update, and what can go wrong? The screen changes before the server answers. If the request fails or answers arrive out of order it can show the wrong thing, so I send requests one after another and fall back to the server's last answer.
2. Why is a share link safe without a login? The id is 21 random characters, too many to guess, lookups are rate-limited, and the answer holds only the shoe and colour code. Deleting the design ends the link.

## 8.2 Deployment files
We wrote the settings the hosts will read; nothing is online yet.
`vercel.json` passes `/api` to Render, so the browser sees one site and strict cookies work.
Every other address gets `index.html`, and React shows the right page.
A Content Security Policy tells the browser which files it may load, so injected scripts are blocked.
Files with a hash in their name are cached for a year, because a change gives them a new name.
Render's address is public, so Vercel adds a secret header and the API refuses calls without it.
The build writes the full address of the share picture from `VITE_SITE_URL`.
Run it: `cd frontend && npm run build`, and `cd backend && npm test`.

### Interview questions
1. Why not call Render straight from the browser? It is a different site, so SameSite=Strict cookies would not be sent. A rewrite keeps everything first-party.
2. Why can't the API just trust `X-Forwarded-For`? Any caller can write that header. Trust it only when you know who added it, here proven by the secret.

## 8.2b A test that guards vercel.json
A small test reads `frontend/vercel.json` and checks the parts that must never break.
It checks that the secret header gets its value from `$ORIGIN_SECRET`, so no secret is ever written in the file.
It checks that the header name is the one the backend expects.
It checks that the page fallback skips the asset folders, so models and pictures are never answered with HTML.
It checks the security policy still blocks inline scripts and other sites framing the page.
Vercel's docs say `routes` may sit next to `rewrites` and `headers`, so the file keeps that shape.
Run it: `cd backend && npm test`.

### Interview questions
1. Why test a config file? A typo there breaks the live site, and no other test would notice. A test makes the mistake fail on your computer first.
2. Why keep secrets as `$ORIGIN_SECRET` in vercel.json? The file is public in the repo; the host fills in the value from its private settings at request time.

## 7.5 Security run
We ran every security check we have, without changing how the app works.
`npm audit` compares our packages with a public list of known holes: 0 found in all three folders.
The server was started in production mode inside a test to read its real headers and cookies.
Every git commit ever made was searched for passwords and keys: none were found.
New attack tests prove customers and guests cannot use the admin routes, and that a role sent in a request is ignored.
SECURITY.md now says honestly which protections are still checked by hand.
Run it: `cd backend && npm test`, and `npm audit` in backend, frontend and scripts.

### Interview questions
1. What does `npm audit` check, and what does it miss? It checks installed package versions against known advisories. It cannot find bugs in our own code or holes nobody has reported yet.
2. Why search the whole git history for secrets, not just the current files? A secret deleted later is still in old commits, and anyone who clones the repo can read it.

## 8.1 README

- Built: the project's front page, `README.md`, with screenshots.
- It answers a recruiter fast: what it is, how it looks, what is hard about it.
- It says clearly that this is a demo: no real orders or payments.
- Screenshots come from the production build in a headless browser.
- They are saved as WebP so the page loads quickly.
- It has a ₹0 checklist: if any site asks for a card, stop.
- Credits are there because CC BY 4.0 requires them.
- It has no fixed test count, so it does not go stale.
- Run: open `README.md` on GitHub or in a Markdown preview.

### Interview questions

1. **What belongs at the top of a portfolio README?** One line on what it is, an honest note that it is a demo, a live link and pictures. Readers decide in seconds.
2. **Why credit the 3D models?** CC BY 4.0 lets you use and change them only if you name the author and the licence, and say that you changed them.

## 6.8 Review fixes for designs and wishlist
A review found small problems, and this step fixed them.
A leftover GSAP transform made a row the "home" of the absolute Saved card; clearProps removes it.
Each "Copy link" button now tells screen readers which design it copies.
Errors now appear next to the thing that failed, with the server's own message.
An expired login now shows the login form, and deleting an already deleted design just works.
A late server answer no longer pulls you back to a page you have left.
Two new tests prove a wishlist is private and needs the CSRF token.
Run: npm test in backend, then npm run dev in backend and frontend.

### Interview questions
1. Why can a transform change where an absolute element sits?
An element with any transform, even a zero one, becomes the containing block for its absolute children.
2. Why is deleting something that is already gone treated as success?
The user wanted it gone, and it is. The result is the same, so an error would only confuse.

## 8.6 Deployment guide

I wrote `docs/DEPLOY.md`, the steps to put KADAM online for ₹0.
The database goes on MongoDB Atlas, the server on Render, the website on Vercel.
Cloudinary is optional and stores uploaded pictures.
Secrets are typed into each service's settings, never into git.
The website passes `/api` calls on to the server, so login cookies stay on one site.
After deploying, you check status codes, security headers and the rate limit.
Never enter a card. If a payment screen appears, stop.
To use it: follow the guide from top to bottom.

### Interview questions

1. **Why does the server refuse requests that skip Vercel?**
   Its address is public. Vercel adds a secret header, so the server knows the request came through the site and can trust the visitor's IP address.

2. **Why does Atlas allow every IP address here, and what protects the data?**
   Render's free plan has no fixed IP. A long random password and a user limited to reading and writing one database protect it. A real store would restrict the network too.

## 7.7 OWASP fixes
We fixed what the security audit found, after the owner chose which fixes to make.
One account can now keep only 3 open orders of up to 10 pairs, so it cannot empty the shop.
Very deep JSON is refused with a 400 instead of crashing the check.
A refresh can no longer keep a login alive after logout, and every login ends after 30 days.
Failed logins and other warning signs are written to the log, without secrets.
Easy passwords such as 11111111 or abcdefgh are refused.
Run it: `cd backend && npm test`.

### Interview questions
**Q: What is a race condition, and where did you fix one?**
A: Two actions overlap and the result depends on their order. A token refresh could save a new session just after logout had revoked the old ones, so the refresh now checks for an "ended" mark after saving.

**Q: Why should a security log not contain request bodies?**
A: They hold passwords and personal data, so the log itself would become a leak. We log the event, time, route, address and a masked email.

## 7.7b Crafted cookies
A tester found that a cookie written like `j:{}` made the server answer 500.
The cookie reader turns such values into objects, and our token code expected text.
Now the server only accepts auth cookies that are plain text; anything else counts as no cookie.
Run it: `cd backend && npm test`.

### Interview questions
1. Why is a 500 on bad input a security issue? It shows the attacker found an unhandled path, fills the logs, and can hide real errors; bad input should get a 4xx.
2. Why validate cookies if the browser sets them? Anyone can send any cookie with a script or curl; cookies are user input like a form field.

## 8.3 Cost checklist
We listed every online service the site uses and its free limits.
For each one we wrote what happens at the limit: paused, slowed, disabled or billed.
The numbers come from the providers' own pages, checked on 23 December 2026.
The main rule is to never add a card: Render bills extra data and build minutes only when it has one.
Vercel Hobby is only for non-commercial projects.
To read it: open docs/DEPLOY.md and go to "Cost checklist".

### Interview questions
**Q. How do you make sure a hosted project cannot send you a bill?**
A. Use free plans, give no card, and check what each provider does at its limit, so the worst case is a pause, not a charge.

**Q. What is a cold start on a free server, and how did you handle it?**
A. The idle server sleeps, so the next request is slow. The site wakes it when a visitor arrives and shows a small notice while a call waits.

## 7.4 Accessibility pass
We made the site easier to use with a keyboard and a screen reader (WCAG 2.2 AA).
Invisible layers that blocked clicks now let the pointer through, and the moving bands have a "Pause motion" button.
The AR popover takes focus and gives it back, and the wake-up note moves aside from the focused control.
Headings fade with opacity, so screen readers still read them.
The hotspot Tab order no longer loops, and the product header stays clickable over the fading name.
Checked with axe-core on 7 pages at desktop and phone (0 violations), by tabbing with the keyboard, and with `elementFromPoint` click tests.
See it: `cd frontend && npm run dev`, press Tab on /product/kesar, then scroll the home page to the moving bands.

### Interview questions
1. What is the difference between `opacity: 0` and `visibility: hidden` for accessibility? With opacity 0 the element stays in the accessibility tree and can still be clicked and focused; visibility hidden removes it from screen readers and the Tab order. So text fades with opacity, and faded links also get visibility hidden.
2. What does WCAG 2.1.2 "No Keyboard Trap" mean, and how did you meet it? Keyboard users must be able to move focus away from any part with Tab or Shift+Tab. The hotspot card used to send Tab back to an earlier marker forever; now focus goes on to the next control.

## 7.8 Phase 7 review fixes
Explain simply:
- If the browser repeats a checkout with the same Idempotency-Key while the first request is still finishing, the server now looks for the order by that key before reporting an error, so the visitor gets the order once, never twice.
- A new password may not be the account's own email.
- A wrong current password is written to the security log with a masked email.
- The bag explains the 10-pair limit and stops checkout above it.
- The crash page has a "Back home" link.
- How it was checked: 131 backend tests, including a race test that pauses the first request in the gap. Browser checks of the bag at 11 and 10 pairs and of the crash page.
- How to run: `cd backend && npm test`.

### Interview questions
1. What is an idempotency key and why does checkout need one? A unique id per checkout attempt. Repeating the request with the same key returns the same order, so a retry after a network drop never creates two orders.
2. How do you test a race condition? Make the gap happen on purpose with a hook that runs the second request at the exact moment between two steps, then check there is only one result.

## 7.3 Speed check (Lighthouse)
Explain simply:
- Lighthouse is Chrome's free page check for speed, accessibility, best practices and SEO. We ran it locally on the production build.
- Scores: accessibility 100 everywhere; desktop 98-100 (home 81-88); phone 76-96 (home 62-68).
- Scores change from run to run and with how busy the computer is, so we ran old and new builds in turn instead of trusting one number. No slowdown.
- LCP (Largest Contentful Paint): how long until the biggest thing on screen appears.
- TBT (Total Blocking Time): how long the page is too busy to answer a tap.
- CLS (Cumulative Layout Shift): how much things jump around while loading.
- The biggest remaining cost is the JavaScript work of the 3D home page.
- How to run: `cd frontend && npm run build && npx vite preview`, then run Lighthouse from Chrome DevTools in an incognito window.

### Interview questions
1. Why measure performance on the production build and not on the dev server? The dev server sends unbundled, unminified code with extra checks, so it is much slower and not what visitors get.
2. What is Total Blocking Time and how can you lower it? The time the main thread is busy with long tasks after the first paint, so taps wait. Lower it by splitting and lazy-loading code, doing less work at start, and spreading heavy work over frames.

## 8.4 Pre-push safety scan
Explain simply:
- Before making the repo public we searched every old commit, not just today's files, for passwords, keys and connection strings. Deleting a file later does not remove it from git history.
- We checked the ignore list and that `.env` was never committed.
- We ran `npm audit` in all three folders.
- We looked for big files and personal data.
- Result: no real secret, 0 vulnerabilities, no file over 5 MB.
- Open question for the owner: the email on every commit becomes public on push.
- How to run the basics yourself: `git log -p --all | findstr /i "password secret mongodb+srv"` and `npm audit`.

### Interview questions
1. If a secret was committed and then deleted in a later commit, is it safe? No. It stays in the history and anyone who clones can read it. Rotate (change) the secret at once, then rewrite history if needed.
2. What does .gitignore do and not do? It stops untracked files from being added. It does not remove files that are already tracked or already in history.

## 8.7a Final review fixes
Explain simply:
- A last review read every change since step 6.3 and the public docs.
- It found no security hole, but the README still said finished work was "to do", so it was rewritten to be true (recruiters read it first).
- A "not set up" upload error now shows its message instead of "waking the server".
- Also fixed: a cancelled order says so on its confirmation, no GSAP warning on an empty checkout, saved design names are distinct.
- The time-zone bug: the server counted from midnight UTC, but India is 5 h 30 min ahead, so early-morning Indian orders on the oldest day were missed.
- How it was checked: 131 tests, and browser checks with forced 503 answers.
- How to run: `cd backend && npm test`.

### Interview questions
1. Why are time zones a common source of bugs, and how do you avoid them? Servers store UTC, but people think in local days. Convert at the edges, compute day boundaries in the user's zone (here Asia/Kolkata), and test times near midnight.
2. How does your site tell a sleeping server from a real error? A sleeping free server behind the proxy gives 502, 504 or a page without our JSON error. Our own errors always carry a JSON `error` message, so those are shown to the visitor instead of waiting.

## 8.5 Push to GitHub
Explain simply:
- The code went to a new public repo: https://github.com/vermakishu834/kadam, with the MIT licence for our own code.
- Before the first push, every old commit's email was changed to GitHub's private "noreply" address, so the personal Gmail address is not public. A full backup bundle was made first.
- This is a history rewrite: every commit got a new id (hash), but the code inside is the same.
- How to check: open any commit on GitHub and add `.patch` to its address; the author line shows the noreply address.

### Interview questions
1. Why rewrite history before the first push and not after? Once something is public it can be copied or cached. Before the first push nobody has the old history, so rewriting is safe and complete.
2. What does a licence file change? Without one, all rights are reserved: people may read the code but not reuse it. MIT lets anyone reuse it as long as they keep the copyright notice.

## Deploy at ₹0
Explain simply:
- Three free services, none with a card: Vercel Hobby serves the website, Render free runs the Express server, MongoDB Atlas M0 holds the data.
- The browser only talks to Vercel. Vercel forwards `/api` calls to Render with a secret header, so cookies stay "same site" and nobody can call the server directly (it answers 403 without the secret).
- The database user can only read and write the `kadam` database. Atlas allows connections from anywhere because Render's free plan has no fixed address, so the long random password is what keeps others out.
- A push to `main` now redeploys both the site and the server.
- How it was checked: `/health` says the database is up, the API answers through Vercel, security headers are present, and a headless browser saw the 3D shoe load on laptop and phone sizes.

### Interview questions
1. Why put the API behind the same domain as the site (a rewrite) instead of calling Render directly? Login cookies are `sameSite=strict`; they are only sent to the same site. Same domain also means no CORS setup for the browser and one place for security headers.
2. The free server sleeps after 15 minutes. How does the site handle that? It knocks on `/api/health` when it opens, waits and retries safe calls while the server wakes, and shows a small notice so the visitor knows why it takes a moment.
