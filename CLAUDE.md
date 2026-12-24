# KADAM

Motion-graphics 3D shoe store website. B.Sc. IT portfolio project; the owner is learning, so explain as you build.
Demo only: not a real store, no real orders or payments. Full plan: `docs/PLAN.md` (approved).

## Run
- `cd frontend && npm install && npm run dev` → http://localhost:5173
- `npm run phone` → the finished site on a phone in the same Wi-Fi (open the "Network" address it prints).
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
- Never put Tailwind `translate-*`, `scale-*` or `rotate-*` on an element GSAP moves: they are separate CSS properties and add up.
- Never put a CSS `transition-transform` on an element GSAP moves; put the hover effect on a child.
- Reduced motion: simple fades, still 3D, never remove content. Mobile: lighter versions.
- R3F's Canvas turns pointer events back on: set `style={{ pointerEvents: 'none' }}` on overlay canvases.
- Max 2 WebGL contexts. DPR capped at 2. Self-host fonts, HDRIs and decoders (no CDN defaults from drei).

## Rule 3: how to work
- Owner's rule (December 2026, replaces "wait for next"): work through a whole phase step by step without waiting. Small targeted edits. Commit after each step (never push). Update Progress below and `PLAN.md`.
- After each step: add to `LEARNING.md` the step's name, a simple explanation of up to 10 lines (what was built, how it works, how to run it) and 2 interview questions with short answers. In chat, give the owner only a one-line update.
- Stop and ask the owner only: at the end of a phase, when a decision is the owner's, when anything could cost money, or when something still fails after 3 tries.
- At the end of a phase: a short summary of the phase, "Cost check: ₹0 ✅", and what was added to `LEARNING.md`.
- Check each visual step with Playwright at 3–4 scroll positions, desktop and mobile, and read the console.
- Measure speed in a headless browser: a minimised or covered test window draws only 1 frame per second, and someone may have zoomed or scrolled it.
- Never deploy, sign up, create accounts or enter payment details. Ask before pushing to GitHub.
- Wait for the owner's choice at: logo concepts, both logo refinement rounds, design direction, OWASP fixes, push.
- Every NEW section or animation follows the owner's installed skills `impeccable` and `emil-design-eng` (load both before building). Product truth for them is in `PRODUCT.md` (audience: recruiters first, target role creative developer; WCAG 2.2 AA). Do NOT redesign the sections already built: that is planned for after the site is complete.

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
- `cd scripts && npm run logo` rewrites everything: `frontend/src/assets/brand/*.svg` (24 files), favicons, icons, `social.png`, `frontend/src/data/logo.json`. Never edit the outputs by hand.
- Logo colours are read from `frontend/src/styles/index.css`. On light: clay mark, midnight letters. On dark: saffron mark, rice letters. On saffron: all midnight (`-midnight` files). On clay: all rice (`-rice` files).
- Favicons use a separate 16 x 16 drawing aligned to whole pixels.
- In React: `<Logo drawing={logo.symbol} />` for still logos, `<AnimatedLogo onComplete />` for the 1.8 s intro (both in `src/components/brand/`).
- Pages: `/brand-lab/logo` (chosen logo), `/brand-lab` (six concepts), development only.
- `/brand` is the public brand guide (`src/pages/brand/`), one file per section.
- Pages: `/design-lab` (three directions compared), `/design-lab/system` (the chosen system), development only.

## Design system: Kesar by day, night for the scroll story (the owner asked Claude to choose)
- Tokens live in `frontend/src/styles/index.css`; motion tokens in `src/motion/tokens.js` (the CSS repeats the curves: change both).
- Colours: saffron #f9a11b, clay #b8452a, indigo #23256b, midnight #14153f (text), night #0b0c24, rice #fff3dc. Quiet text: haze on light, dusk on dark. Status: leaf, alert.
- **Surfaces:** every section picks `on-saffron` (openings), `on-rice` (shopping, reading), `on-clay` (cards, highlights), `on-indigo` (footer, panels) or `on-night` (scroll story, 3D) plus `bg-surface`. Inside, use only role colours: `text-fg text-soft text-mark bg-accent text-on-accent`.
- Contrast: never rice, white or clay text on saffron; never clay on indigo or night.
- Type: `font-display` = Anek (Latin and Hindi, 500-800), `font-sans` = Figtree (400-700). Sizes: `text-display headline title lead body caption`. Both have ₹. Hindi text needs `lang="hi"`.
- Fonts are trimmed to 47 KB in total. After adding Hindi words run `cd scripts && npm run fonts`, or new letters fall back to a system font.
- Shape: square corners, no border radius. `stepped` cuts two logo steps from the top right (`--notch` sets the size). It also clips borders and box-shadows: use `drop-shadow-lift` on a parent, and a dark shape behind for outlines.
- Spacing: `px-gutter`, `py-section`, otherwise the Tailwind 4px scale.
- Motion: eases `stride` (in), `push` (travel), `spring` (hover), `exit` (out); durations 0.15 / 0.3 / 0.6 / 1 / 1.6; staggers 0.02 / 0.06 / 0.1.
- Signature transition: night rises in three columns like stairs while the shoe's light changes (`labs/system/DayNightShoe.jsx`, prototype for Phase 2; reduced motion must still show the night content there).
- Buttons: `src/components/ui/Button.jsx` (`to`, `href`, `quiet`). Every public page ends with `src/components/layout/Footer.jsx` (credits and demo notice); add new pages to its links. Pass `from` (the surface of the last section, default `on-rice`).
- Seams between sections: `src/components/motion/StairEdge.jsx` (`from`, `to`, optional `shoe` picture that climbs the stairs). Use it wherever one colour meets another on a normal scrolling page.

## Motion system (test page: `/lab/motion`)
- `src/app/Shell.jsx` wraps every page: smooth scroll, cursor, stair curtain. It keeps the old page until it is covered, then swaps; Back restores the scroll position. Pages set their own `<title>`.
- Links: use React Router `Link` or `Button to=`; a plain `<a>` to another page skips the transition.
- Entrance tweens at the top of a page need `delay: enterDelay()` (`src/motion/pageTransition.js`), or they play behind the curtain.
- Scroll: `src/motion/scroll.js` (`jumpTo`, `lockScroll`, `unlockScroll`, `scrollVelocity`). Put `data-lenis-prevent` on areas that use the wheel themselves (3D viewers, drawers).
- Parts in `src/components/motion/`: `RevealText` (`by="chars|words|lines"`, `scrub`), `Marquee` (`copies`: use 3 for long rows, big letters are slow to paint), `CountUp`, `RollingNumber` (digits roll in, and again on hover). Hooks: `useMagnetic`, `useTilt` (`data-float` on the child).
- Cursor label: `data-cursor="View"`. Use a label only where it is true ("Drag" must be draggable).
- With `invalidateOnRefresh`, do not use staggered `from()` or `fromTo()` later in a timeline: `gsap.set` the hidden start, then `to()`.
- Never split Hindi into characters. Never use Tailwind class names such as `.block` as GSAP selectors.
- `start: 'clamp(...)'` does not fire at the very top of a page; use clamp only for elements near the bottom.
- Never put `once: true` on a timeline's `scrollTrigger`: killed while a later trigger is being made (reduced motion toggled mid-page), it crashes ScrollTrigger (`reading 'end'`). Leave it off; the default actions play once.

## Stack
- Frontend: React 19.3, Vite, Tailwind 4, three, R3F, drei, postprocessing, GSAP, Lenis, Motion, Zustand, React Router. JavaScript, not TypeScript.
- Backend (Phase 4): Express 5, Mongoose, zod, JWT, bcrypt, nanoid.
- Pins that matter: `three` 0.183.2 (`warmUp.js` uses its private parts; model-viewer was planned for AR but is not used), React below 19.4 (R3F). Do not bump casually.

