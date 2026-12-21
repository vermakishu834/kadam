# KADAM: Project Plan

Status: **approved**. Progress is tracked in `CLAUDE.md`.

Contents: 1 Findings that change the spec · 2 Brand brief · 3 Folder structure · 4 3D scenes and shaders · 5 Motion system and motion plan · 6 Database · 7 API · 8 Security design · 9 Cost · 10 Phases · 11 Risks

---

## 1. Findings that change the spec

I downloaded the real model and checked current package versions before planning.

### 1.1 The shoe model

| Fact | Value |
|---|---|
| File size | 7.83 MB (7,833,592 bytes) |
| Meshes / primitives | **1 mesh, 1 primitive** |
| Geometry | 13,540 vertices, 22,700 triangles (light, fine for phones) |
| Textures | 5 JPEGs at 2048×2048: normal, occlusion-roughness-metalness, and 3 base colours |
| Variants | `midnight`, `beach`, `street` (they differ only in the base colour image) |
| License | © 2021 Shopify, CC BY 4.0. The license file excludes logos and trademarks |

**Finding A: the model has no separate parts.** The sole, laces and mesh are all one object with one material, so "change the lace colour" is impossible with normal material colours.

**Fix: a region mask.** The UV layout (the shoe unfolded flat) shows clear islands per part. We make:
- a *mask* texture that says which part each pixel belongs to,
- one *neutral detail* texture (fabric weave and stitching without colour),
- a small shader addition that computes `final colour = detail × colour of this region`.

This gives unlimited colourways, smooth animated colour changes, and one texture set in place of three colour photos. Beach, Midnight and Street become presets of the same system.

**Update (step 0.2):** every part turned out to have its own UV islands, so the region is stored per vertex and no mask texture is needed. There are 9 regions: the list below, with the midsole and outsole separate, plus the eyelets.

Original estimate:

1. Mesh upper (with outer tongue)
2. Side stripes and accents
3. Laces
4. Pull tabs and tongue strap
5. Lining and insole
6. Midsole and outsole
7. Heel patch

Lace eyelets and stitching are too small to be useful separate options.

**Finding B: the model carries someone else's branding.** There is a slanted-bar emblem on the heel patch (in both the colour and normal textures) and embossed "FOAM" lettering on the sole sidewall (normal texture). We will paint both out and put the KADAM mark on the heel. CC BY allows modification, but the credit must say so: *"Shoe model © 2021 Shopify, CC BY 4.0, modified."*

### 1.2 Version and architecture conflicts

