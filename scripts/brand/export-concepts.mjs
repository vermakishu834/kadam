// Writes the concepts as plain path data for the /brand-lab page. Run: npm run concepts
import { writeFile } from 'node:fs/promises';
import { concepts } from './concepts.mjs';
import { toPath } from './geometry.mjs';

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
data.forEach((c) => console.log(c.name.padEnd(12), `${c.main.paths.length} shapes`, `${c.main.paths.join('').length} characters`));
