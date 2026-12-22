---
version: 1
slug: "frontend-src-pages-bag"
primary_target: "frontend/src/pages/bag"
related_targets: []
---

# Bag (/bag)

Scope: new page inside the established KADAM world (tokens in frontend/src/styles/index.css, Button, Footer, StairEdge, RollingNumber). Mode: Operate.
Audience: pretend shoppers checking what they are about to buy; recruiters judging whether the store behaves like a real one (server prices, stock, merge at login).
Job: see every pair with its size, colours and today's price; change the number of pairs or remove a line (with Undo); see the subtotal; go on to checkout (5.3) or log in first. Guests: the bag in this browser, priced from the server. Members: the server cart; the guest bag merges into it at login and skipped lines are explained.
Constraints: no price ever comes from the browser; motion on transform/opacity/clip-path only; reduced motion keeps every state; WCAG 2.2 AA; phones first-class. Owner delegated the layout choice.

## Direction contract

THESIS: Every pair stands on its own colour. Each line is the shoe on its product's card surface, with the facts beside it on rice, and the money lands on an indigo panel with a stepped corner where the digits roll. It refuses the category default of a grey table of thumbnails with a white summary box.

OWN-WORLD: Rice page, midnight text; picture boxes in each product's own surface (clay, indigo, saffron, night) with the logo notch; Anek names and subtotal, Figtree facts; square quantity stepper with 2px midnight frame; summary on indigo with the saffron Button; clay for the accent word, alert red only for problems.

STORY: The visitor sees "Your bag" and how many pairs, scans each pair (picture, name, size, colours, price), steps the quantity up or down and watches the subtotal roll, removes one and can undo it, then presses "Go to checkout" (or "Log in to check out").

FIRST VIEWPORT: Logo top-left; "Your bag" headline with the pair count; lines in the left two thirds (picture box 9rem wide on desktop, 6rem on phones); the indigo summary on the right, sticky, with subtotal and the main action. Phones: the summary follows the lines, and a slim bar with subtotal and the action stays pinned at the bottom.

FORM: Colour-stand lines with an indigo ledger, first of five derived structures (colour-stand lines, plain table, receipt strip, card grid, drawer). seed: none (pinned) "decide design questions yourself" (owner's standing delegation).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
