// Writes the six concepts and the chosen logo as plain path data for the brand pages.
// Run: npm run logo
import { writeFile } from 'node:fs/promises';
import { concepts } from './concepts.mjs';
import { toPath } from './geometry.mjs';
import { horizontal, stacked, symbol, wordmark } from './logo.mjs';

const drawing = (shapes) => {
  const b = shapes.map((s) => s.bounds).reduce((a, c) => a.unite(c));
  const n = (v) => Number(v.toFixed(2));
  return { viewBox: [b.x, b.y, b.width, b.height].map(n).join(' '), paths: shapes.map(toPath) };
};
const data = concepts.map(({ id, name, type, main, small }) => ({
  id,
  name,
  type,
  main: drawing(main),
  small: drawing(small),
}));
await writeFile(
  new URL('../../frontend/src/data/logo-concepts.json', import.meta.url),
  `${JSON.stringify(data, null, 2)}\n`,
);
await writeFile(
  new URL('../../frontend/src/data/logo.json', import.meta.url),
  `${JSON.stringify(
    {
      symbol: drawing([symbol]),
      wordmark: drawing(wordmark),
      horizontal: drawing(horizontal),
      stacked: drawing(stacked),
    },
    null,
    2,
  )}\n`,
);
data.forEach((c) => console.log(c.name.padEnd(12), `${c.main.paths.length} shapes`, `${c.main.paths.join('').length} characters`));
