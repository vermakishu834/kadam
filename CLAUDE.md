# KADAM

Motion-graphics 3D shoe store website. B.Sc. IT portfolio project; the owner is learning, so explain as you build.
Demo only: not a real store, no real orders or payments. Full plan: `docs/PLAN.md` (approved).

## Run
- `cd frontend && npm install && npm run dev` → http://localhost:5173
- `npm run build` must pass before every commit. It skips the lab pages, so open those in the browser after changing shared files.

## Rule 1: zero cost (₹0, now and later)
- Free packages and free tiers that need no card. No paid, AI or LLM APIs. No freemium design SaaS (Spline, Rive, Webflow).
- Before adding any package or service: is it free, does it need a card, can it ever charge? If any chance of a charge: STOP, explain what, how much and when, offer a free alternative, wait.
- Never ask for card details. Never add a card on Render: with one, extra bandwidth is billed.
- Vercel Hobby is non-commercial only.
- End each phase with "Cost check: ₹0 ✅" or the risk.

## Rule 2: motion first
- Every section needs entrance, scroll-linked AND interaction motion. If it looks like a template, redesign it.
- Animate only transform, opacity, filter, clip-path. Scrubbed timelines over fade-in-on-view.
- Import GSAP only from `src/motion/gsap.js`. Use `useGSAP` so everything cleans up. Dispose WebGL resources.
- GSAP: scroll, text, SVG, Flip. Motion: React mount/unmount UI. `useFrame`: 3D. Never two on the same property.
- Scroll progress goes in refs, not React state.
- Never put a CSS `transition-transform` on an element GSAP moves; put the hover effect on a child.
- Reduced motion: simple fades, still 3D, never remove content. Mobile: lighter versions.
- R3F's Canvas turns pointer events back on: set `style={{ pointerEvents: 'none' }}` on overlay canvases.
- Max 2 WebGL contexts. DPR capped at 2. Self-host fonts, HDRIs and decoders (no CDN defaults from drei).

## Rule 3: how to work
- ONE step at a time, then wait for "next". Small targeted edits. Commit after each step. Update Progress below.
- After each step: explanation under ~10 lines naming the motion techniques, how to run, 2 interview questions with short answers.
- Check each visual step with Playwright at 3–4 scroll positions, desktop and mobile, and read the console.
- Never deploy, sign up, create accounts or enter payment details. Ask before pushing to GitHub.
- Wait for the owner's choice at: logo concepts, both logo refinement rounds, design direction, OWASP fixes, push.

## Brand (brief approved)
- Idea: KADAM turns one step into momentum. "Kadam" means "step" in Hindi.
- Personality: confident, precise, kinetic, warm, unshowy. Keywords: Step, Momentum, Precision, Rhythm, Rooted.
- Voice: short active sentences ("Take the step.").
- Logo must show a step and forward motion in flat black, readable at 16px; Indian without cliché.
- Avoid: swooshes, shoe silhouettes, wings, parallel slanted stripes, meaning that depends on glow or gradient, any resemblance to a real brand.
- Logo craft: hand-built SVG paths on a grid, all text outlined, OFL fonts only as a starting point and always customized.
- **Chosen logo: Climb** (the owner asked Claude to choose). A K whose arm is a three-step staircase, plus a custom wordmark whose A's open into a small staircase.
- Construction (`scripts/brand/logo.mjs`): symbol 100x100, stem 28, steps 24 across and 18 up; only two angles, 3:4 under the arm and 7:5 on the legs. Wordmark stroke 25.
- Lockup: wordmark cap height is 64% of the symbol, its top sits on the symbol's first step (y = 36), gap = one step (24). Never re-space or re-align it.
- `cd scripts && npm run logo` rewrites everything: `frontend/src/assets/brand/*.svg` (14 files), favicons, icons, `social.png`, `frontend/src/data/logo.json`. Never edit the outputs by hand.
- **The accent `#ff5a1f` is provisional**: set the real one in `scripts/brand/export-files.mjs` after step 0.6 and run it again.
- Favicons use a separate 16 x 16 drawing aligned to whole pixels.
- In React: `<Logo drawing={logo.symbol} />` for still logos, `<AnimatedLogo onComplete />` for the 1.8 s intro (both in `src/components/brand/`).
- Pages: `/brand-lab/logo` (chosen logo), `/brand-lab` (six concepts), development only.
- Design directions at `/design-lab` (development only): 1 Night Run (black, neon red, Anybody condensed), 2 Daylight (white, cobalt, Archivo wide), 3 Kesar (saffron, indigo, clay, Anek Devanagari, stepped shapes). All facts in `src/pages/labs/design/directions.js`.
- **Design system: waiting for the owner's choice.** Recommended: Kesar as the base, with Night Run's dark lighting for the scroll story.
- Fonts: check that ₹ really renders before choosing one. Instrument Sans and Hanken Grotesk do NOT have it. Anek Devanagari is 709 KB and must be subset before production.

