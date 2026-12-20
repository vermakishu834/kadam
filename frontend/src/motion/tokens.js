// Motion design tokens. Use these instead of inventing a new number in every component.

export const DURATION = {
  tap: 0.15, // press feedback
  quick: 0.3, // hover, small UI
  base: 0.6, // most entrances
  slow: 1, // headlines, large shapes
  scene: 1.6, // logo intro, page transitions
};

export const STAGGER = { chars: 0.02, items: 0.06, blocks: 0.1 };

// Cubic bezier control points. styles/index.css repeats them for CSS transitions.
export const EASE = {
  stride: [0.22, 1, 0.36, 1], // arrives fast, settles slowly: entrances
  push: [0.65, 0, 0.35, 1], // slow, fast, slow: things that travel or wipe
  spring: [0.34, 1.4, 0.64, 1], // goes slightly too far, then returns: hover and taps
  exit: [0.55, 0, 1, 0.45], // starts slowly, leaves fast: things going away
};