| Problem | Decision |
|---|---|
| Newest `three` is 0.187, but `@google/model-viewer` 4.4 needs `^0.183.0` | Pin `three` to **0.183.2**. Fiber, drei and postprocessing all accept it. (Step 3.7 ended up opening the phones' AR apps directly, without model-viewer; the pin stays.) |
| `@react-three/fiber` 9.8 needs React `<19.4` | Pin React to **19.3.x** |
| `express-mongo-sanitize` middleware assigns to `req.query`, which is read-only in Express 5, so it would throw | Keep the package but call its `has()` check ourselves and **reject** the request with 400. Rejecting is also safer than silently cleaning |
| `sameSite=strict` cookies are **not sent** between `*.vercel.app` and `*.onrender.com`, because they are different sites. Login would fail in production | The browser only ever talks to the Vercel domain. `vercel.json` rewrites `/api/*` to Render, so cookies are first-party. The proxy allows 120 s, enough for a cold start |
| drei loads some HDRIs, fonts and decoders from outside CDNs by default | Self-host everything. This is safer, works with a strict CSP, and removes outside dependencies |
| Many `<canvas>` elements crash phones | At most **2 WebGL contexts**: one persistent 3D canvas and one small shared canvas for card hover distortion |
| Android AR (Scene Viewer) loads a GLB from a public URL, so it cannot see live shader colours | Bake one small GLB per product colourway for AR. Needs a test on your real phone; Playwright cannot test AR |

GSAP note: it is free for this use, including SplitText, DrawSVG, MorphSVG and Flip, but its license is "no charge", not open source. It only forbids building visual animation tools that compete with Webflow. That does not affect us.

Language choice: **JavaScript (JSX)**, not TypeScript. You are already learning 3D, shaders, motion and security here.

---

## 2. Brand brief (needs your OK)

**Idea in one line:** KADAM turns one step into momentum.

**Positioning:** A modern Indian footwear label with global design standards. It speaks about movement, not heritage nostalgia.

**Personality:** confident, precise, kinetic, warm, unshowy.

**Five keywords:** Step · Momentum · Precision · Rhythm · Rooted

**Audience:** 18–32, urban India (Mumbai, Bengaluru, Delhi, Pune), design-aware and mobile-first. Second audience: recruiters and developers judging the craft.

**The logo must communicate:**
1. *A step*: a change of level or a forward move, shown through structure and not a picture of a shoe.
2. *Forward motion*: direction built into the geometry, so it still works in flat black.
3. *Indian without cliché*: possibly through Devanagari's headline bar (the shirorekha). No lotus, paisley, peacock or tricolour.

**Voice:** short, active sentences. "Take the step." Not "Revolutionising footwear".

**Avoid:** swooshes, shoe silhouettes, wings, parallel slanted stripes (a footwear cliché, and close to the emblem already on the model), gradients or glows that carry the idea.

**Six concept territories** (drawn only after you approve this brief):

| # | Type | Starting idea |
|---|---|---|
| 1 | Wordmark | The two A's lose their crossbars and become strides; their width gives the word a walking rhythm |
| 2 | Wordmark | One horizontal cut runs through all five letters and rises one level partway, like a stair |
| 3 | Symbol | K built from two blocks where the arm steps up and the leg pushes off |
| 4 | Symbol | K found in the negative space of a tread-block grid |
| 5 | Combination | Symbol and wordmark sharing one grid, angle and stroke weight |
| 6 | Bilingual | KADAM and कदम hanging from one shared shirorekha line |

Each is checked in pure black, in white, at 32px and at 16px. I can compare against well-known marks from memory, but I cannot run a legal trademark search. For a portfolio project that is fine; a real business would need one.

---

## 3. Folder structure

```
KADAM/
├─ CLAUDE.md                 project memory: rules, brand, progress
├─ README.md  SECURITY.md
├─ .gitignore                .env, reference/, node_modules, dist
├─ docs/PLAN.md
├─ scripts/
│  ├─ model/                 inspect, build mask, remove branding, compress, bake AR files
│  ├─ brand/                 export SVG variants, favicons, social image
│  └─ render-products.mjs    renders card images from our own 3D scene
├─ frontend/
│  ├─ vercel.json            /api rewrite, CSP and security headers
│  ├─ public/                models/, hdri/, fonts/, products/ (static, long cache)
│  └─ src/
│     ├─ app/                App, routes, providers, ErrorBoundary
│     ├─ assets/brand/       final logo files
│     ├─ data/products.json  static catalogue, works without the backend
│     ├─ motion/             tokens, eases, hooks, page transitions
│     ├─ three/
│     │  ├─ canvas/          SceneCanvas, quality tiers, pause logic
│     │  ├─ shoe/            ShoeModel, regionMaterial, colourways
│     │  ├─ scenes/          Hero, Story, Viewer, Customizer
│     │  ├─ effects/         ParticleField, Dust, PostFX, ShaderBackground
│     │  └─ shaders/         .glsl files
│     ├─ components/         ui/ cursor/ layout/ cart/ brand/ loader/
│     ├─ pages/              Home, Shop, Customizer, Checkout, Orders, Brand, labs, admin/
│     ├─ stores/             zustand: cart, wishlist, auth, viewer, quality
│     └─ lib/                api client (retry + server wake-up), format, webgl check
└─ backend/
   ├─ .env.example
   ├─ src/
   │  ├─ config/             env validation, db, security constants
   │  ├─ models/  schemas/   mongoose models / strict zod schemas
   │  ├─ middleware/         auth, requireAdmin, csrf, validate, rateLimits, errors
   │  ├─ routes/  services/
   │  └─ app.js  server.js
   ├─ scripts/               create-admin.js, seed.js
   └─ tests/security/
```

`/brand-lab` and `/design-lab` exist only in development builds. `/brand` is public.

---

## 4. 3D scenes and shaders

**One persistent canvas.** It sits behind the page and never unmounts. Routes and scroll change *what it shows*. The shoe is therefore loaded once, and moves from hero to story to viewer without a visible jump.

| Component | Job |
|---|---|
| `SceneCanvas` | Lazy-loaded canvas, DPR capped at 2, pauses when off-screen or tab hidden |
| `QualityManager` | Picks high / medium / low tier from the device, then adjusts with PerformanceMonitor |
| `ShoeModel` | Loads the model once; exposes colours, hotspots and the sole/heel anchors |
| `CameraRig` | Moves camera between named shots; scroll or viewer controls drive it |
| `LightRig` | Poly Haven HDRI (CC0) plus animated key and rim lights |
| `HeroScene`, `StoryScene` | Float, mouse tilt, scroll camera path |
| `ViewerScene` | 360° drag with inertia, zoom limits, presets, hotspots, angle readout |
| `CustomizerScene` | Click a region to select it, animated recolour |
| `ParticleField`, `Dust` | GPU points with mouse repulsion; ambient dust |
| `PostFX` | Bloom, vignette and grain; CSS grain on the low tier |
| `KineticText3D` | Extruded text from a free font |
| `CardDistortion` | The shared second canvas, shown over the hovered card |

| Shader | What it does |
|---|---|
| `background` | Layered noise bends a gradient; uniforms: time, scroll, two colours, mouse |
| `regionMaterial` | Patches three's standard material: mask → region colour, with mix progress |
| `particles` | Moves points on the GPU and pushes them away from the pointer |
| `ripple` | Shifts image UVs around the pointer for a liquid effect |

| Tier | Particles | Post-processing | DPR | Textures |
|---|---|---|---|---|
| High | ~4000 | Bloom, vignette, grain | up to 2 | 2K |
| Medium | ~1500 | Bloom | up to 1.5 | 1K |
| Low | ~300 | None | 1 | 1K |
| No WebGL | Static rendered images; every page still works | | | |

---

## 5. Motion system and motion plan

### Tokens (tuned after the logo is chosen)

| Easing | Curve | Use |
|---|---|---|
| `stride` | `0.22, 1, 0.36, 1` | Default entrance: quick push-off, soft landing |
| `push` | `0.65, 0, 0.35, 1` | Page wipes, camera moves |
| `spring` | `0.34, 1.4, 0.64, 1` | Small UI feedback with slight overshoot |
| `exit` | `0.55, 0, 1, 0.45` | Leaving the screen |
| `none` | linear | Scrubbed timelines, because scroll supplies the timing |

Durations: 0.15 micro · 0.3 UI · 0.6 reveal · 1.0 feature · 1.6 cinematic.
Stagger: 0.02 characters · 0.06 words · 0.09 cards.

**Hooks:** `useReveal`, `useScrubTimeline`, `useSplitText`, `useMagnetic`, `useScrollVelocity`, `useFlipTransition`, `useCountUp`, `useDrawSVG`, `useReducedMotion`. All clean up through `useGSAP`.

**Who animates what:** GSAP handles scroll, text, SVG and Flip. Motion handles React mount/unmount UI (drawer, toasts, modals). `useFrame` handles 3D. Two libraries never control the same property of one element.

### Per section

| Section | Entrance | Scroll-linked | Interaction | Trigger | Duration · easing |
|---|---|---|---|---|---|
| Intro loader | Counter tied to real loading; mark draws; wordmark strides in | None | None (short version on repeat visits) | Load | under 2.0 after load · `push` |
| Hero | Headline characters rise from a mask; shoe lands | Headline scales and skews away; shader colour shifts | Shoe tilts to mouse, particles part, magnetic button | Loader end, then scrub | 1.0 · `stride` |
| Marquee | Slides in by clip-path | Speed and skew follow scroll velocity | Slows on hover | Velocity | Continuous |
| Story: side, sole, heel, top | Callout lines draw, words reveal | Camera path, rotation, lights, background morph, all pinned | Callouts expand on hover | Pin + scrub | Scroll-driven · linear |
| Feature icons | DrawSVG line drawing | MorphSVG from one icon to the next | Icon redraws on hover | Scrub | Scroll-driven |
| 3D text section | Letters extrude and rise | Letters rotate and spread | Light follows the pointer | Scrub | Scroll-driven |
| Stats | Counters run up | Numbers drift at different speeds | Digit roll on hover | In view + scrub | 1.6 · `stride` |
| Colourway switcher | Swatches pop in order | Stage tilts with scroll | Colours mix; background matches | Click | 1.0 · `push` |
| Product grid | Cards rise behind masks | Columns drift at slightly different speeds | 3D tilt, ripple, "View" cursor | In view + scrub | 0.6 · `stride` |
| 360° viewer | Flip from card, then one full spin | Scroll becomes zoom | Drag, presets, hotspots, "Drag" cursor | Click | 1.0 Flip, 1.6 spin · `push` |
| Customizer | Panels slide, parts light up in turn | Panel parallax, sticky stage | Region highlight, animated recolour | Route, click | 0.6 · `stride` |
| Lookbook | Mask wipe | Pinned horizontal travel, parallax layers | Image zoom, "Drag" cursor | Pin + scrub | Scroll-driven |
| Size guide | Scale draws itself | Ruler ticks move past | Marker slides to the matching size | Input | 0.6 · `spring` |
| Footer | Giant wordmark rises | Letters shift with scroll | Link underlines draw | Scrub | Scroll-driven |
| Cart, checkout, orders | Rows stagger in | Progress line fills with scroll | Fly-to-cart, counter roll, button states | Action | 0.3–0.6 · `spring` |
| Admin | Short fades and chart draw | Sticky header compacts | Row and button feedback | Route | 0.3 · `stride` |

**Page transitions:** curtain mask wipe (0.6 in, 0.6 out, `push`). Card to viewer uses Flip instead.

**Reduced motion:** pins, smooth scroll, parallax and auto-rotation switch off; content appears with simple fades. Nothing is removed.

**Smooth scroll note:** animations use transform, opacity, filter and clip-path. Background colour morphing is done in the shader, so it does not repaint the page.

---

## 6. Database (MongoDB)

| Collection | Main fields | Notes |
|---|---|---|
| `users` | name, email (unique), passwordHash, role, status, addresses[], wishlist[] | `role` is always `customer` at signup |
| `sessions` | userId, refreshTokenHash, family, expiresAt, revokedAt | Only a hash is stored; expired rows delete themselves |
| `products` | slug (unique), name, description, price, colourway, regionColours, sizes[{uk, stock}], images[], active | Price in whole ₹ |
| `carts` | userId (unique), items[{productId, size, qty, designId?}] | Never stores a price |
| `orders` | orderNo, userId, items (name/price snapshot), address, totals, status, statusHistory[], idempotencyKey | Snapshot keeps old orders correct after price changes |
| `designs` | userId, name, baseSlug, regionColours, shareId (nanoid, 21+) | Shared view returns only the design |
| `auditLogs` | adminId, action, targetType, targetId, changes, createdAt | Added to, never edited, by the app |

Guest carts live in the browser and merge at login. The server looks prices up again.

---

## 7. API routes

🌐 public · 🔒 logged in (own data only) · 👑 admin. Every state-changing route needs a CSRF token.

| Method and path | Access | Rate limited |
|---|---|---|
| GET `/health` | 🌐 | |
| GET `/api/auth/csrf` | 🌐 | |
| POST `/api/auth/signup`, `/login`, `/refresh` | 🌐 | ✅ |
| POST `/api/auth/logout` | 🔒 | |
| POST `/api/auth/change-password` | 🔒 | ✅ |
| GET, PATCH `/api/me` | 🔒 | |
| POST, PATCH, DELETE `/api/me/addresses[/:id]` | 🔒 | |
| GET `/api/products` (filter, sort, search), `/api/products/:slug` | 🌐 | ✅ search |
| GET `/api/cart`, POST `/api/cart/merge` | 🔒 | |
| PUT, DELETE `/api/cart/items` | 🔒 | |
| GET `/api/wishlist`, PUT, DELETE `/api/wishlist/:productId` | 🔒 | |
| POST `/api/orders` (demo checkout) | 🔒 | ✅ |
| GET `/api/orders`, `/api/orders/:id` | 🔒 | |
| GET, POST `/api/designs`, DELETE `/api/designs/:id` | 🔒 | ✅ save |
| GET `/api/shared/designs/:shareId` | 🌐 | ✅ |
| GET `/api/admin/stats` | 👑 | |
| GET, POST, PATCH, DELETE `/api/admin/products[/:id]` | 👑 | |
| POST `/api/admin/products/:id/images` | 👑 | ✅ |
| GET, PATCH `/api/admin/orders[/:id]` | 👑 | |
| GET `/api/admin/users`, PATCH `/api/admin/users/:id/status` | 👑 | |
| GET `/api/admin/audit` | 👑 | |

Frontend pages: `/`, `/shop`, `/product/:slug`, `/customize/:slug`, `/d/:shareId`, `/lookbook`, `/size-guide`, `/brand`, `/login`, `/signup`, `/checkout`, `/orders`, `/orders/:id`, `/admin/*`.

There is no "forgot password" because that needs an email service. It can be discussed later if a free, card-free option fits.

---

## 8. Security design

All rules in your spec apply. These are the decisions that needed extra thought:

- **Tokens:** 15-minute access token, 7-day refresh token that changes on each use. Reusing an old refresh token revokes the whole family (it suggests theft).
- **Suspended users** lose their sessions at once. Admin routes re-check role and status in the database instead of trusting the token alone.
- **Rate limits use IP and account email.** Render's URL is public, so someone can bypass Vercel, and IP headers behind two proxies need careful handling. We verify the real headers at deployment.
- **Passwords have a 72-byte maximum,** because bcrypt ignores everything after that.
- **Stock** falls with one conditional update (`stock >= qty`) per item inside a transaction. Two buyers cannot both get the last pair.
- **An idempotency key** stops a double click from creating two orders.
- **CSP is set twice:** helmet covers the API, `vercel.json` covers the site. The model decoder needs `wasm-unsafe-eval`, which is much narrower than `unsafe-eval`.
- **Another user's order returns 404, not 403,** so an attacker cannot learn that it exists.

---

## 9. Cost

| Service | Free limit | At the limit | Rule |
|---|---|---|---|
| Vercel Hobby | 100 GB transfer, 10 GB origin transfer per month | Team is paused and may need a manual request to resume. No bill | Non-commercial only |
| Render free | 750 instance hours, 5 GB outbound per month; sleeps after 15 min | **No card: suspended until next month. With a card: $0.15 per extra GB is billed** | **Never add a card** |
| MongoDB Atlas M0 | 512 MB storage, 500 connections, about 100 operations/s | Writes fail when full; pauses after 30 idle days | Choose Free/M0 only, never Flex or M10 |
| Cloudinary Free | 25 credits per rolling 30 days | Warning emails, then the account can be disabled | No card needed |
| GitHub public repo, Dependabot alerts | Free | Not applicable | |
| Poly Haven, Google Fonts | CC0 / OFL | Not applicable | Files are self-hosted |

Two items still to confirm on the signup screens, since limits can change: that Atlas M0 and Render show no card step. If one appears, stop and we switch. No account is needed before Phase 8.

Heavy files (model, images) come from Vercel, not Render, which protects Render's small 5 GB limit. With a target of about 3 MB per first visit, 100 GB covers roughly 30,000 first visits a month.

---

## 10. Phases and steps

Each step ends with: explanation, how to run it, 2 interview questions, a git commit, and a wait for "next".

**Phase 0: Foundation**
- 0.1 Git, Vite, Tailwind, CLAUDE.md, pinned versions
- 0.2 Model pipeline: remove branding, region mask, compress, before/after report
- 0.3 Six logo concepts on `/brand-lab` → **you choose**
- 0.4 Refinement round 1 → **feedback** → round 2 → **approve**
- 0.5 Logo files, favicons, social image, animated logo
- 0.6 Design system and `/design-lab` with 3 directions → **you choose**
- 0.7 Motion system: tokens, hooks, demo page
- 0.8 `/brand` guidelines page (after 0.6, because it shows the final palette and type)

**Phase 1: Hero.** 1.1 canvas and shoe · 1.2 shader background · 1.3 particles and post-processing · 1.4 smooth scroll and cursor · 1.5 kinetic type · 1.6 intro loader · 1.7 mobile pass

**Phase 2: Story.** 2.1 camera path · 2.2 pinned sections · 2.3 SVG callouts and morphs · 2.4 colourways · 2.5 3D text, marquee, counters · 2.6 section transitions

**Phase 3: Shop.** 3.1 catalogue and card renders · 3.2 grid and distortion · 3.3 Flip opening · 3.4 viewer controls · 3.5 hotspots · 3.6 glass panel · 3.7 AR · 3.8 customizer · 3.9 lookbook

**Phase 4: Backend.** 4.1 server and hardening · 4.2 auth and CSRF · 4.3 products · 4.4 cart and wishlist · 4.5 orders · 4.6 designs · 4.7 security tests

**Phase 5: Store UI.** 5.1 auth pages · 5.2 cart · 5.3 checkout and orders · 5.4 size guide · 5.5 server warm-up · 5.6 micro-motion

**Phase 6: Admin.** 6.1 create-admin script · 6.2 dashboard · 6.3 products and uploads · 6.4 orders and users · 6.5 audit log

**Phase 7: Quality.** 7.1 performance · 7.2 accessibility and reduced motion · 7.3 full security run · 7.4 OWASP audit → **approve fixes**

**Phase 8: Ship.** 8.1 README and SECURITY.md · 8.2 cost checklist · 8.3 secret scan → **approve push** · 8.4 deployment guide

---

## 11. Risks

| Risk | Plan |
|---|---|
| Lighthouse 80+ on mobile conflicts with heavy WebGL and an intro loader | Real headline in the first HTML, 3D loaded after it, loader capped. This is the hardest target, so it is measured from Phase 1, not only in Phase 7 |
| Playwright uses a software GPU, so its frame rate means little | Playwright checks look and behaviour; you check smoothness on a real phone |
| All 8 products share one shoe shape | Distinct palettes, finishes, backgrounds and poses for each product |
| Mask edges may bleed between parts | Pad the mask islands and check every region close up |
| The scope is large | The site stands alone after Phase 3, so there is something to show even before the backend |

Sources: [Render bandwidth](https://render.com/docs/outbound-bandwidth) · [Render FAQ](https://render.com/docs/faq) · [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines) · [Vercel limits](https://vercel.com/docs/limits) · [Atlas storage](https://www.mongodb.com/docs/atlas/reference/faq/storage/) · [Atlas pricing](https://www.mongodb.com/pricing) · [Cloudinary billing](https://cloudinary.com/documentation/billing_and_plans) · [GSAP license](https://gsap.com/community/standard-license/)