## Stack
- Frontend: React 19.3, Vite, Tailwind 4, three, R3F, drei, postprocessing, GSAP, Lenis, Motion, Zustand, React Router. JavaScript, not TypeScript.
- Backend (Phase 4): Express 5, Mongoose, zod, JWT, bcrypt, nanoid.
- Pins that matter: `three` 0.183.2 (model-viewer needs ^0.183), React below 19.4 (R3F). Do not bump casually.

## 3D model
- Source: Khronos "MaterialsVariantsShoe", 7,650 KB, 1 mesh, 1 material, 22,700 triangles.
- Rebuild with `cd scripts && npm install && npm run model`. Output: `frontend/public/models/shoe-2k.glb` (1,570 KB), `shoe-1k.glb` (550 KB, phones), `frontend/src/data/shoe.json` (regions, presets). Never edit these by hand.
- Third-party branding (heel emblem, "FOAM" sole lettering) is painted out. The KADAM mark sits on the heel patch as a distance field in the detail texture's alpha channel (`scripts/model/heelMark.mjs`); it takes the side panel colour.
- 9 regions, stored per vertex as `_REGION`: upper, accents, laces, tabs, lining, midsole, outsole, heel, eyelets.
- Recolour with `<ShoeModel palette={...} />`; the shader is `src/three/shoe/regionMaterial.js` (detail texture x region colour).
- Toe points to +x, outer side to +z. Check changes at `/lab/model`; transparent stills for product images come from `/lab/render?shoe=night` (development only).
- Credit in footer and README: "Shoe model © 2021 Shopify, CC BY 4.0, modified."
- Footer: "Demo project for portfolio purposes. Not a real store. No real orders or payments."

## Security rules
Auth
- bcrypt cost 12 (72-byte password max). JWT in httpOnly, secure, sameSite=strict cookies, never localStorage.
- 15 min access + 7 day rotating refresh token, stored hashed; reuse revokes the family. Revoke on logout and password change.
- Browser calls only the Vercel domain; `vercel.json` rewrites `/api` to Render so strict cookies work.
- CSRF token on every state-changing request. Rate-limit login and signup by IP and email. Same error for wrong email or password.

Access
- Admin role checked on the server on every admin route, against the database. User ID only from the token.
- Another user's resource returns 404. Order numbers grant nothing. Share links use nanoid 21+ and show only the design.

Input
- Strict zod schema on every body, param and query. Never accept role, isAdmin, price, totals, stock or userId. New users are always "customer".
- Server recalculates totals; stock falls atomically. Length limits everywhere; escape regex in search. Rate-limit search, checkout, design save.
- `express-mongo-sanitize`: use its `has()` and reject with 400. Its middleware breaks on Express 5.
- No dangerouslySetInnerHTML.

Data and server
- Never return passwordHash, tokens or internal fields from any API. Mask emails in admin lists.
- `VITE_` variables are public: no secrets there. Secrets in `.env` (gitignored), dummies in `.env.example`. Cloudinary uploads signed by the backend only.
- helmet + CSP (also in `vercel.json` for the site), CORS limited to the frontend, JSON size limit, no stack traces in production.
- Uploads: admin only, jpg/png/webp, 2 MB, real type check, renamed.
- Admin made by script from `.env`; warn if the password is weak. Atlas user: readWrite on the kadam database only.
- npm audit before each deploy. Security tests listed in the plan must all fail safely; document in SECURITY.md.

## Progress
- [x] 0.1 Repo, Vite, Tailwind, pinned packages, CLAUDE.md, temporary foundation page
- [x] 0.2 Model pipeline, recolour shader, /lab/model test page
- [x] 0.3 Six logo concepts on /brand-lab (Climb chosen)
- [x] 0.4 Two refinement rounds, page at /brand-lab/logo
- [x] 0.5 Logo files, favicons, social image, animated logo, mark on the shoe's heel
- [x] 0.6a /design-lab with three directions (waiting for the owner to choose)
- [ ] 0.6b Write the chosen design system: tokens, final fonts, final accent in the logo files  ← NEXT
- [ ] 0.7 Motion system
- [ ] 0.8 /brand page
- [ ] Phases 1–8: see docs/PLAN.md section 10. Phase 8: og:image needs the full site address
