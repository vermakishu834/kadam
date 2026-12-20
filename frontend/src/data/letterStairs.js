// The five letters of the KADAM wordmark as stairs: where each one stands, in letter heights.
// Used by the 3D letters (three/scenes/Letters.jsx) and by the scroll timeline (pages/home/letters.js).
import logo from './logo.json';
import { pathToPoints } from '../lib/svgPath.js';

const HEIGHT = 100; // of the drawing

export const STEP = 0.24; // how much higher every letter stands than the one before
export const WORD_WIDTH = Number(logo.wordmark.viewBox.split(' ')[2]) / HEIGHT;
export const LETTERS = logo.wordmark.paths.map((path) => {
  const xs = pathToPoints(path).map(([x]) => x / HEIGHT);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  return { path, left, right, middle: (left + right) / 2 };
});

// The middle of the letter at position `at`. 1.5 is halfway between the second and the third.
export function middleAt(at) {
  const i = Math.min(Math.floor(at), LETTERS.length - 2);
  return LETTERS[i].middle + (LETTERS[i + 1].middle - LETTERS[i].middle) * (at - i);
}
