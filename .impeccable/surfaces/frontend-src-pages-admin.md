---
version: 1
slug: "frontend-src-pages-admin"
primary_target: "frontend/src/pages/admin"
related_targets: ["backend/src/routes/admin.js"]
---

# Admin back office (/admin, Phase 6)

Scope: new pages inside the established KADAM world. Mode: Operate.
Audience: the owner running the demo shop; recruiters checking that the admin area is real, server-guarded (customers get the same "Not found" as an unknown address) and well built.
Job (6.2 dashboard): see at a glance how the shop stands: demo revenue, orders, customers, shoes on sale; the last 14 days; orders by status; best sellers; sizes running low; the newest orders. Later steps add products, orders, users and the audit log as tabs.
Constraints: admins only (role from the database); emails masked; every number is a demo number and says so; WCAG 2.2 AA; one-axis charts with a table view; motion on transform/opacity/clip-path only.

## Direction contract

THESIS: The back office is the ledger behind the staircase. A calm rice page ruled like an account book, an indigo bar that compacts as you scroll, and one authored moment: the 14 days rise as a row of indigo steps from the baseline, today's step in clay. It refuses the category default of rounded white cards with drop shadows, gradient KPI tiles and donut charts.

OWN-WORLD: Rice page, midnight text, Anek numbers with tabular figures, ruled rows (border-fg/15), square corners, the logo's step mark as the only ornament; indigo header with saffron mark and rice words; status words from StatusStairs; alert colour only for sold-out sizes.

FIRST VIEWPORT: Indigo bar (logo, "Back office", tabs, "To the shop"); headline "The shop today." with the demo note; the four figures as one ruled ledger row; the 14-day chart.

MOTION: Entrance: short fades (0.3 s, stride) and the bars growing from the baseline (stagger 0.02). Scroll: the header compacts (logo scales down, bar slides up by its padding). Interaction: rows tint under the pointer (opacity layer), bars light clay with a tooltip on hover and focus.
