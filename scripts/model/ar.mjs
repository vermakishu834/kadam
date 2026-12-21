// Makes one small GLB per product for AR (`npm run ar`).
// On the site the colours come from our own shader, but AR apps (Android's Scene Viewer, iPhone's
// Quick Look) load a plain file and know nothing about it. So the colours are painted ("baked") into
// the texture here: fabric detail x the colour of each part, exactly as regionMaterial.js does it.
// iPhones want a USDZ file instead: three.js's USDZExporter makes it inside Chrome (/lab/ar), because it
// draws the textures with a browser canvas.
// Output: frontend/public/models/ar/<slug>.glb and <slug>.usdz. Never edit those files by hand.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, prune } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = here('../../frontend/public/models/ar/');
const data = async (name) => JSON.parse(await readFile(here(`../../frontend/src/data/${name}.json`), 'utf8'));
const products = await data('products');
// Per shoe type: the site's small model, its parts, the part whose colour the KADAM mark takes, and the credit.
const TYPES = {
  sneaker: { file: 'shoe-1k.glb', ...(await data('shoe')), mark: 'accents', credit: 'Shoe model © 2021 Shopify, CC BY 4.0, modified' },
  chelsea: { file: 'chelsea-1k.glb', ...(await data('chelsea')) },
  loafer: { file: 'loafer-1k.glb', ...(await data('loafer')) },
};
const only = process.argv.slice(2);
const chosen = products.filter(({ slug }) => !only.length || only.includes(slug));
const FRONTEND = new URL('../../frontend/', import.meta.url);
const PORT = 5198;

const SIZE = 1024;
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i / 255));
const linearHex = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// Which part of the shoe each pixel of the texture belongs to: the triangles are drawn flat into the
// texture's own space (UV), each in the region number of its corners.
function regionMap(prim) {
  const uv = prim.getAttribute('TEXCOORD_0').getArray();
  const region = prim.getAttribute('_REGION').getArray();
  const index = prim.getIndices().getArray();
  const map = new Uint8Array(SIZE * SIZE).fill(255);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const p = [a, b, c].map((v) => [uv[2 * v] * SIZE, uv[2 * v + 1] * SIZE]);
    const r = region[a];
    const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]);
    if (!area) continue;
    const xs = p.map(([x]) => x);
    const ys = p.map(([, y]) => y);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(SIZE - 1, Math.ceil(Math.max(...ys))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(SIZE - 1, Math.ceil(Math.max(...xs))); x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        // Barycentric weights, a little generous so neighbouring triangles leave no gaps.
        const w0 = ((p[1][0] - px) * (p[2][1] - py) - (p[2][0] - px) * (p[1][1] - py)) / area;
        const w1 = ((p[2][0] - px) * (p[0][1] - py) - (p[0][0] - px) * (p[2][1] - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 >= -0.02 && w1 >= -0.02 && w2 >= -0.02) map[y * SIZE + x] = r;
      }
    }
  }
  // Grow every part by a few pixels into the empty space, so texture filtering never mixes in black.
  for (let pass = 0; pass < 4; pass++) {
    const copy = map.slice();
    for (let i = 0; i < map.length; i++) {
      if (copy[i] !== 255) continue;
      const x = i % SIZE;
      const near = [i - 1, i + 1, i - SIZE, i + SIZE].find((j) => j >= 0 && j < map.length && Math.abs((j % SIZE) - x) <= 1 && copy[j] !== 255);
      if (near !== undefined) map[i] = copy[near];
    }
  }
  return map;
}

