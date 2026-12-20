import { bar, circle, clip, cut, move, poly, rect, scale, softPoly, union, word } from './geometry.mjs';

const halfDisc = (x, y, r) => clip(circle(x, y, r), rect(x, y - r, x + r, y + r));

// ---------- 1. Stride: every A is caught mid-step ----------
const stride = (() => {
  const K = union(
    rect(0, 0, 22, 100),
    poly([20, 38], [49, 0], [79, 0], [47, 42], [80, 100], [52, 100], [31, 63], [22, 74.5], [20, 74.5]),
  );
  // The back leg has left the ground; the front leg is planted with its foot forward.
  const A = () =>
    union(
      clip(bar(40, 0, 8, 100, 25), rect(-20, 0, 120, 76)),
      bar(40, 0, 72, 100, 25),
      poly([64, 79], [90, 79], [101, 100], [64, 100]),
    );
  const D = cut(union(rect(0, 0, 36, 100), halfDisc(36, 50, 50)), rect(22, 20, 36, 80), halfDisc(35.9, 50, 30));
  const M = union(
    bar(34, 0, 8, 100, 25),
    clip(union(bar(34, 0, 66, 100, 25), bar(90, 0, 58, 100, 25)), rect(0, 0, 130, 76)),
    bar(90, 0, 116, 100, 25),
  );
  return { word: word([K, A(), D, A(), M], [3, 7, 3, 6]), small: [K] };
})();

// ---------- 2. Ascent: solid letters, one cut, one level higher each time ----------
const ascent = (() => {
  const levels = [80, 65, 50, 35, 20];
  const gap = 8;
  const slit = (y) => rect(-50, y - gap / 2, 900, y + gap / 2);
  const K = poly([0, 0], [36, 0], [36, 26], [50, 0], [88, 0], [62, 46], [88, 100], [50, 100], [36, 79], [36, 100], [0, 100]);
  const A = poly([30, 0], [64, 0], [94, 100], [0, 100]);
  const D = union(rect(0, 0, 38, 100), halfDisc(38, 50, 50));
  const M = poly([0, 0], [36, 0], [54, 36], [72, 0], [108, 0], [108, 100], [76, 100], [76, 66], [64, 88], [44, 88], [32, 66], [32, 100], [0, 100]);
  const letters = word([K, A, D, A, M], [1, 5, 0, 5]);
  return { word: letters.map((l, i) => cut(l, slit(levels[i]))), small: [cut(K, rect(-9, 74, 99, 84))] };
})();

// ---------- 3. Climb: a K whose arm is a staircase ----------
// Three equal steps: 24 wide, 18 high.
const climb = [
  poly(
    [0, 0], [28, 0], [28, 36], [52, 36], [52, 18], [76, 18], [76, 0], [100, 0],
    [100, 27], [66, 52], [100, 100], [65, 100], [40, 65], [28, 65], [28, 100], [0, 100],
  ),
];

// ---------- 4. Tread: K pressed out of rubber blocks ----------
// Grooves are all 8 wide and staggered, like the blocks of a real sole.
const tread = [
  softPoly(5, [0, 0], [30, 0], [30, 62], [0, 62]),
  softPoly(5, [0, 70], [30, 70], [30, 100], [0, 100]),
  softPoly(5, [38, 24], [56, 0], [96, 0], [60, 48], [38, 48]),
  softPoly(5, [38, 56], [60, 56], [96, 100], [58, 100], [38, 76]),
];

// ---------- 5. Landing: climb, then land ----------
const landing = (() => {
  const t = 20;
  // Symbol: the wall, and a figure stepping up onto a ledge.
  const symbol = [
    rect(0, 0, 24, 100),
    poly([33, 50], [70, 0], [108, 0], [108, 24], [82, 24], [64, 48], [104, 100], [72, 100]),
  ];
  const K = union(rect(0, 0, t, 100), poly([18, 46], [52, 0], [84, 0], [84, t], [62, t], [44, 45], [84, 100], [59, 100], [31, 62], [18, 78]));
  const A = cut(
    poly([0, 100], [42, 0], [82, 0], [82, 100], [62, 100], [62, 80], [31, 80], [22.5, 100]),
    poly([38.5, 62], [56, t], [62, t], [62, 62]),
  );
  const D = cut(
    poly([0, 0], [52, 0], [82, 30], [82, 70], [52, 100], [0, 100]),
    poly([t, t], [44, t], [62, 38], [62, 62], [44, 80], [t, 80]),
  );
  const M = poly([0, 0], [22, 0], [50, 46], [78, 0], [100, 0], [100, 100], [80, 100], [80, 36], [59, 70], [41, 70], [t, 36], [t, 100], [0, 100]);
  return { symbol, word: word([K, A, D, A, M], [3, 13, 5, 13]) };
})();

