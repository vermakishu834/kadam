---
version: 1
slug: "frontend-src-pages-account"
primary_target: "frontend/src/pages/account"
related_targets: []
---

# Account: log in and sign up (/login, /signup)

Scope: two new pages inside the established KADAM world (Kesar by day, tokens in frontend/src/styles/index.css, Button, Footer, StairEdge). Mode: Operate.
Audience: pretend shoppers completing a task first; recruiters judging craft and security second.
Job: log in or make an account in seconds, with password managers working, errors next to their fields, and the session kept by cookies (CSRF token, automatic refresh). Already logged in: say so, continue or log out.
Constraints: WCAG 2.2 AA, visible labels, no placeholder-only fields, motion on transform/opacity/clip-path only, reduced motion keeps every state, phones first-class. Owner delegated the layout choice (memory: decide design questions yourself).

## Direction contract

THESIS: The form is a staircase. Each field is one step, indented forward like the logo's stair arm, and a small clay step marker hops to the field you are on and finally onto the button. It refuses the category default of a centred card or a split screen with a stock photo.

OWN-WORLD: Rice page, midnight text, clay for the marker and the one accent word, indigo stepped submit button (the existing Button), square fields with a 2px midnight frame and no radius, Anek headline, Figtree labels, alert red only for errors; a saffron three-step stair shape stands under the form on wide screens.

STORY: The visitor reads one short line ("Step back in." or "Take the first step."), fills two or three steps, presses the button and lands where they came from; errors appear under the field that caused them and the step shakes once.

FIRST VIEWPORT: Logo top-left; headline and one lead line in the left half; the staircase form in the right half, first field level with the headline, button on the last step; switch link (log in / make an account) under the lead. Phones: headline, then the stairs with small indents, button fully visible without scrolling on 390x844.

FORM: Staircase form, first of five derived structures (staircase form, split panel, centred card, one-field-at-a-time, pass card). seed: none (pinned) "decide design questions yourself" (owner's standing delegation).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