// The site's file stores numbers as small integers (quantization). AR apps want plain floats.
const read = async (file) => {
  const doc = await io.read(here(`../../frontend/public/models/${file}`));
  await doc.transform(dequantize());
  return doc;
};
// AR apps do not all read WebP: the other two textures become JPEG once per type.
const jpeg = async (texture, quality) => sharp(texture.getImage()).removeAlpha().jpeg({ quality, mozjpeg: true }).toBuffer();
const prepared = {};
async function prepare(type) {
  if (prepared[type]) return prepared[type];
  const { file, regions, mark } = TYPES[type];
  const source = await read(file);
  const prim = source.getRoot().listMeshes()[0].listPrimitives()[0];
  const material = source.getRoot().listMaterials()[0];
  prepared[type] = {
    regions,
    MARK: regions.findIndex(({ id }) => id === mark), // the KADAM mark takes this part's colour
    map: regionMap(prim),
    detail: await sharp(material.getBaseColorTexture().getImage()).resize(SIZE, SIZE).ensureAlpha().raw().toBuffer(),
    normal: await jpeg(material.getNormalTexture(), 88),
    orm: await jpeg(material.getMetallicRoughnessTexture(), 85),
  };
  return prepared[type];
}

await mkdir(OUT, { recursive: true });
for (const product of chosen) {
  const { regions, MARK, map, detail, normal, orm } = await prepare(product.type);
  const colours = regions.map(({ id }) => linearHex(product.regionColours[id]));
  const baked = Buffer.alloc(SIZE * SIZE * 3);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const r = map[i] === 255 ? 0 : map[i];
    // The heel mark: a distance field in the alpha channel with its edge at 0.625.
    const field = detail[4 * i + 3] / 255;
    const mark = Math.min(1, Math.max(0, (0.625 + 0.02 - field) / 0.04));
    for (let c = 0; c < 3; c++) {
      const part = colours[r][c] * (1 - mark) + colours[MARK][c] * mark;
      baked[3 * i + c] = toSrgb(Math.min(1, LINEAR[detail[4 * i + c]] * 2 * part));
    }
  }

  const doc = await read(TYPES[product.type].file);
  const root = doc.getRoot();
  const shoe = root.listMeshes()[0].listPrimitives()[0];
  const mat = root.listMaterials()[0].setName(`kadam-${product.slug}`).setAlphaMode('OPAQUE').setBaseColorFactor([1, 1, 1, 1]);
  shoe.setAttribute('_REGION', null);
  mat.getBaseColorTexture().setImage(await sharp(baked, { raw: { width: SIZE, height: SIZE, channels: 3 } }).jpeg({ quality: 86, mozjpeg: true }).toBuffer()).setMimeType('image/jpeg').setName('colour');
  mat.getNormalTexture().setImage(normal).setMimeType('image/jpeg').setName('normal');
  mat.getMetallicRoughnessTexture().setImage(orm).setMimeType('image/jpeg').setName('orm');
  // The boot and the loafer use the same picture for occlusion: it is the same texture object.
  // Plain glTF: no WebP, no meshopt, nothing an AR app might not know.
  root.listExtensionsUsed().forEach((e) => ['EXT_texture_webp', 'EXT_meshopt_compression', 'KHR_mesh_quantization'].includes(e.extensionName) && e.dispose());
  root.listMeshes()[0].setName(product.name);
  root.getAsset().copyright = `${TYPES[product.type].credit} for KADAM`;
  await doc.transform(prune());
  const file = new URL(`${product.slug}.glb`, `file:///${OUT.replace(/\\/g, '/')}`);
  await writeFile(file, await io.writeBinary(doc));
  console.log(`${product.slug}.glb  ${Math.round((await stat(file)).size / 1024)} KB`);
}

// The iPhone files, made in Chrome from the GLB files above.
const { createServer } = await import(new URL('node_modules/vite/dist/node/index.js', FRONTEND));
const server = await createServer({ root: fileURLToPath(FRONTEND), server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  for (const { slug } of chosen) {
    const page = await browser.newPage();
    await page.goto(`http://localhost:${PORT}/lab/ar?shoe=${slug}&export=1`);
    await page.waitForSelector('html[data-ready]', { timeout: 60_000 });
    const data = Buffer.from(await page.evaluate(() => window.__usdz), 'base64');
    await writeFile(`${OUT}${slug}.usdz`, data);
    console.log(`${slug}.usdz ${Math.round(data.length / 1024)} KB`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