// ---------- 6. Shirorekha: one line, two scripts ----------
const shirorekha = (() => {
  const t = 18;
  const gap = 12;
  const K = union(rect(0, 0, t, 100), poly([16, 42], [46, 0], [70, 0], [41, 41], [74, 100], [51, 100], [27.5, 58], [16, 74]));
  const A = cut(poly([28, 0], [52, 0], [82, 100], [60, 100], [55, 82], [25, 82], [20, 100], [-2, 100]), poly([40, 26], [51, 66], [29, 66]));
  const D = cut(union(rect(0, 0, 34, 100), halfDisc(34, 50, 50)), rect(t, 17, 34, 83), halfDisc(33.9, 50, 33));
  const M = poly([0, 0], [20, 0], [49, 52], [78, 0], [98, 0], [98, 100], [80, 100], [80, 35], [57, 76], [41, 76], [t, 35], [t, 100], [0, 100]);
  const latin = word([K, A, D, A, M], [2, 8, 2, 10]);
  const width = latin.at(-1).bounds.right;

  // Devanagari built from the same ring and stem. R and r are the ring's outer and inner radius.
  const R = 37;
  const r = 19;
  const y = 64;
  const ring = (x) => cut(circle(x, y, R), circle(x, y, r));
  const foot = 112;
  const stem = R + r;
  const ka = union(
    ring(R),
    cut(ring(stem + t + r), rect(stem + t, y, stem + t + r - 4, 130)),
    rect(stem, 0, stem + t, foot),
  );
  const da = union(
    cut(ring(R), rect(R, 0, 120, y)),
    rect(R - 0.5, y - R, R + 26, y - r),
    rect(R + 26 - t, 0, R + 26, y - r),
    rect(R + r, y, R + r + t, foot + 8),
  );
  const loop = 30;
  const ma = union(
    cut(circle(loop, 68, loop), circle(loop, 68, loop - t)),
    rect(2 * loop - t, 0, 2 * loop, 68),
    rect(loop, 68 - loop, 112, 68 - loop + t),
    rect(94, 0, 112, foot),
  );
  const total = ka.bounds.width + da.bounds.width + ma.bounds.width;
  const inset = 8;
  const space = (width - inset - total) / 2;
  const nagari = word([ka, da, ma], [space, space]);
  const top = 100 + gap;
  const line = rect(0, top, width, top + t);
  // The last stem of M passes through the line and becomes the last stem of म.
  // Only the gap between them is drawn, so overlapping edges do not look thicker.
  const shared = rect(width - t, 99.5, width, top + 0.5);
  const lower = nagari.map((s) => move(s, inset, top + t - 1));
  // Kept as separate pieces here so the page can animate them; the final logo merges them.
  return {
    word: [...latin, line, ...lower, shared],
    small: [union(rect(-6, 0, 136, 19), move(ka, 0, 18))],
  };
})();

export const concepts = [
  { id: 'stride', name: 'Stride', type: 'Wordmark', main: stride.word, small: stride.small },
  { id: 'ascent', name: 'Ascent', type: 'Wordmark', main: ascent.word, small: ascent.small },
  { id: 'climb', name: 'Climb', type: 'Symbol', main: climb, small: climb },
  { id: 'tread', name: 'Tread', type: 'Symbol', main: tread, small: tread },
  {
    id: 'landing',
    name: 'Landing',
    type: 'Combination',
    main: [
      ...landing.symbol.map((s) => scale(s, 1.5)),
      ...landing.word.map((s) => move(s, 206, 25)),
    ],
    small: landing.symbol,
  },
  { id: 'shirorekha', name: 'Shirorekha', type: 'Bilingual', main: shirorekha.word, small: shirorekha.small },
];
