---
version: 1
slug: "frontend-src-pages-orders"
primary_target: "frontend/src/pages/orders"
related_targets: []
---

# Orders (/orders, /orders/:orderNo)

Scope: new pages inside the established KADAM world. Mode: Operate.
Audience: members checking what they ordered; recruiters checking private order history (another person's order is a 404) and the demo status story.
Job: list my orders (number, date, pairs, total, status), open one: its pairs with pictures and designs, the address copy, totals and where it is on its way (placed, packed, shipped, delivered, or cancelled). Right after checkout the order page opens with the confirmation.
Constraints: members only; order numbers grant nothing; every order is a demo and says so; WCAG 2.2 AA; motion on transform/opacity/clip-path only.

## Direction contract

THESIS: An order climbs. Its status is a four-step staircase (placed, packed, shipped, delivered) drawn like the logo's steps, filled clay up to where the order stands, and the confirmation lands as a saffron block that the order number climbs onto letter by letter. It refuses the category default of a grey table with coloured status pills and a dotted horizontal tracker.

OWN-WORLD: Rice page, midnight text; order rows as full-width ruled lines with the order number in Anek; the status staircase in clay on rice (night outline for steps not reached); confirmation on saffron with midnight text; pictures on each product's own surface.

STORY: List: the visitor scans the rows, sees the newest first with its status step, opens one. Order page: reads the number and date, sees the staircase, the pairs and the total, the address; after checkout the saffron confirmation says it is placed first.

FIRST VIEWPORT: List: logo, "Your orders." headline, rows. Order page: logo, back link, order number headline with date, the staircase, then pairs left and totals plus address right.

FORM: Ruled rows and a status staircase, first of five derived structures (staircase timeline, horizontal tracker, card grid, table, receipt). seed: none (pinned) "decide design questions yourself" (owner's standing delegation).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