## 3D model
- Source: Khronos "MaterialsVariantsShoe", 7,650 KB, 1 mesh, 1 material, 22,700 triangles.
- Rebuild with `cd scripts && npm install && npm run model`. Output: `frontend/public/models/shoe-2k.glb` (1,570 KB), `shoe-1k.glb` (550 KB, phones), `frontend/src/data/shoe.json` (regions, presets). Never edit these by hand.
- Third-party branding (heel emblem, "FOAM" sole lettering) is painted out. The KADAM mark sits on the heel patch as a distance field in the detail texture's alpha channel (`scripts/model/heelMark.mjs`); it takes the side panel colour.
- 9 regions, stored per vertex as `_REGION`: upper, accents, laces, tabs, lining, midsole, outsole, heel, eyelets.
- Recolour with `<ShoeModel palette={...} />`; the shader is `src/three/shoe/regionMaterial.js` (detail texture x region colour).
- Toe points to +x, outer side to +z. Check changes at `/lab/model`; transparent stills for product images come from `/lab/render?shoe=raat&pose=heel` (development only), taken by `npm run products` (see Catalogue).
- AR files: `cd scripts && npm run ar` bakes each product's colours into its type's texture (AR apps cannot run our shader) and writes `frontend/public/models/ar/<slug>.glb` (0.6 to 1 MB, plain glTF: no meshopt, quantization or WebP) and `<slug>.usdz` (1 to 2.4 MB, made in Chrome at `/lab/ar` with three's USDZExporter, textures re-encoded as JPEG, every file 64-byte aligned). Run it after changing product colours. Check them at `/lab/ar?shoe=raat` (`&turn=-1.3` for the heel).
- Credit in footer and README: "Shoe model © 2021 Shopify, CC BY 4.0, modified."
- **Three shoe types** (the owner chose them, December 2026): sneaker (the model above), Chelsea boot ("Chelsea Boots Lowpoly" by MalahovaVladislava) and loafer ("Leather women's shoes" by SUSUSUBE), both CC BY 4.0 from Sketchfab, credited in the footer. A Sketchfab sneaker was rejected: its textures were photos of a real brand's shoe. Check every new model's textures for brand marks before using it.
- The owner downloads Sketchfab zips (an account is needed; never make one); they are unpacked into `scripts/model/.source/<name>/` (gitignored).
- `cd scripts && npm run types` builds `frontend/public/models/chelsea-2k/1k.glb`, `loafer-2k/1k.glb` and `frontend/src/data/chelsea.json`, `loafer.json`. Settings per type in `scripts/model/types.mjs`: island-to-part lists, up and toe directions, where the KADAM mark goes, boxes of the artist's marks to paint out, and per part `soften` (0 = grain only from the normal map, for near-black colour textures) and `even` (evens out patchy gloss). Every model stands the same way: toe +x, sole on y = 0, 29.8 cm long.
- `npm run islands -- <name>` draws a source model's numbered UV islands (`.source/<name>/islands.jpg`) to assign parts.
- In the browser: `src/three/shoe/models.js` (`MODELS`: url, parts, mark colour, credit). `<ShoeModel model="chelsea" />`; the default is the sneaker. The shader darkens back faces (inside the boot, which has no insole). See them at `/lab/model?type=chelsea` and `?type=loafer`.
- The stage switches models: `dressShoe(colours, type)`. Each model mounts in its own Suspense and runs `warmUp` itself; wait with `useStage(readyFor(type))`, never plain `ready` (that may still be the previous type). The home page always shows the sneaker.
- Footer: "Demo project for portfolio purposes. Not a real store. No real orders or payments."

## Catalogue
- `frontend/src/data/products.json` is the only source for products: sixteen shoes (8 sneakers, 4 Chelsea boots, 4 loafers) with name, type, text, price (whole ₹), use, card surface, second pose, a colour for each part of their type, sizes with stock. Phase 4 fills the database from it. Read it through `catalogue.js` (`PRODUCTS`, `findProduct`, `picture`, `pictureSet`, `rupees`).
- After changing colours or poses: `cd scripts && npm run products` (or `npm run products -- raat geru`). It needs Chrome. Never edit `frontend/public/products/` by hand.
- Side pictures are 900 wide at one scale, the sole on the bottom edge; their height per type (sneaker 518, boot 838, loafer 395) is written by the script to `src/data/pictures.json` (`sideHeight(type)`). The product page's picture box is 4:3 or taller (`boxShape` in place.js). Second poses 900 x 675. All also as `-450`.
- The render page aims its camera per type (`AIM` in RenderLab.jsx): the boot is too tall for the sneaker's frame.
- Hindi product names must not contain joined letters (the sign ्): one such word made the Hindi font ten times larger.
- The KADAM mark takes one part's colour: sneaker panels (keep them different from the heel patch), boot tabs (different from the leather), loafer quarters (different from the insole).
- See all of them at `/lab/products` (development only).
- The order and the card surfaces are chosen so that no two neighbours share a colour with 1, 2 or 4 columns and with every filter (All and each type). Check this after adding a product.
- Home and the story stills use kesar, raat and aero: changing their colours means retaking the stills.

## Shop page (`src/pages/shop/`)
- `/shop?type=chelsea` filters by type (`TYPES` in catalogue.js); the title's last word rolls to "sneakers", "boots" or "loafers". The columns start as stairs and level out with the scroll (`stairs.current.level`, moved by `climb()`).
- Layers of a card, one motion each: li (Flip) > `card-drift` (scroll) > `card-rise` (entrance) > `card-shoe` (picture entrance, phone scroll) > tilt (pointer) > picture. Never move a layer from a second place.
- Flip comes from `src/motion/flip.js`, not from `gsap.js`, so only the shop downloads it. While cards travel with `absolute: true` the grid keeps its height itself.
- Hover ripple: `src/components/effects/pictureRipple.js` + `ripple.frag.glsl`. One WebGL 2 canvas for all cards, put into the box under the pointer (mouse only). It is the second WebGL context beside the 3D canvas. Without WebGL 2 or with reduced motion: a fade.
- Shared WebGL helpers for small shaders: `src/lib/webgl.js`.
- Things that drift slowly at half pixels need `will-change-transform`, or their edge leaves faint lines.

## Product page (`src/pages/product/`, `/product/:slug`)
- A card opens into its page without the curtain: `src/app/cardFlight.js` moves a "ghost" in the shell (colour field + picture) from the card to the whole screen, and back when the next page is `/shop`. Every other way there uses the curtain. Links to a product call `takeOff(slug, card, box)` in their click.
- A picture (`data-shoe-picture`) holds the place of the 3D shoe until `ready`; `place.js` computes its box so both lie on top of each other. Change `STAND` (`src/three/canvas/poses.js`, shared with the home page) and both move.
- The product's colours go to `useStage.guest` with `dressShoe()`, never to `colourway`: that is the visitor's choice on the home page.
- Pages that use the stage switch it on and off in a layout effect. With `useEffect` the old page would switch it off after the new page switched it on.
- On a direct visit the 3D scene starts loading after 1.2 s (`prepareStage`), behind the picture. The shop starts it when a pointer touches a card.
- Viewer (`Viewer.jsx`, loaded with the 3D shoe): GSAP Draggable + InertiaPlugin from `src/motion/drag.js` (only this page downloads them) move an invisible element; its position becomes `stage.view` (turn, tilt, zoom), which SceneCanvas adds to the shoe last. Nothing else may move `stage.view`; pages reset it when they take over the stage.
- Phones drag sideways only, so a vertical swipe still scrolls. Five views (Side, Toe, Heel, Top, Sole) take the short way round. Zoom grows the shoe from its sole and goes back to 1 when the close-up starts. The drag area is a `role="slider"` with arrow keys.
- The viewer, its markers and cards sit in a second pinned layer in front of the 3D canvas (`z-20`, `pointer-events-none`, children opt back in). Anything inside the first pinned layer is drawn behind the shoe.
- Hotspots (`Hotspots.jsx`, `SPOTS[type]`, six per type): a point and a normal in the shoe's space each, measured on the model. Their words must be true to the model (the loafer's heel is 3.9 cm). `stage.onPins(project)` gives the screen place; `project(point, out, normal)` also gives `out.facing` (1 faces the camera, below 0 behind), so markers fade out behind the shoe. A click opens a card, lights the region and turns the shoe to the spot's view through the viewer (the only owner of `stage.view`). On narrow screens the card waits on the block under the shoe.
- Size panel (`SizePanel.jsx`): a native `<dialog>` opened with `showModal()` (keyboard stays inside, Escape closes). It is in the browser's top layer, above the 3D canvas, so its `backdrop-blur` frosts the shoe. Motion animates it (`motion/react`, `LazyMotion` + `domAnimation` + `m`; `domMax` and `layoutId` would add 16 KB). Its code loads on hover, focus or 4 s after the page opens. `stage.panel` (0 to 1, tweened in Product.jsx) moves the shoe left on wide screens and up on narrow ones. The first opening has one slow frame (the browser preparing the blur).
- Guest bag: `src/stores/bag.js` (zustand `persist`, localStorage `kadam-bag`): slug, UK size, quantity, never a price. Phase 5 shows it.
- AR (`ArButton.jsx`, "See it on your floor"): no model-viewer, the phones' own AR apps. iPhone/iPad: Quick Look opens `models/ar/<slug>.usdz` (a link with `rel="ar"` holding an img, `#allowsContentScaling=0` keeps the real size). Android: an `intent://arvr.google.com/scene-viewer/1.2` link with `models/ar/<slug>.glb`, `resizable=false`. Computers: a native `[popover]` (top layer, Escape and click outside close it) with a QR code drawn from `uqr` (loaded on hover); its motion is CSS (`.ar-pop`, `.ar-code` in index.css: grows from the button, the code climbs in like stairs). Other phones get a note. Every number in its text must be true (30 cm = the model's length).
- On portrait screens the viewer's drag area starts under the buttons (`data-above-drag`, measured in Viewer.jsx), and the stand-in picture lets taps through: both are in front of the first pinned layer.
- Lighthouse, December 2026: mobile 78-90 (single runs drop to about 62 when the 3D compile lands inside the test), desktop 100. Lighthouse may finish before the 3D starts (1.2 s delay), so 94-95 (7.3) leaves the 3D out.

