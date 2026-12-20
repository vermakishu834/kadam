// Writes every logo file: SVG variants, favicons and the social share image.
// Run: npm run logo
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { poly, toPath, union } from './geometry.mjs';
import { horizontal, stacked, symbol, wordmark } from './logo.mjs';

// Brand colours come from the site's own tokens, so there is one place to change them.
const css = await readFile(new URL('../../frontend/src/styles/index.css', import.meta.url), 'utf8');
const color = (name) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6})`))[1];
const [SAFFRON, CLAY, MIDNIGHT, RICE] = ['saffron', 'clay', 'midnight', 'rice'].map(color);
const WHITE = '#ffffff';

const ASSETS = new URL('../../frontend/src/assets/brand/', import.meta.url);
const PUBLIC = new URL('../../frontend/public/', import.meta.url);
const n = (v) => Number(v.toFixed(2));

const one = (shapes) => toPath(shapes.length > 1 ? union(...shapes) : shapes[0]);
const path = (shapes, fill) => `<path fill="${fill}" fill-rule="evenodd" d="${one(shapes)}"/>`;
const box = (shapes) => shapes.map((s) => s.bounds).reduce((a, b) => a.unite(b));
const svgFile = (shapes, body) => {
  const b = box(shapes);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[b.x, b.y, b.width, b.height].map(n).join(' ')}" role="img" aria-label="KADAM">${body}</svg>\n`;
};

// ---------- logo files ----------
await mkdir(ASSETS, { recursive: true });
for (const f of await readdir(ASSETS)) if (f.endsWith('.svg')) await rm(new URL(f, ASSETS));

const files = {};
for (const [name, shapes] of Object.entries({ horizontal, stacked, symbol: [symbol], wordmark })) {
  files[`${name}-black`] = svgFile(shapes, path(shapes, '#000000'));
  files[`${name}-white`] = svgFile(shapes, path(shapes, WHITE));
  files[`${name}-midnight`] = svgFile(shapes, path(shapes, MIDNIGHT)); // for saffron
  files[`${name}-rice`] = svgFile(shapes, path(shapes, RICE)); // for clay
  if (name === 'symbol' || name === 'wordmark') {
    files[`${name}-color`] = svgFile(shapes, path(shapes, CLAY));
    files[`${name}-color-on-dark`] = svgFile(shapes, path(shapes, SAFFRON));
  } else {
    const [mark, ...letters] = shapes;
    files[`${name}-color`] = svgFile(shapes, path([mark], CLAY) + path(letters, MIDNIGHT));
    files[`${name}-color-on-dark`] = svgFile(shapes, path([mark], SAFFRON) + path(letters, RICE));
  }
}
for (const [name, svg] of Object.entries(files)) await writeFile(new URL(`kadam-${name}.svg`, ASSETS), svg);

// ---------- favicons ----------
// Redrawn on a 16 x 16 grid: every upright and flat edge lands on a whole pixel.
const tiny = poly(
  [0, 0], [5, 0], [5, 6], [9, 6], [9, 3], [12, 3], [12, 0], [16, 0],
  [16, 4], [11, 8], [16, 16], [10, 16], [6, 10], [5, 10], [5, 16], [0, 16],
);
// The SVG follows the browser's light or dark tabs; the PNG copies use clay, which shows on both.
const tinyFile = (style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${style}<path fill="${CLAY}" d="${toPath(tiny)}"/></svg>\n`;
const tinySvg = tinyFile('');
await writeFile(new URL('favicon.svg', PUBLIC), tinyFile(`<style>@media (prefers-color-scheme:dark){path{fill:${SAFFRON}}}</style>`));
for (const size of [16, 32]) {
  const png = await sharp(Buffer.from(tinySvg), { density: (72 * size) / 16 }).resize(size, size).png().toBuffer();
  await writeFile(new URL(`favicon-${size}.png`, PUBLIC), png);
}
// Home screen icons need their own background and some room around the mark.
for (const size of [180, 512]) {
  const k = (size * 0.54) / 100;
  const at = (size - 100 * k) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="${SAFFRON}"/><g transform="translate(${at} ${at}) scale(${k})">${path([symbol], MIDNIGHT)}</g></svg>`;
  await writeFile(new URL(`icon-${size}.png`, PUBLIC), await sharp(Buffer.from(svg)).png({ palette: true }).toBuffer());
}
await writeFile(
  new URL('site.webmanifest', PUBLIC),
  `${JSON.stringify({ name: 'KADAM', short_name: 'KADAM', icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }], theme_color: SAFFRON, background_color: SAFFRON, display: 'browser' }, null, 2)}\n`,
);

// ---------- social share image, 1200 x 630 ----------
// The steps of the K continue across the whole card, and the name stands on the lowest one.
const u = 630 / 100;
const social = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${SAFFRON}"/><g transform="translate(570 0) scale(${u})">${path([symbol], MIDNIGHT)}</g><g transform="translate(72 ${630 - 72 - 80}) scale(.8)">${path(wordmark, MIDNIGHT)}</g></svg>`;
await writeFile(new URL('social.png', PUBLIC), await sharp(Buffer.from(social)).png({ palette: true }).toBuffer());

console.log(`${Object.keys(files).length} logo files, largest ${Math.max(...Object.values(files).map((s) => s.length))} bytes`);
