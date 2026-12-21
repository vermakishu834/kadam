# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: recruiters and developers judging the craft.** They open the site from a CV, a portfolio link or GitHub, often on a laptop and sometimes on a phone, and decide within a minute or two whether the author can build polished 3D, WebGL and motion work on the web. The owner wants a **creative developer** role (studios, agencies, brand sites). When this audience and the shoppers below pull in different directions, this audience wins.
- **Secondary: the pretend shoppers the store is written for.** 18 to 32, urban India (Mumbai, Bengaluru, Delhi, Pune), design-aware and mobile-first. Their job: see a shoe, believe in it, pick a colour and a size, and buy. Every page must still make sense to them, so the store reads as a real one.

## Product Purpose

KADAM is a portfolio project (B.Sc. IT) built as a complete brand and store for an invented Indian footwear label. It exists to prove creative-developer skill end to end: brand identity, a 3D product told through scroll, a working shop, a secure backend and an admin. Success means a recruiter remembers it and invites the owner to interview, and the owner can explain every technique in it.

It is a demo only: not a real store, no real orders or payments.

## Positioning

A modern Indian footwear label with global design standards that speaks about movement, not heritage nostalgia. Idea in one line: KADAM turns one step into momentum ("kadam" means "step" in Hindi). As a portfolio piece, the claim others cannot copy is that one real-time 3D shoe carries the whole site: the same model is the hero, the scroll story, the colour switcher, the shop's viewer and (planned) the customizer, recoloured live by a custom shader.

## Operating Context

- Judged in a desktop browser first, then on a phone; often only the home page and one or two more pages get looked at.
- The owner explains the work in interviews, so techniques must be nameable and honest.
- Built at zero cost: free packages and free tiers without a card, now and later. No paid, AI or LLM APIs, no freemium design SaaS.

## Capabilities and Constraints

- Built: brand guide (`/brand`), home page with the 3D scroll story, shop (`/shop`), product pages (`/product/:slug`) with a 360° viewer, hotspots and a size panel, guest bag kept in the browser.
- Planned (see `docs/PLAN.md`): AR on phones, customizer, lookbook, backend (Express, MongoDB, JWT auth), bag, checkout and orders, size guide, admin, quality and security audit, deployment guide.
- Catalogue: one shoe model in eight colourways (`frontend/src/data/products.json`), prices in whole rupees, invented stock.
- Never use a real shoe brand's name, logo or designs, and never copy another site's layout, text or artwork.
- Undecided: final hosting accounts (the owner sets them up; deployment is never done for them).

## Brand Commitments

- Name: KADAM, with the Hindi word कदम.
- Personality: confident, precise, kinetic, warm, unshowy. Keywords: Step, Momentum, Precision, Rhythm, Rooted.
- Voice: short, active sentences ("Take the step."), never hype ("Revolutionising footwear").
- Logo: "Climb", a K whose arm is a three-step staircase, with a custom wordmark (`scripts/brand/logo.mjs`, outputs in `frontend/src/assets/brand/`). Never re-space or redraw it by hand.
- Indian without cliché: no lotus, paisley, peacock or tricolour. Avoid swooshes, shoe silhouettes, wings and parallel slanted stripes.
- Required credits: "Shoe model © 2021 Shopify, CC BY 4.0, modified." and "Demo project for portfolio purposes. Not a real store. No real orders or payments."

## Evidence on Hand

- Real assets: the 3D shoe model (`frontend/public/models/`), product pictures rendered from it (`frontend/public/products/`), story stills (`frontend/public/story/`), logo files.
- No real customers, reviews, testimonials, press, sales figures or partner brands exist. Never invent them. Every number shown on the site must be true (for example the model's triangle count).

## Product Principles

1. **Craft is the message.** Every section should be something a creative developer would be proud to explain in an interview.
2. **One shoe, many lives.** New features reuse the single live 3D shoe instead of adding pictures or second models.
3. **A believable store.** Showpieces never break the basics a shopper expects: clear prices, sizes, stock and a way back.
4. **Honest demo.** Nothing fake that could pass for real: no invented reviews, no real payments, clear demo notices.
5. **Zero cost, lasting.** Nothing that could ever send the owner a bill.

## Accessibility & Inclusion

- WCAG 2.2 AA on every page: contrast, full keyboard use, screen-reader labels, visible focus.
- Reduced motion: simple fades, the 3D stays still but present, no content removed.
- Mobile-first audience: every feature must work by touch and on mid-range phones (lighter effects there).
- Hindi text carries `lang="hi"`.
