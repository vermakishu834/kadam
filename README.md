# KADAM

**KADAM turns one step into momentum.** "Kadam" means "step" in Hindi.

A motion-graphics 3D shoe store for an invented Indian footwear brand. A B.Sc. IT portfolio project: brand, 3D, motion, shop, backend and back office.

> Demo project for portfolio purposes. Not a real store. No real orders or payments.

**Live site:** https://kadam-black.vercel.app

The free backend sleeps after 15 minutes without visitors; the first call can take about a minute while it wakes (the site shows a small notice).

## Screenshots

![Home hero: the 3D shoe climbs stairs beside a Hindi headline](docs/screenshots/home-hero.webp)

| Night scroll story | Shop |
|---|---|
| ![Night story with callouts attached to the shoe](docs/screenshots/night-story.webp) | ![Shop grid that starts as a staircase](docs/screenshots/shop.webp) |
| **Product page and viewer** | **Split-seam customizer** |
| ![Product page with the 3D viewer and hotspots](docs/screenshots/product-viewer.webp) | ![The original on the left of a draggable seam, your colours on the right](docs/screenshots/customizer.webp) |
| **Lookbook** | **Back office** (demo data) |
| ![Lookbook travelling sideways through one day](docs/screenshots/lookbook.webp) | ![Admin dashboard with demo figures and a 14-day chart](docs/screenshots/admin-dashboard.webp) |

![Three phone screens: home, customizer and night story](docs/screenshots/phones.webp)

## Features

### 3D and motion

- **One shared 3D stage.** One React Three Fiber canvas serves the whole site. A custom shader recolours the shoe part by part. Three models: sneaker, Chelsea boot and loafer.
- **Scroll story.** The hero, a night camera flight with callouts, the colour switcher and a climb over the 3D word KADAM share one pinned, scrubbed GSAP ScrollTrigger timeline.
- **Product viewer.** Drag with inertia (GSAP Draggable), five views, zoom and arrow keys.
- **Hotspots.** Six markers stay on the turning shoe and fade out behind it.
- **AR.** "See it on your floor" opens the phone's own AR app (Quick Look or Scene Viewer) with baked `.usdz` and `.glb` files. Computers get a QR code. Not yet tried on a real phone.
- **Split-seam customizer.** Drag a seam across the live shoe to compare your colours with the original. One shader draws both. Raycasting picks the part you click.
- **Lookbook.** One day in four looks. A pinned, scrubbed and draggable sideways track on screens wide and tall enough; elsewhere the looks stack. Its pictures are rendered from the project's own 3D models.
- **Around the pages.** Lenis smooth scrolling, a stair-shaped page transition, shop cards that open into their product page, a filter that rearranges with GSAP Flip, a WebGL ripple on hover, and Motion for panels that mount and unmount.
- **Reduced motion.** Simple fades and a still shoe. No content is removed.

### Shop

- Sixteen shoes in three types (eight sneakers, four boots, four loafers).
- Guest bag in the browser, merged into the account at login.
- Demo checkout with an idempotency key: a double click makes one order. No payment of any kind.
- Orders, with cancel while placed or packed.
- Size guide with a measuring tape.
- Saved designs, share links and a wishlist.

### Back office (`/admin`)

- Dashboard with demo revenue, a 14-day chart, best sellers and low stock.
- Edit shoes, stock and pictures. Uploads are checked by their bytes.
- Orders move one step at a time. Cancel restocks in the same transaction.
- Customers: masked emails, suspend and reactivate.
- Audit log of every admin change.

## Stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, three.js, React Three Fiber, drei, GSAP, Lenis, Motion, Zustand, React Router. JavaScript. |
| Backend | Node 24, Express 5, MongoDB with Mongoose, zod, JSON Web Tokens, bcrypt, helmet, multer |
| Asset tools | glTF-Transform, meshoptimizer, sharp, puppeteer-core |

Pins that matter: `three` 0.183.2 (`warmUp.js` uses its private parts) and React below 19.4 (React Three Fiber). Do not bump them casually.

## Security

- Logins in httpOnly, SameSite=Strict cookies. Short access token, rotating refresh token, reuse detection.
- Passwords hashed with bcrypt.
- A CSRF token on every change.
- Strict zod schema on every request. The server works out all prices and totals.
- Rate limits on login, signup, search, checkout and more.
- The admin role is checked against the database on every admin request.
- Content Security Policy on the API and the site.
- In production the API (all but `/health`) accepts requests only with a secret header that Vercel adds.
- Tests that attack the whole app.

