---
version: 1
slug: "frontend-src-pages-checkout"
primary_target: "frontend/src/pages/checkout"
related_targets: []
---

# Checkout (/checkout)

Scope: new page inside the established KADAM world (tokens in frontend/src/styles/index.css, Button, Field from the account pages, Footer). Mode: Operate.
Audience: pretend shoppers finishing a demo order; recruiters checking that a real checkout flow works end to end (saved addresses, idempotent order, stock that falls).
Job: choose a saved address or type a new one (optionally save it), see exactly what is being ordered and the total, place the demo order once, land on the order's page. Errors say what is wrong and how to fix it (sold out since, bag changed in another tab, server asleep).
Constraints: members only (guests go to log in and come back); the browser never sends prices; one Idempotency-Key per attempt so a double click or retry gives one order; nothing is charged and the page says so; WCAG 2.2 AA; motion on transform/opacity/clip-path only.

## Direction contract

THESIS: The last step is a step. The address sits on rice as a short staircase of fields, the order waits on an indigo ledger with the logo's notch, and placing it drops a saffron step under the button that fills as the server answers. It refuses the category default of a three-step wizard with a progress bar and a payment form.

OWN-WORLD: Rice page, midnight text, square 2px fields from the login pages, saved addresses as square choice tiles whose chosen tile takes a clay step mark, indigo ledger with Anek total and saffron Button, alert red only for problems.

STORY: The visitor reads "Last step.", picks the address (or types one), checks the pairs and the total on the ledger, presses "Place demo order", sees the button say it is placing, and arrives on the order page with a confirmation.

FIRST VIEWPORT: Logo top-left; "Last step." headline; address choices or form on the left two thirds; the ledger on the right, sticky, with the pairs, total and main action. Phones: form first, ledger after it.

FORM: Address staircase with an indigo ledger, first of five derived structures (staircase + ledger, single column receipt, wizard, accordion, split sheet). seed: none (pinned) "decide design questions yourself" (owner's standing delegation).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
