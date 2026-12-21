// Takes the product pictures from our own 3D shoe. Run: npm run products
// For a few shoes only: npm run products -- raat aero
// It starts the site, opens /lab/render in your installed Chrome, and saves WebP files.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const FRONTEND = new URL('../../frontend/', import.meta.url);
const OUT = new URL('public/products/', FRONTEND);
const PORT = 5199;
const WIDTH = 900;
const SMALL = 450;

const DATA = new URL('src/data/', FRONTEND);
const read = async (name) => JSON.parse(await readFile(new URL(name, DATA)));
const PARTS = { sneaker: await read('shoe.json'), chelsea: await read('chelsea.json'), loafer: await read('loafer.json') };
const products = await read('products.json');
const only = process.argv.slice(2);
// Side pictures share one scale, so their height depends on the type. The sneaker keeps 518.
const sides = await read('pictures.json');
const measured = new Set(['sneaker']);

for (const { slug, type, regionColours } of products) {
  if (!PARTS[type]) throw new Error(`${slug} has an unknown type: ${type}`);
  const missing = PARTS[type].regions.filter(({ id }) => !/^#[0-9a-f]{6}$/.test(regionColours[id]));
  if (missing.length) throw new Error(`${slug} has no colour for: ${missing.map(({ id }) => id).join(', ')}`);
}

const { createServer } = await import(new URL('node_modules/vite/dist/node/index.js', FRONTEND));
const server = await createServer({ root: fileURLToPath(FRONTEND), server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
await mkdir(OUT, { recursive: true });

async function photograph(slug, pose) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 900 });
  await page.goto(`http://localhost:${PORT}/lab/render?shoe=${slug}&pose=${pose}`);
  await page.waitForSelector('html[data-ready]', { timeout: 60_000 });
  const shot = await page.screenshot({ omitBackground: true, type: 'png' });
  await page.close();
  return sharp(shot).trim({ threshold: 4 }).png().toBuffer();
}

try {
  for (const { slug, type, pose } of products.filter((p) => !only.length || only.includes(p.slug))) {
    const side = await photograph(slug, 'side');
    if (!measured.has(type)) {
      const { width, height } = await sharp(side).metadata();
      sides[type] = Math.round((WIDTH * height) / width);
      measured.add(type);
    }
    const other = await photograph(slug, pose);
    const clear = { r: 0, g: 0, b: 0, alpha: 0 };
    const pictures = {
      side: await sharp(side).resize(WIDTH, sides[type], { fit: 'contain', position: 'bottom', background: clear }).png().toBuffer(),
      [pose]: await sharp(other).resize(WIDTH, 675, { fit: 'contain', background: clear }).png().toBuffer(),
    };
    for (const [name, picture] of Object.entries(pictures)) {
      const large = await sharp(picture).webp({ quality: 82 }).toFile(fileURLToPath(new URL(`${slug}-${name}.webp`, OUT)));
      const small = await sharp(picture).resize(SMALL).webp({ quality: 80 }).toFile(fileURLToPath(new URL(`${slug}-${name}-${SMALL}.webp`, OUT)));
      console.log(`${slug}-${name}`.padEnd(16), `${(large.size / 1024).toFixed(0)} KB and ${(small.size / 1024).toFixed(0)} KB`);
    }
  }
  await writeFile(new URL('pictures.json', DATA), `${JSON.stringify(sides)}\n`);
} finally {
  await browser.close();
  await server.close();
}
