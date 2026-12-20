// Draws every concept on one sheet, large and tiny, for a quick check while designing.
import sharp from 'sharp';
import { concepts } from './concepts.mjs';
import { toPath } from './geometry.mjs';

const bounds = (shapes) => shapes.map((s) => s.bounds).reduce((a, b) => a.unite(b));
const place = (shapes, x, y, w, h, fill) => {
  const b = bounds(shapes);
  const k = Math.min(w / b.width, h / b.height);
  const tx = x + (w - b.width * k) / 2 - b.x * k;
  const ty = y + (h - b.height * k) / 2 - b.y * k;
  const paths = shapes.map((s) => `<path d="${toPath(s)}"/>`).join('');
  return `<g transform="translate(${tx} ${ty}) scale(${k})" fill="${fill}" fill-rule="evenodd">${paths}</g>`;
};
const cells = concepts.map((c, i) => {
  const x = (i % 2) * 900;
  const y = Math.floor(i / 2) * 440;
  const dark = i % 4 === 1 || i % 4 === 2;
  const [bg, fg] = dark ? ['#111', '#fff'] : ['#fff', '#111'];
  return `<rect x="${x}" y="${y}" width="900" height="440" fill="${bg}"/>${place(c.main, x + 60, y + 50, 780, 270, fg)}${place(c.small, x + 60, y + 360, 48, 48, fg)}${place(c.small, x + 140, y + 368, 32, 32, fg)}${place(c.small, x + 200, y + 376, 16, 16, fg)}`;
});
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1320">${cells.join('')}</svg>`)).png().toFile(process.argv[2]);
