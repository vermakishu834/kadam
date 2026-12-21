// Takes the lookbook pictures: posed pairs of our own 3D shoes. Run: npm run looks
// For a few looks only: npm run looks -- subah raat
// It starts the site, opens /lab/look in your installed Chrome, and saves WebP files.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const FRONTEND = new URL('../../frontend/', import.meta.url);
const OUT = new URL('public/looks/', FRONTEND);
// Width and height of every large picture, so the page can keep their room before they load.
const SIZES_FILE = new URL('src/data/lookPictures.json', FRONTEND);
const PORT = 5198;
const SIZES = [1400, 700];
const FRAME = { width: 1200, height: 900, deviceScaleFactor: 2 };

const { createServer } = await import(new URL('node_modules/vite/dist/node/index.js', FRONTEND));
const server = await createServer({ root: fileURLToPath(FRONTEND), server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const { LOOKS } = await server.ssrLoadModule('/src/data/looks.js');
const only = process.argv.slice(2);
const browser = await puppeteer.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
await mkdir(OUT, { recursive: true });
const sizes = JSON.parse(await readFile(SIZES_FILE).catch(() => '{}'));

try {
  for (const { id } of LOOKS.filter(({ id }) => !only.length || only.includes(id))) {
    const page = await browser.newPage();
    await page.setViewport(FRAME);
    await page.goto(`http://localhost:${PORT}/lab/look?look=${id}`);
    await page.waitForSelector('html[data-ready]', { timeout: 60_000 });
    const shot = await page.screenshot({ omitBackground: true, type: 'png' });
    await page.close();
    // A little room around the pair, so the soft shadow is not cut off.
    const picture = await sharp(shot).trim({ threshold: 2 }).extend({ top: 24, bottom: 24, left: 24, right: 24, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const { width, height } = await sharp(picture).metadata();
    if (width >= FRAME.width * 2 || height >= FRAME.height * 2) console.warn(`${id} touches the edge of the frame: move the camera back`);
    for (const size of SIZES) {
      const name = size === SIZES[0] ? id : `${id}-${size}`;
      const file = await sharp(picture).resize(size).webp({ quality: size === SIZES[0] ? 82 : 80 }).toFile(fileURLToPath(new URL(`${name}.webp`, OUT)));
      if (size === SIZES[0]) sizes[id] = [file.width, file.height];
      console.log(name.padEnd(12), `${file.width} x ${file.height}`, `${(file.size / 1024).toFixed(0)} KB`);
    }
  }
  await writeFile(SIZES_FILE, `${JSON.stringify(sizes)}\n`);
} finally {
  await browser.close();
  await server.close();
}
