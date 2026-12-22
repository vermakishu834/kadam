---
version: 1
slug: "frontend-src-pages-customize"
primary_target: "frontend/src/pages/customize"
related_targets: []
---

# Customizer (/customize/:slug)

Scope: new page inside the established KADAM world (Kesar by day, tokens in frontend/src/styles/index.css). Mode: Experience.
Audience: recruiters judging 3D craft first; pretend shoppers second.
Job: change any part of any of the 16 shoes to one of 16 curated colours, compare with the original, add it to the guest bag with a size, copy a link that reopens it.
Constraints: one shared 3D canvas, max 2 WebGL contexts, transform/opacity/filter/clip-path only, reduced motion keeps 3D still, WCAG 2.2 AA, phones first-class.
Owner answers: curated range of colours; bag + share link; avoid "looks like a form", "shoe too small", "too slow to try", "hard on phones".

## Direction contract

THESIS: Every change is a before-and-after. One live shoe is cut by a seam the visitor drags: the shoe as we made it on one side, theirs on the other. It refuses the category default of a small product beside a form of dropdowns.

OWN-WORLD: The page splits into the product's own card surface (left) and rice (right) along the seam. Anek display names ("Kesar" / "Yours" in clay), stepped handle and buttons with logo notches, square swatches in a single row, part tabs with an underline that travels, no radius, no glass.

STORY: The visitor sees the original and "Yours" side by side, picks a part (tab or click on the shoe), taps a colour, watches it glide in on their half, drags the seam to compare, then adds it to the bag or copies the link.

FIRST VIEWPORT: Shoe at about 70% of the width across the middle; full-height seam with a stepped handle at the centre; names top-left and top-right; part tabs, the 16 swatches, price, Start over, Copy link and Add to bag in a rice dock across the bottom (phones: stacked). Adaptation from the sketch, for contrast: controls over the split would vanish when the seam crosses a night or indigo side.

FORM: Split seam, lead of the second surface roll. seed: none (pinned) "Split seam (Recommended)".

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
