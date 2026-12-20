// The KADAM logo. Construction rules:
//   - Two angles only: the stair pitch 3:4 (under the arm) and the push-off 7:5 (legs).
//   - Symbol: 100 x 100. Stem 28, then three steps, each 24 wide and 18 high.
//   - Wordmark: letters 100 high, stroke 25. The opening of each A is a small staircase.
//   - Lockup: the top of the wordmark lines up with the lowest step of the symbol.
import { circle, clip, cut, move, poly, rect, scale, union, word } from './geometry.mjs';

export const symbol = poly(
  [0, 0], [28, 0], [28, 36], [52, 36], [52, 18], [76, 18], [76, 0], [100, 0],
  [100, 27], [66, 52.4], [100, 100], [65, 100], [40, 65], [28, 65], [28, 100], [0, 100],
);

const T = 25;
const halfDisc = (x, y, r) => clip(circle(x, y, r), rect(x, y - r, x + r, y + r));

const K = poly([0, 0], [T, 0], [T, 35], [50, 0], [81, 0], [48, 46.2], [86.4, 100], [55.6, 100], [32.6, 67.8], [T, 78.4], [T, 100], [0, 100]);

// Legs lean 32 in 100 and are 25 wide. The step in the opening is 24 high, with equal treads.
const A = cut(
  poly([32, 0], [66, 0], [98, 100], [0, 100]),
  poly([T, 100], [T + 0.32 * 25, 75], [45, 75], [45, 51], [73 - 0.32 * 49, 51], [73, 100]),
);

const D = cut(union(rect(0, 0, 39, 100), halfDisc(39, 50, 50)), union(rect(T, 22, 39, 78), halfDisc(39, 50, 28)));

const M = poly([0, 0], [29, 0], [54, 35], [79, 0], [108, 0], [108, 100], [83, 100], [83, 38], [64, 64.6], [44, 64.6], [T, 38], [T, 100], [0, 100]);

export const wordmark = word([K, A, D, A, M], [3, 8, 3, 9]);
export const wordmarkWidth = wordmark.at(-1).bounds.right;

// Horizontal: cap height 64 puts the top of the letters on the symbol's first step (y = 36).
// The gap between symbol and name is 24, exactly one step wide.
export const horizontal = [symbol, ...wordmark.map((l) => move(scale(l, 0.64), 124, 36))];

// Stacked: the symbol is centred over the name.
const S = 0.52;
export const stacked = [
  move(symbol, (wordmarkWidth * S - 100) / 2),
  ...wordmark.map((l) => move(scale(l, S), 0, 124)),
];