## Customizer (`src/pages/customize/`, `/customize/:slug`, default kesar)
- Layout "Split seam" (owner's choice): a seam the visitor drags cuts the page, the logo, the names and the 3D shoe. Left: the product as made (its card surface); right: "Yours" on rice.
- The shader draws two colourings: `stage.yours` right of `stage.seam` (a part of the screen width; null = no seam). ShoeModel turns it into pixels just before each draw (`onBeforeRender`), because the glow draws the shoe a second time at half size. Every page has these uniforms, so there is still one shader.
- The left side is a full-width layer moved by `translateX(seam - 1)` with its content moved back the other way (a mask made of two transforms, no clip-path).
- `stage.pick(x, y)` (SceneCanvas) gives the part under a screen point (raycast, `_region` of the hit triangle, about 2.5 ms): hover lights the part, a click picks it. A drag of more than 6 px sideways moves the seam instead; the handle is a `role="slider"` with arrow keys.
- 16 colours in `src/data/swatches.js` (never reorder: the share code uses their order). `src/data/design.js` writes the design as one letter per part (`.` = as made) in `?c=`; the address is the share link. Bag items carry `design`.
- Scrolling turns the shoe once around (`stage.shoe.ry`); the entrance turns it with `stage.spin` and lights the parts in turn.
- `fitPose` (place.js) sizes the shoe between the names and the dock; `shoeBox(type, pose)` places its picture.
- Size panel text per type comes from `TYPES[].about` in catalogue.js; keep it true to the models.

## Lookbook (`src/pages/lookbook/`, `/lookbook`)
- One day in four looks (`src/data/looks.js`: Subah, Dopahar, Shaam, Raat), each a surface, a giant Hindi word, a posed pair, a product and two more shoes.
- The pictures are rendered from our own models: `/lab/look?look=subah` poses the pair (`scene`, `camera`, `light`, optional stone `stairs`), `cd scripts && npm run looks` saves `frontend/public/looks/<id>.webp` and `-700`, and their sizes in `src/data/lookPictures.json`. Never edit those by hand; retake after changing a look's shoe or a product's colours.
- Wide and tall screens with full motion (the `travel` variant in index.css = `TRAVEL` in Lookbook.jsx): one pinned section, the track moves left exactly as far as you scroll, so a mouse drag moves it 1:1 and a flick rests on the nearest look. Parallax and entrances use `containerAnimation`. Each look overlaps the one before by 9vw with a static three-step `clip-path` (keep content 9vw clear of both edges).
- Everywhere else the looks stand one below the other, with `StairEdge` seams.
- Layers of a picture, one motion each: drift (scroll) > wipe (entrance clip-path) > tilt > float > img (CSS hover zoom).
- A `containerAnimation` trigger that is already passed at the top of the page never fires: the first look plays on a delay instead.

## Saved designs, share links, wishlist (6.6)
- "Save design" (`pages/customize/SaveDesign.jsx`, in the dock): members POST `/api/designs` (title empty, renamed later); guests go to `/login?next=/customize/<slug>?c=`. The card (`.save-card`, CSS) is absolute above the dock so the dock's height and the shoe do not move. Close and Escape inside the card give focus back to the Save button. The entrance tween of `.cz-dock-row` clears its transform, or the row becomes the card's containing block.
- `components/ui/ShareLink.jsx` copies `/d/<shareId>`; pass `name` when there are several (screen readers hear it). Without a clipboard (plain http) it shows the link selected in a field.
- `/d/:shareId` (`pages/share/Share.jsx`): asks `/api/share`, then replaces itself with the customizer; 400/404 say "This design link has ended."; `noindex`. Never show user data there. It only navigates if the address is still this link, and shows the server's message for HTTP errors.
- `pages/account/Saved.jsx` (lazy, members only, on `/login`): designs and wishlist. A row leaves only after the server has said yes. Same-named designs are numbered so their buttons stay distinct. Layers of a row: li (Flip) > `.saved-rise` (entrance, removal) > `.saved-drift` (scroll) > img (hover). A 401 makes the account a guest; a 404 on delete counts as deleted; wishlist prices come from /api/wishlist; errors show in their row.
- Heart (`pages/product/Heart.jsx`): optimistic, requests sent one after another, back to the server's last answer on error; disabled-looking until the session check answers; `.heart-face` press, `.heart-pop`, `.heart-fill` steps. No aria-pressed: the button's words change, and an sr-only status says the server's answer.

## 404 and crash page (`src/pages/notfound/`)
- `NotFound.jsx` is the `*` route (keep it last in the Shell children). One stair is missing: the logo's step mark walks up, falls and climbs back; "Put it back" fills the stair and the mark hops to the top. Mark layers: `.nf-walker` (x) > `.nf-lift` (y, the arc) > svg (squash, wobble). Stair layers: `.nf-stair` (layout) > `.nf-climb` (entrance) > `.nf-press` (pointer). Only `to` tweens in `hop`, so a walk can be interrupted.
- The page is one screen (the staircase takes the leftover height, two columns under `short:`); the words and tape scrub within the first 140px; a resize never cuts the entrance walk.
- `Crash.jsx` is the Shell route's `errorElement`: no GSAP and no shared components, because they may be what broke.
- Unknown product, order and share links keep their own in-page messages; this page is for unknown addresses.

## 3D stage
- One canvas for the whole site: `src/three/canvas/SceneCanvas.jsx`, rendered by the shell, loaded only when a page calls `showStage(true)`. Never add another full-screen canvas to a public page.
- `stage` in `stage.js` holds plain numbers (shoe position, turn, lights). GSAP tweens them, `useFrame` reads them. `useStage` holds only what must re-render (active, ready, tier, colourway).
- Home page: hero, night story, colours and letter stairs share one pinned screen and ONE scrubbed timeline, built in `src/pages/home/Home.jsx` from `climb.js` (day), `story.js` (night) `colours.js` (morning) and `letters.js` (3D word). Every move is a `fromTo` with `immediateRender: false`. New story beats go into `story.js`, not into a second ScrollTrigger.
- `CameraRig` in SceneCanvas reads `stage.camera`: turn, tilt, distance, roll, and x/y (slides the picture, no distortion). Shots and their words are in `src/pages/home/shots.js`, with `phone` values for narrow screens. The lamps and dust turn with the camera.
- Story words: `enter` in `shots.js` sets the side they come from and must match the way the picture moves at that flight; each shot leaves the way the next one enters. Hide words with opacity or masks, not `visibility`, so screen readers keep them. `glideTo` (scroll.js) scrolls smoothly, `jumpTo` at once.
- Callouts (`Callouts.jsx`): a second pinned layer in front of the canvas (`z-20`; the first pinned layer is always behind it). Each callout in `shots.js` has a point in the shoe's own space; `stage.onPins` gives its place on screen in the same frame. `stage.highlight = 'laces'` lights up one region and dims the rest.
- Morphs (`shapes.js`): all shapes are polygons with 32 points, so GSAP can tween the `points` attribute. Add a shape to `SHAPES`; `matchPoints` does the rest.
- Colour switcher (`Colours.jsx`): in each scene `colour-*` elements belong to the scroll timeline and `pick-*` elements inside them to the click. The click turns the shoe with `stage.spin` and `stage.hop`, which are added to `stage.shoe`. The chosen colour stays for the whole visit (`useStage.colourway`).
- Never animate a polygon `clip-path` on something as big as the screen: it cost 20 slow frames per click. Slide three full-width rows or columns instead.
- Place things with `view(size)` from stage.js, never with R3F's `viewport`: that one changes with the camera.
- Without 3D or with reduced motion, `StoryStills.jsx` shows the shots as pictures (`public/story/*.webp`). Retake them if the shots or colours change.
- `stage.shoe.ground` is where the sole stands, as a part of the screen height; match it to the CSS of the section. `stage.scrolled` slides the whole canvas away (CSS transform) with a pinned section.
- 3D letters (`src/three/scenes/Letters.jsx`): the logo's wordmark paths, extruded. `stage.letters` holds which letter is under the shoe, how far each has risen and how much it is pressed; positions are in `src/data/letterStairs.js`. `stage.light.seek: 1` makes the main light follow the pointer.
- `stage.camera.air: 1` moves the camera back on squarer screens (tablets), so the shoe does not cover the words.
- Below the pinned screen: `Numbers.jsx` (two marquees, rolling numbers). Every number there must be true: change it if the model changes.
- Sections with moving children use `overflow-clip`, not `overflow-hidden`: a hidden box can still be scrolled sideways by the browser.
- Tiers in `quality.js` (high, medium, low): guessed at the start, lowered by PerformanceMonitor. No WebGL or a crash: `supported` is false and the page must show a picture.
- `COLOURWAYS.kesar` and so on (`src/data/colourways.js`) come from `products.json`. The home page offers three of the eight.
- `src/three/effects/Particles.jsx`: `Motes` (floating dust, moved by the vertex shader) and `LandingDust` (fires by itself whenever `stage.shoe.lift` returns to 0). Pages set `stage.dust`, `stage.travel` and `stage.glow`, and must reset them when they take over the stage.
- `src/three/effects/Glow.jsx` is our bloom: normal render, then only the glow added on top. Do not use the usual EffectComposer: the canvas is see-through and its edges get pale fringes. Colours above 1 glow.
- Film grain is the CSS class `grain`, not a shader. Never give a full-screen layer `mix-blend-mode`: over moving text it cost 20 slow frames per scroll.
- Intro: `src/components/loader/Loader.jsx`, only when a visit starts on `/`. The page mounts when the loader is full, so page entrances need nothing special beyond `enterDelay()`. Progress is the real download (`stage.loaded`, then `ready`); it opens after 7 s whatever happens. Short version once per tab (sessionStorage `kadam-intro`).
- `src/three/canvas/warmUp.js` first builds the reflection shader (uses private parts of three 0.183.2: check after any three update), then compiles every shader twice (screen and offscreen) and uploads textures before `ready`. Anything new in the scene must be there before `ready`, or the hero freezes when it opens. Measure this on `npm run preview`, not on the dev server.
- The first text ("One step becomes momentum.") is in both `index.html` and `Loader.jsx`: change both.
- Full-screen scenes use `text-scene-display` and `text-scene-headline` (they also shrink with the screen height) and the `short:` variant (phone held sideways).
- Call `measureFirst` (gsap.js) before animating many letters at once.
- Lighthouse mobile on the home page, December 2026: 70-81 (depends on how busy the computer is: compare with the previous commit in turn, never with old numbers; Vite serves one preview per project, so serve the old `dist` with `python -m http.server`), desktop 100. Measure again after each big section, always on the production build. Step 7.3 (23 December 2026, busy machine with little free memory): home mobile 62-68, desktop 81-88; the same with the commit before (python-served A/B: medians 51/50 mobile, 76/76 desktop), so no regression; re-measure on a quiet machine or after deploying.
- The hero logo carries `data-home-logo`: the loader flies its logo there.
- Hero headline: `HeroTitle.jsx` (layers lean, near, beat, rise, roll; one motion per layer) and `titleMotion.js` (jump, landing and word change, added to the hero's timelines).
- With percentage offsets, also set `y: 0`, or GSAP can read the old offset back as pixels and add both.
- Sky behind the hero: `src/components/effects/Sky.jsx` + `src/three/shaders/sky.frag.glsl`. Plain WebGL, one pixel per 16 x 12 block, enlarged by CSS. It is the second WebGL context, so no other canvas may be on screen with it.
- Sky colours are in `Sky.jsx`; indigo text must keep 4.5:1 on all ten (lowest now 5.2).
- GSAP cannot animate x or y with `calc()` and CSS variables: use functions that measure.

## Account pages (`src/pages/account/`, `/login`, `/signup`)
- One page for both (`AuthPage.jsx`, `mode`), Operate mode, brief in `.impeccable/surfaces/frontend-src-pages-account.md`. The form is a staircase: each `.step` is indented by `--stair` (1, 2, 3 rem), and a clay marker (the logo's step) hops to the focused field and onto the button. Layers of a step: `.step` (indent, CSS) > `.step-rise` (entrance) > `.step-shake` (error).
- Every server call goes through `src/lib/api.js` (`api(path, { method, body })`): CSRF header on changes, one refresh on 401, `ApiError` with `status`, `details`, `fields`. Never call `fetch('/api...')` directly.
- `useAccount` (`src/stores/account.js`): `check()` asks `GET /api/auth/session` (always 200, `renew` says a refresh may help), `logIn`, `signUp`, `logOut`. `nextPath(search)` keeps `?next=` on this site.
- Inputs get their focus ring from `input:focus-visible` in index.css (unlayered, so Tailwind's `focus-visible:outline-*` utilities cannot override the global ring).

## Bag page (`src/pages/bag/`, `/bag`)
- `useCart` (`src/stores/cart.js`) gives the page one shape for guests and members: `{ items, pairs, subtotal }` like `GET /api/cart`. Guests: lines from `useBag`, priced from `GET /api/products` (the catalogue copy first). Members: `/api/cart`; this browser's bag is merged (`POST /cart/merge`) and cleared on `load()`, which the login page also calls. `load` is shared while it runs, so the bag is never merged twice.
- Member changes are optimistic and go to the server one after another; only the last answer replaces the view. Undo puts a guest line back in its old place.
- Layers of a line: li (Flip when a line above leaves) > `.line-rise` (entrance, removal wipe) > `.line-shoe` (scroll drift) > img (CSS hover zoom). Flip comes from `motion/flip.js`.
- `Amount.jsx`: only the changed digits slide (Motion), up when the number grows. Use it for prices that change on click; `RollingNumber` is for numbers that roll in on scroll.
- Phones: `.bag-bar` floats at the bottom with the subtotal until the summary comes into view (ScrollTrigger), `aria-hidden` because the summary says the same.
- Members get "Go to checkout" when no line has a problem; guests "Log in to check out" (`?next=/bag`).
- Above 10 pairs (the server's per-order cap) the bag shows a note and members get a disabled "Go to checkout" (`aria-describedby` on the note, a `key` so it remounts and `useMagnetic` binds again).

## Checkout and orders (`src/pages/checkout/`, `src/pages/orders/`)
- Members only: `useMember()` (`pages/account/useMember.js`) sends guests to `/login?next=<this page>`, once, with the path it started on (the shell keeps the old page while /login slides in). The server checks again anyway.
- `/checkout`: saved addresses as radio tiles (Forget = DELETE), or a new address (`AddressForm.jsx`, rules repeated from `schemas/order.js`, rows indented by `--stair`) with "Save this address" (saved after the order, at most 5). One `Idempotency-Key` per attempt from `crypto.getRandomValues` (`randomUUID` is missing on plain-http phone tests); a refused order (4xx) gets a new key, a network failure keeps it so a retry returns the same order.
- After success checkout stays as it is (`phase: 'done'`) while the curtain covers it; the order page empties the bag store when it opens with `state.placed`.
- `/orders` (10 per page, `?page=`), `/orders/:orderNo` (unknown or someone else's number: "Not found."). `state.placed` shows the saffron confirmation, the number climbs in letter by letter.
## Size guide (`src/pages/size/`, `/size-guide`)
- Chart in `src/data/sizes.js` (UK 5 to 11, EU, US, longest foot in cm; a common chart with one third of an inch per size, said so on the page). `sizeFor(cm)` gives the smallest size the foot fits (between two, the larger), null outside UK 5 to 11.
- Saffron tape: a native range input over the ruler (keyboard and screen readers for free; the ticks sit inset by half its thumb so centimetres line up), a typed length (comma or point, 15 to 40 cm counts). The midnight step mark springs to the size's step (GSAP `x`/`y`, ease `spring`), the chart's light slides to its row (`y`, not a background change). Ticks draw themselves on entrance; the tape strip under the opening runs past with the scroll.
- Linked from the footer and the size panel ("Find your size", which closes the panel first: a dialog sits above the page curtain).

## Server warm-up (`src/lib/wake.js`, `src/components/ui/ServerWake.jsx`)
- Render's free server sleeps after 15 minutes. The shell knocks on `/api/health` 1.5 s after the site opens (`warmUp`), so it wakes while the visitor looks around.
- `api()` waits for `wake()` when a call finds the server asleep (network error, 502 or 504, or any answer without our JSON `error`; a 503 with our own `error`, such as uploads not set up, is shown as it is), then repeats the call only when that is safe: GET/PUT/PATCH/DELETE, a POST with `Idempotency-Key`, or a 502/503 (never reached the server). Other POSTs say "The server has just woken up. Try again." Knocking stops after 90 s.
- The notice (indigo, three steps that climb, CSS only in index.css `.wake-note`) shows only while a visitor's call waits, after 0.7 s; then "Ready." for 1.6 s. Bottom left, top on phones (the bag bar is at the bottom). A separate `sr-only` `role="status"` says the words.
- In development without the backend the console shows the knocks as 502s for 90 s; that is expected.

## Micro-motion (5.6)
- Bag chip (`src/components/ui/BagChip.jsx`, in the shell): fixed top right, shown once the bag has a pair, hidden on /bag, /checkout and during the intro. Count = this browser's pairs + a member's account pairs (account and cart code load only after the server answers). New count rolls (CSS `.count-in-*`), its three steps climb once (`.steps-climb`). A page with its own top-right link marks it `data-bag-beside`: the chip sits left of it, or under it when there is no room (phones). CSS only, no Motion in the shell.
- Size panel: the chosen size leaps in an arc into "Your bag" (WAAPI, two layers: outer x, inner y and scale; a child of the dialog, so it is above the shade); the count waits for it (`flying`). "See your bag" closes the panel first.
- `Button busy`: aria-busy, clicks ignored, full strength (not dimmed), three steps climb at its right (`.steps-wait`).

## Back office (`src/pages/admin/`, `/admin`, Phase 6)
- `useAdmin()`: guests go to `/login?next=`, customers see a plain "Not found." (no "Back office" anywhere, like the server's 404), admins the page. Every page sits in `AdminFrame` (indigo bar that compacts on scroll with full motion; tabs in `TABS`, one per step). Admins get a "Back office" link on the logged-in /login view. The bag chip is hidden under /admin.
- Dashboard: `GET /api/admin/stats` gives counts, demo revenue (cancelled orders left out), `byStatus`, `days` (14, Indian time, empty days included), `top` (5 by pairs), `lowStock` (sizes with 3 or fewer), `recent` (6, emails masked by `maskEmail`). `DayChart.jsx`: one series, one axis, bars rise from the baseline, today in clay, tooltip on hover and focus (opens inwards near the edges), table view in a `<details>`.
- Dashboard figures size themselves to their column (container units: `min(1em, 190cqi / characters)` inside a headline-size `dd`, so baselines stay level), so revenues of ₹1 lakh and more stay on one line.
- Shoes (`/admin/products`, `/admin/products/:slug`; `routes/adminProducts.js`): list with type filter and search, edit price, line, description, the shop switch (`active`) and stock per size (the shoe's UK sizes; only changed ones are sent, as `{ uk, stock, was }`, and a stale `was` gives 409 with nothing saved). Name, Hindi name, colours, poses and 3D pictures belong to products.json and its scripts; new shoes are not made here, hiding replaces delete. `npm run seed` overwrites admin edits to texts and prices.
- Pictures: `POST /api/admin/products/:slug/pictures` (multer in memory, one file, 2 MB), `services/pictures.js` checks the first bytes (JPEG, PNG, WebP; never SVG), renames to `kd-` + nanoid, stores on Cloudinary (signed on the server, `CLOUDINARY_*` in .env) or, in development without them, in `backend/.data/uploads` served at `/api/uploads/<name>`; production without Cloudinary answers 503. At most 6 per shoe (checked in the update itself). `api()` sends a `FormData` body as it is.
- ProductEdit sends only the fields and sizes that differ from the loaded shoe (an old tab must not overwrite newer values); nothing changed means no request.
- Show dates with `timeZone: 'Asia/Kolkata'`. The audit target for an account is `Name (masked email)`.
- Audit log (step 6.5): `models/AuditLog.js` + `services/audit.js` (`record`, `inTransaction`). Each admin change writes one row in the same transaction: `product.update`, `picture.add`, `picture.remove`, `order.status`, `user.status`, with `changes: { before, after }` of the changed fields only and a label (slug, order number, name and masked email). Refused and no-op actions and customer cancels write none. Append-only: no update or delete route, and model hooks throw. `GET /api/admin/audit?action=&page=` (`routes/adminAudit.js`, 30 per page, no database ids); guests 401, non-admins 403. A new admin change must record a row.
- Audit page (`/admin/audit`, `pages/admin/Audit.jsx`): a ruled ledger, newest first, action chips (pictures added and removed are separate, as the API takes one action) and pages in the address, Indian time, links to the shoe or order, before and after in plain words; long texts are cut around the first changed letter, with "Show all". Below `lg` the tabs of `AdminFrame` take their own row.
- The shop shows today's values: `stores/live.js` asks `GET /api/products` once per visit after the server is awake; `useLiveProduct(product)` lays price, line, description, sizes, images and `hidden` over the catalogue copy (shop cards, product page, size panel, customizer dock, lookbook prices). The product page keeps the description it opened with (SplitText has split it). Uploaded pictures are not shown on public pages yet.
- Customers (`/admin/users`, `routes/adminUsers.js`): `GET /api/admin/users?q=&status=&page=` (20 per page, masked emails, order counts) and `PATCH /api/admin/users/:id/status` `{ status }`; guests 401, non-admins 403, admin targets 409, bad ids 404. Suspending ends every login of that user; no API ever changes a role (only `npm run create-admin` makes admins).
- The page (`Users.jsx`, "Customers" tab): ledger with status chips, search and pages in the address; Suspend asks in `ConfirmDialog`, Reactivate does not; the result or the server's error is told on that row and takes the focus.
- GSAP takes the ease names (`'stride'`), never the arrays in `EASE` (those are for Motion).
- A page whose content arrives later calls `ScrollTrigger.refresh()` when it does, or triggers measured on the short page never fire.

- `StatusStairs` (`components/shop/`): four stairs placed > packed > shipped > delivered, clay up to the status, the logo's step mark on the current stair hops to the one under the pointer; `small` for list rows. `statusWord`, `placedDay` live there too. `DesignParts` lists a design's changed parts (bag and orders).

## Accessibility (7.4)
- Text: never hide with autoAlpha/visibility; animate opacity, or a clip-path mask where half-faded text could be read. Links and buttons that fade out also get `visibility: hidden` (a `.set` in the timeline) so they leave the Tab order.
- A full-screen or invisible layer over controls is `pointer-events-none` and its controls opt back in; a block that fades out over a header must not take clicks (the product header is `relative z-10`). Check with `elementFromPoint`.
- Anything that moves on its own for more than 5 s needs a pause control (`Marquee paused`, the button in `home/Numbers.jsx`; hidden with reduced motion).
- `RevealText` does nothing with reduced motion.
- The wake note slides away while the focused element is under it (`ServerWake.jsx`); its sr-only status stays.
- Popovers: move focus in on open, close when focus leaves, return focus to the button (`ArButton.jsx`).
- Hotspots: marker > Close > next marker; Close is its own Tab stop only when no visible marker follows; never send Tab back to an earlier element (no keyboard trap, WCAG 2.1.2).
- Keyboard focus on a card that may still be moving: scroll its untransformed li into view (`ProductCard.jsx`). `BagChip` ignores a `data-bag-beside` element that is not shown.
- Check new pages with axe-core (0 violations) and by tabbing through at desktop and phone.

## Backend (`backend/`, Phase 4)
- Run: `cd backend && npm install && npm run dev` → http://localhost:4000 (`/health`). The site reaches it through the Vite proxy (`/api` in `frontend/vite.config.js`), like the Vercel rewrite later. Tests: `npm test` (node:test + supertest), must pass before every backend commit.
- Settings: `backend/.env` (gitignored), dummies in `.env.example`, checked by zod in `src/config/env.js`. With `MONGODB_URI` empty, development starts a private one-member replica set on port 27027 with the installed MongoDB (`src/config/localDb.js`, data in `backend/.data/`, gitignored). Do not touch the owner's MongoDB Windows service (27017).
- Order in `src/app.js`: request id > helmet > no-store > CORS > rate limit > JSON (20 KB) > reject `$`/`.` keys > routes > 404 > errors. New routers go before the 404.
- Every route uses `validate({ params, query, body })` with strict zod schemas and reads only `req.valid`; a part without a schema must be empty.
- Mongoose `sanitizeFilter` is on: our own operators need `mongoose.trusted({ $gte: n })`, or the query is refused (fails safe).
- Throw `HttpError(status, message)` for answers the visitor may see; anything else becomes a plain 500. Never log request bodies.
- `SECURITY.md` lists each protection with its test; add a row with every security change.
- Logins (`routes/auth.js`): the browser first gets `GET /api/auth/csrf` and sends its `csrfToken` as `X-CSRF-Token` on every POST/PUT/PATCH/DELETE. Cookies: `kadam_at` (JWT, 15 min), `kadam_rt` (refresh, path `/api/auth`, rotates), `kadam_csrf`; `__Host-`/`__Secure-` names in production. On 401 the client calls `POST /api/auth/refresh` once (409 = another tab already did: retry).
- Protected routes use `authenticate({ sessions, cookies })` and read `req.user` (loaded from the database each time); admin routes add `requireAdmin` (404 for others). Rate limits per route come from `limit`, `byEmail`, `byUser` and are created inside the router, so every app has its own counters.
- Products: `GET /api/products` (`type`, `q`, `minPrice`, `maxPrice`, `size`, `sort` featured|price-asc|price-desc|name, `page`, `perPage`) and `GET /api/products/:slug`. The database is filled from `frontend/src/data/products.json` by `cd backend && npm run seed` (keeps stock; `-- --stock` resets it); `npm run dev` seeds an empty development database by itself. Part lists per type are in `src/schemas/product.js` (`PARTS`), checked against the model JSONs by a test.
- Cart (`/api/cart`: GET, `PUT /items {slug, uk, qty, design}` sets a line, `DELETE /items?slug&uk&design`, `POST /merge {items}` for the guest bag) and wishlist (`/api/wishlist`, `PUT`/`DELETE /:slug`). Lines are identified by slug + UK + design code (null = as made); the answer always carries today's prices, `subtotal`, `pairs`, and per line `available`/`problem`. Merge caps at the stock and lists `skipped` lines. Tests share `test/helpers.js` (`useDatabase`, `visitor`).
- Orders (`/api/orders`): `POST {addressId} | {address}` with header `Idempotency-Key` (the browser makes one UUID per checkout attempt; the same key returns the same order, 200 instead of 201), `GET` (10 per page), `GET /:orderNo` (`KD` + 10 characters). Checkout runs in `session.withTransaction` (not Mongoose's `connection.transaction`: its retry reset fails on strict schemas). Addresses: `/api/me/addresses` (GET, POST, PATCH/DELETE `/:id`, at most 5). Every order has `demo: true`; no payment anywhere.
- Designs (`/api/designs`: GET, `POST {slug, code, title}` (the same design again returns the saved one), `PATCH`/`DELETE /:id`) and the public `GET /api/share/:shareId` (nanoid 21; answers only slug, name, hindi, type, code: the browser turns the code into colours with `readDesign`). The code rule is `designCode` in `schemas/cart.js`, shared with the cart.
- `placeOrder` re-checks inside its transaction that the account is still active (401, as `authenticate` answers).
- A POST without a CSRF token answers 403 before the login is checked; test 401 with a GET.
- Admin: `routes/admin.js` guards all of `/api/admin` (authenticate + `requireAdmin`, which answers `nothingHere()`, the same 404 as an unknown address), except `/orders`, `/users` and `/audit`, which answer logged-in non-admins 403 (owner's decision). `GET /stats`, `/products`, `/orders`, `/users`, `/audit`; Phase 6 adds the rest there.
- Order status (step 6.4a): `routes/adminOrders.js` (list, detail, `PATCH { status }`) and `POST /api/orders/:orderNo/cancel` both go through `services/orderStatus.js`: one stair forward, cancel only from placed or packed, restock in the same transaction, cancelling twice is a 200 that changes nothing.
- Errors: a router or parser error with a 4xx status answers that status with a fixed message (a badly encoded address: 400); searches refuse control characters (`search()` in schemas/product.js).
- Admin account: `cd backend && npm run create-admin` reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` from `.env` (`src/services/admin.js`). No default password; weak ones (`weaknesses()`) warn in development and are refused in production. Re-running promotes the account, changes its password and ends its logins. It never prints the password.
- `test/security/attacks.test.js` holds the brief's nine attacks; keep it passing and add new attacks there. `SHOW_ERRORS=1 npm test` prints the server's errors behind a 500.
- `JWT_SECRET` is required in production; empty in development means a new random one at each start (logins end on restart).
- mongodb-memory-server's install script is not needed: use `npm ci --ignore-scripts` if it hangs.

## Deployment (live since 24 December 2026)
- Live: https://kadam-black.vercel.app (Vercel Hobby, project `kadam`, root folder `frontend`, Node 24, connected to GitHub: a push to main deploys). Backend: Render free web service `kadam-api` (https://kadam-api-7h5a.onrender.com, Singapore, root `backend`, auto-deploy on push). Database: Atlas M0 `Cluster0` (Mumbai), user `kadam-app` with readWrite on `kadam` only, network 0.0.0.0/0.
- Secrets live only on Render/Vercel and in the owner's private file outside the repo. Atlas SRV lookups fail from this Windows machine (`querySrv ECONNREFUSED`): run seed and create-admin locally with the standard `mongodb://` address from `atlas clusters describe`.
- `frontend/vercel.json`: `/api` goes to Render with the secret header (`routes` transform, `ORIGIN_SECRET`; `routes` may sit next to `rewrites` and `headers`), SPA fallback (not for assets, models, products, looks, story), security and cache headers.
- Site CSP has no `unsafe-inline`: `blob:` in connect-src is for model textures, the style hash is Motion's empty `<style>`. A new outside source or a library that injects styles needs a check against the built site with these headers.
- In production the API needs `ORIGIN_SECRET` (403 without it, except `/health`); per-IP limits count `X-Real-IP` only after the secret matches. `TRUST_PROXY=1`.
- `VITE_SITE_URL` (public) makes og:image absolute at build time; a value that is not an http(s) address stops the build. No og:url or canonical: one index.html serves every route. Node 24.x in both `engines`.
- Models and pictures are cached for 7 days under fixed names.
- `backend/test/vercelConfig.test.js` guards vercel.json (secret only as `$ORIGIN_SECRET`, header name matches the backend, SPA fallback skips asset folders, CSP essentials). Vercel allows `routes` next to `rewrites`/`headers` (docs, October 2026); with both, `src` matching is case-sensitive.
- Orders: at most 3 open (placed or packed) per account and 10 pairs per order (`schemas/cart.js`); a test that places more must ship or cancel some first.
- The idempotency fallback covers everything after the first key lookup, the cart read included: any error there first looks for the order by key (same user and key only); real 409s still reach the visitor.
- Change-password refuses the account's own email (checked in the route, message OWN_EMAIL) and logs a wrong current password as `password-check-failed` (masked email).
- `rejectOperators` also refuses bodies nested deeper than 20 levels (400).
- Security events go through `securityEvent(req, event, more)` (`lib/securityLog.js`): never a password, token, cookie, body or whole email. It writes with `log.info`; tests pass a log without it.
- A login ends 30 days after it began (`FAMILY_DAYS`). End logins only with `endFamily`/`endAllFor`: they mark used-up rows too, which a refresh under way checks.
- New passwords are refused if one repeated character, a straight run or in `backend/src/data/common-passwords.txt` (signup, change, create-admin).
- cookie-parser turns `j:` cookie values into objects: auth code reads only string cookies (others count as missing).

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
- [x] 0.6 Three directions compared, design system chosen and written, logo files in final colours
- [x] 0.7 Motion system: shell with smooth scroll, cursor and page transitions; RevealText, Marquee, CountUp (covers plan step 1.4)
- [x] 0.8 /brand page and site footer. Phase 0 finished, cost ₹0
- [x] 1.1 Hero: shared 3D stage, the shoe lands and climbs the stairs with scroll (`src/pages/home/Hero.jsx`)
- [x] 1.2 Living sky: sun and warm air in stepped blocks, sunset with scroll, pointer heat
- [x] 1.3 Floating dust, landing dust, glow, film grain
- [x] 1.5 Kinetic headline: jumps and lands with the shoe, leans with speed, new word per stair (1.4 was done in 0.7)
- [x] 1.6 Intro loader: saffron staircase tied to the real download, logo flies to the header
- [x] 1.7 Mobile pass: Lighthouse mobile from 37 to about 80, first text in the HTML, sideways phones. Phase 1 finished, cost ₹0. Not yet tried on a real phone
- [x] 2.1 Night rises like stairs, then the camera flies through four shots (side, sole, heel, top)
- [x] 2.2 Words for each shot: masked titles, giant Hindi words behind the shoe, staircase progress with jump buttons
- [x] 2.3 Callouts attached to the shoe with self-drawing lines, region highlight, shape behind the shoe that morphs
- [x] 2.4 Colour switcher: morning slides in, the shoe lands on a block, three colour scenes
- [x] 2.5 The shoe climbs the 3D word KADAM, two moving text bands, rolling numbers
- [x] 2.6 Stairs grow between sections, the chosen shoe climbs them into the footer. Phase 2 finished, cost ₹0. Not yet tried on a real phone
- [x] 3.1 Catalogue of eight shoes, product pictures taken by a script
- [x] 3.2 Shop page: stair grid, filter with Flip, ripple between two pictures
- [x] 3.3 Cards open into their page and close again; full turn, scroll zoom, description word by word, next shoe
- [x] 3.4 Viewer: drag with inertia, five views, zoom, dial, arrow keys, "Drag" cursor label
- [x] 3.5 Hotspots: six markers stay on the turning shoe and hide behind it, cards with the part's colour, Escape, region light
- [x] 3.6 Glass size panel: dialog, size mark that glides, stock hints, shake without a size, guest bag in the browser
- [x] 3.7 AR: "See it on your floor" opens Quick Look (iPhone) or Scene Viewer (Android) at real size with baked files; QR popover on computers. Not yet tried on a real phone
- [x] 3.7b Chelsea boot and loafer models: built, recolourable by part, KADAM mark (boot heel, loafer insole), artist's marks painted out, credits. Shown only in /lab/model so far
- [x] 3.7c Sixteen shoes in three types: four boots and four loafers, shop filter by type, product pages switch the 3D model, hotspots and AR files per type, bolder Geru
- [x] 3.8 Customizer "Split seam": drag a seam across the live shoe to compare yours with the original, 16 colours, click a part on the shoe, share link, bag with design; size panel text per type
- [x] 3.9 Lookbook: one day in four looks that travel sideways (pinned, scrubbed, draggable), stepped seams, giant Hindi words, pictures rendered from our own shoes. Phase 3 finished, cost ₹0
- [x] 4.1 Backend server and hardening: Express 5, env checks, helmet, CORS, rate limit, operator and size checks, strict validation, safe errors, local replica set for transactions, 13 tests, SECURITY.md
- [x] 4.2 Accounts: signup, login, rotating refresh with reuse detection, logout, password change, /api/me, CSRF, rate limits by IP and email, 27 tests
- [x] 4.3 Products API: list with type, price, size, search and sort, one product by slug, seed from products.json, 38 tests
- [x] 4.4 Cart and wishlist: server cart with prices looked up on every read, stock and design checks, guest bag merge, wishlist, 47 tests
- [x] 4.5 Orders: demo checkout in one transaction, stock falls atomically, idempotency key, price copies, saved addresses, private orders, 55 tests
- [x] 4.6 Saved designs and share links: save, rename, delete, public nanoid links that show only the design, limits, 62 tests
- [x] 4.7 Security tests: the brief's nine attacks against the whole app, all fail safely; two leaks found and fixed; admin guard; 71 tests. Phase 4 finished, cost ₹0
- [x] 5.1 Login and signup pages: staircase form with a hopping step marker, field errors, show password, logged-in view, API client with CSRF and refresh, session check without console errors, safe ?next=
- [x] 5.2 Bag page: guest bag priced by the server, account bag with merge at login, stepper, remove with undo (Flip), sliding digits, floating total on phones
- [x] 5.3 Checkout (saved or new address, idempotent demo order, saffron fill while placing) and orders pages (list, order with status staircase, confirmation)
- [x] 5.4 Size guide: saffron measuring tape with a slider and a typed length, the step mark springs to your UK size, chart with a sliding light, how to measure, fit per shoe type
- [x] 5.5 Server warm-up: the site knocks on the sleeping free server when it opens, calls wait for it and retry when safe, a small climbing-steps notice while a visitor waits
- [x] 5.6 Micro-motion: bag chip with rolling count and climbing steps, the chosen size leaps into the bag, busy buttons. Phase 5 finished, cost ₹0
- [x] 6.1 Create-admin script: admin from .env, weak passwords warned (refused in production), promotes and ends old logins, 78 tests
- [x] 6.2 Admin dashboard: ledger of four figures, 14-day chart that rises from its baseline, orders by status, best sellers, sizes running low, newest orders with masked emails; customers get Not found; 80 tests
- [x] 6.3 Admin shoes and pictures: list, edit price, texts, stock and the shop switch, uploads checked by their bytes and renamed (Cloudinary or local in development), shop reads today's values; 86 tests
- [x] 6.4a Admin orders API: list, detail, one-stair status moves, atomic idempotent cancel with restock (admin and customer), 93 tests
- [x] 6.3b Stock edits can no longer overwrite newer stock (changed sizes only, checked against the stock seen, 409 if it moved), 96 tests
- [x] 6.4b Admin orders pages: list with status filter, number search and pages; order page moves one stair at a time and cancels with a confirm dialog; customers can cancel their own order while placed or packed
- [x] 6.4c Admin customers: list with masked emails, search and status filter, suspend (ends every login) and reactivate, no role changes through the API, bad input never a 500; 101 tests
- [x] 6.5 Audit log: every admin change (shoes, pictures, orders, customers) saved in the same transaction as a row nobody can edit or delete; /admin/audit shows what changed; 108 tests
- [x] 6.6 Saved designs, share links and wishlist: Save design in the customizer, /d/:shareId opens a shared design, designs and wishlist on the logged-in /login page, a heart on the product page; 111 backend tests
- [x] 6.7 Phase 6 review fixes: shoe edits send only changed fields, short emails stay masked, suspended checkout refused, Indian time on orders, admin page fixes, 111 tests
- [x] 6.8 Step 6.6 review fixes: the "Saved." card sits above the dock, share buttons name their design, wishlist errors show in their row, expired logins and already deleted designs handled, 121 tests
- [x] 7.1 Designed 404 page: "Wrong step." with a missing stair you can put back, the step mark falls and climbs again; a calm reload page if a page crashes
- [x] 7.2 ScrollTrigger error on /brand fixed: timeline triggers no longer use `once` (brand rules, shop, lookbook, brand lab), so switching reduced motion mid-page is safe
- [x] 7.5 Security run: npm audit clean in all three folders, production headers and cookies checked, secret scan of the full history clean, admin attack tests extended, 119 tests
- [x] 7.7 OWASP fixes (owner approved K-01 to K-07, K-09, K-11, K-12): order caps (3 open orders, 10 pairs), deep-JSON refusal, refresh cannot outlive a logout, 30-day login, security log lines, stronger password rules, COOP header, demo-data notes, 129 tests
- [x] 7.7b Crafted cookies can no longer cause a 500 (treated as missing), 130 tests
- [x] 8.2 Deployment files: vercel.json (API rewrite with a secret header, SPA fallback, strict CSP, cache headers), full share-picture address from VITE_SITE_URL, Node 24, 112 tests. Nothing deployed, cost ₹0
- [x] 8.2b Guard test for vercel.json (secret header, SPA fallback, CSP), 117 tests
- [x] 8.1 README: pitch, demo notice, 8 screenshots in docs/screenshots, features, stack, security summary, ₹0 checklist, how to run, credits, status. Live address and licence still to fill
- [x] 8.6 Deployment guide: docs/DEPLOY.md, the owner's own steps (Atlas M0, optional Cloudinary, Render free, Vercel Hobby, no card anywhere) with checks after deploying and troubleshooting; nothing deployed
- [x] 8.3 Cost checklist: free limits of Vercel, Render, Atlas, Cloudinary and GitHub, checked on their own pages on 23 December 2026, with what happens at each limit (docs/DEPLOY.md), cost ₹0
- [x] 7.4 Accessibility pass (WCAG 2.2 AA): night-story buttons and hero logo clickable, pause button for the moving bands, AR popover and hotspot keyboard order without loops, wake note steps away from focus, headings stay readable to screen readers, product header clickable over the fading name; axe clean on 7 pages at desktop and phone
- [x] 7.8 Phase 7 review fixes: a same-key retry gets its order back even if it commits mid-request, the account email is refused as a new password, wrong current passwords are logged, the bag stops checkout above 10 pairs, the crash page links home; 131 tests
- [x] 7.3 Speed check: Lighthouse on the production build for 10 pages (accessibility 100 everywhere, desktop 98-100 except home 81-88, phone 76-96 except home 62-68); the home page scores the same as before 7.4, so no regression; no outside requests, at most 2 WebGL contexts. Phase 7 finished, cost ₹0
- [x] 8.4 Pre-push scan: no secrets or private files in the whole history, .env files ignored and never committed, npm audit 0 in all three folders, no file over 5 MB
- [x] 8.7a Final review fixes: README status made true, upload "not set up" message shown instead of "waking", cancelled orders say so on their confirmation, no GSAP warning on an empty checkout, distinct saved-design names, the admin chart counts the whole oldest Indian day; 131 tests
- [x] 8.7b README screenshots retaken (three settled phones, tidy dashboard); dashboard figures shrink to fit their column, so ₹1 lakh and more stays on one line
- [x] 8.5 Pushed to https://github.com/vermakishu834/kadam: every commit uses the GitHub noreply address (old history rewritten before the first push, backup bundle kept outside the repo), MIT licence. Phase 8 finished, cost ₹0
- [x] Deploy (owner asked for it): live at https://kadam-black.vercel.app on Vercel Hobby + Render free + Atlas M0, no card; 3D models load on laptop and phone sizes; cost ₹0
- [ ] Phases 1–8: see docs/PLAN.md section 10 and `PLAN.md`