The full list, with tests, known limits and the current test count, is in [SECURITY.md](SECURITY.md).

## Cost: ₹0 checklist

Only free tiers that need no card. **If any site asks for a card, stop.**

Tick each one at signup.

- [ ] **MongoDB Atlas:** the M0 free cluster.
- [ ] **Render:** the free web service. Never add a card: with one, extra bandwidth is billed. The free server sleeps when idle.
- [ ] **Vercel:** the Hobby plan. Non-commercial use only.
- [ ] **Cloudinary:** the free plan, for admin picture uploads.
- [x] No paid, AI or LLM APIs.
- [x] Fonts, models and decoders are self-hosted.

GitHub is free too: a public repository on GitHub Free.

Providers can change their plans. Check each one at signup. The limits of each free plan, and what happens when you reach one, are in [the cost checklist](docs/DEPLOY.md#cost-checklist).

## Run locally

You need Node 24.

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

Backend, in a second terminal (needed for accounts, bag, checkout, orders and the back office):

```bash
cd backend
npm install
npm run dev
```

It listens on http://localhost:4000. The frontend passes `/api` to it.

No database setup is needed. With `MONGODB_URI` empty, development starts a private MongoDB (port 27027, data in `backend/.data/`). On Windows it uses an installed MongoDB if there is one. Otherwise the official build is downloaded once (free). An empty database gets the catalogue by itself.

### Settings

Settings are optional in development. To change them, copy `backend/.env.example` to `backend/.env`. Never commit `.env`. Leave `ORIGIN_SECRET` empty locally, or requests through the Vite proxy get 403.

### Admin account

There is no admin signup and no default password.

1. In `backend/.env`, set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (16 or more random characters).
2. Run `cd backend && npm run create-admin`.
3. Remove `ADMIN_PASSWORD` from `.env`.

### Other commands

| Command | What it does |
|---|---|
| `cd backend && npm test` | API and security tests, on a throwaway database |
| `cd backend && npm run seed` | Fills the database from the catalogue (keeps stock, overwrites admin edits to texts and prices) |
| `cd frontend && npm run build` | Production build |
| `cd frontend && npm run phone` | Builds and serves the site to a phone on the same Wi-Fi. Open the "Network" address |

The scripts that rebuild models, pictures, logo and fonts are in [`scripts/package.json`](scripts/package.json). Their results are already in the repository.

## Deployment

Live at https://kadam-black.vercel.app. ₹0: only free packages and free tiers that need no card. To put your own copy online, follow the [deployment guide](docs/DEPLOY.md).

## Credits

- Shoe model © 2021 Shopify, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modified.
- [Chelsea Boots Lowpoly](https://sketchfab.com/3d-models/chelsea-boots-lowpoly-4a0b039dfd8b4cee9da09dd893d5fae1) by MalahovaVladislava, CC BY 4.0, modified.
- [Leather women's shoes](https://sketchfab.com/3d-models/leather-womens-shoes-31083c251dde4921b4ba2196698df4b0) by SUSUSUBE, CC BY 4.0, modified.
- Anek and Figtree fonts, SIL Open Font License.

## Project status

**Done:** brand, 3D and motion pages, shop, customizer, lookbook, accounts, bag, demo checkout, back office with audit log, a designed 404 page, security tests (131), the OWASP Top 10 review and its fixes, an accessibility pass, a speed check, deployment files and [guide](docs/DEPLOY.md).

**Accessibility:** the target is WCAG 2.2 AA. Checked so far: axe-core found 0 violations on 7 pages at desktop and phone size, plus keyboard checks. This is not a full conformance audit.

**Speed** (Lighthouse, measured on a busy development machine): most pages score 76-96 on phone and 98-100 on desktop. The 3D home page is lower: 62-68 on phone, 81-88 on desktop.

**Deployed** (December 2026) at ₹0: Vercel Hobby (site), Render free (backend, Singapore), MongoDB Atlas M0 (database). The 3D models were checked loading on laptop and phone sizes.

**Still to do:** a test on a real phone. See [PLAN.md](PLAN.md).

[LEARNING.md](LEARNING.md) holds explanations and interview questions for the steps.

## Licence

[MIT](LICENSE) for the project's own code. The 3D models (CC BY 4.0) and the fonts (SIL Open Font License) keep their own licences; see Credits.
