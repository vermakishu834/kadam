// Turns the original Khronos shoe into the web-ready KADAM model.
// Run: npm run model   (from the scripts folder)
//
// 1 download  2 find UV islands  3 paint out third-party branding
// 4 tag vertices with their region  5 make a colour-free detail texture
// 6 put the KADAM mark on the heel  7 compress
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { stampHeel } from './heelMark.mjs';
import { ISLAND_COUNT, PATCHES, REGIONS } from './regions.mjs';

const COMMIT = '5bad5aaa0bbb5d0f9cdc934e626f27d0df1e79b8';
const SHA256 = 'e1d7cb190382111e5a5b37b51e9a7f007f7eb2ab1b6185e0188e8d0a0d1265a7';
const SOURCE_URL = `https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/${COMMIT}/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb`;

const here = (p) => new URL(p, import.meta.url);
const SOURCE = here('./.source/MaterialsVariantsShoe.glb');
const OUT = here('../../frontend/public/models/');
const DATA = here('../../frontend/src/data/shoe.json');
const SIZE = 2048;

// ---------- helpers ----------
const toLinear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v) =>
  Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i));
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

async function loadSource() {
  const bytes = await readFile(SOURCE).catch(async () => {
    console.log('Downloading the original model...');
    const res = await fetch(SOURCE_URL);
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    await mkdir(here('./.source/'), { recursive: true });
    await writeFile(SOURCE, data);
    return data;
  });
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (hash !== SHA256) throw new Error('The source model is not the expected file.');
  return bytes;
}

// Two triangles are in the same island if they share a vertex (same position and same UV).
function findIslands(prim) {
  const pos = prim.getAttribute('POSITION').getArray();
  const uv = prim.getAttribute('TEXCOORD_0').getArray();
  const index = prim.getIndices().getArray();
  const parent = Array.from({ length: pos.length / 3 }, (_, i) => i);
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  const seen = new Map();
  parent.forEach((_, i) => {
    const key = [
      uv[2 * i].toFixed(5), uv[2 * i + 1].toFixed(5),
      pos[3 * i].toFixed(4), pos[3 * i + 1].toFixed(4), pos[3 * i + 2].toFixed(4),
    ].join();
    if (seen.has(key)) parent[find(i)] = find(seen.get(key));
    else seen.set(key, i);
  });
  for (let t = 0; t < index.length; t += 3) {
    parent[find(index[t])] = find(index[t + 1]);
    parent[find(index[t + 1])] = find(index[t + 2]);
  }
  const ids = new Map();
  const islandOf = new Int16Array(parent.length).fill(-1);
  for (const v of index) {
    const root = find(v);
    if (!ids.has(root)) ids.set(root, ids.size);
    islandOf[v] = ids.get(root);
  }
  if (ids.size !== ISLAND_COUNT) throw new Error(`Expected ${ISLAND_COUNT} islands, got ${ids.size}`);
  return { islandOf, index, uv };
}

// Draws the islands into a 2048px label image, then grows them outwards so the padding
// between islands also has a label.
function rasterizeIslands({ islandOf, index, uv }) {
  const label = new Int16Array(SIZE * SIZE).fill(-1);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const v = index[t + k];
      return [uv[2 * v] * SIZE, uv[2 * v + 1] * SIZE];
    });
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!area) continue;
    const xs = [a[0], b[0], c[0]];
    const ys = [a[1], b[1], c[1]];
    for (let y = Math.floor(Math.min(...ys)); y <= Math.min(SIZE - 1, Math.max(...ys)); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.min(SIZE - 1, Math.max(...xs)); x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const w0 = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
        const w1 = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
        if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) label[y * SIZE + x] = islandOf[index[t]];
      }
    }
  }
  const inside = Uint8Array.from(label, (l) => (l >= 0 ? 1 : 0));
  const queue = new Int32Array(SIZE * SIZE);
  let tail = 0;
  label.forEach((l, i) => l >= 0 && (queue[tail++] = i));
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    const x = i % SIZE;
    for (const n of [x > 0 ? i - 1 : -1, x < SIZE - 1 ? i + 1 : -1, i - SIZE, i + SIZE]) {
      if (n >= 0 && n < label.length && label[n] < 0) {
        label[n] = label[i];
        queue[tail++] = n;
      }
    }
  }
  return { label, inside };
}

// Covers a box with rows taken from a clean area, mirrored when the source is shorter.
function applyPatches(pixels) {
  const src = Buffer.from(pixels);
  for (const p of PATCHES) {
    for (let y = 0; y < p.h; y++) {
      const m = y % (2 * p.fromH);
      const sy = p.fromY + (m < p.fromH ? m : 2 * p.fromH - 1 - m);
      for (let x = 0; x < p.w; x++) {
        const edge = Math.min(x, y, p.w - 1 - x, p.h - 1 - y) / p.feather;
        const mix = Math.min(1, edge);
        const to = 3 * ((p.y + y) * SIZE + p.x + x);
        const from = 3 * (sy * SIZE + p.x + x + (p.shiftX ?? 0));
        for (let c = 0; c < 3; c++) pixels[to + c] = src[to + c] * (1 - mix) + src[from + c] * mix;
      }
    }
  }
  return pixels;
}

// ---------- pipeline ----------
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const source = await loadSource();
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
const doc = await io.readBinary(source);
const root = doc.getRoot();
const prim = root.listMeshes()[0].listPrimitives()[0];

const islands = findIslands(prim);
const { label, inside } = rasterizeIslands(islands);

const regionOfIsland = new Uint8Array(ISLAND_COUNT).fill(255);
REGIONS.forEach((r, i) => r.islands.forEach((id) => (regionOfIsland[id] = i)));
if (regionOfIsland.includes(255)) throw new Error('Some islands have no region.');

const texture = async (name) => {
  const t = root.listTextures().find((x) => x.getName().startsWith(name));
  return applyPatches(await sharp(t.getImage()).removeAlpha().raw().toBuffer());
};
const normal = await texture('normal');
const orm = await texture('occlusion');
const diffuse = {
  beach: await texture('diffuseBeach'),
  midnight: await texture('diffuseMidnight'),
  street: await texture('diffuseStreet'),
};

// Average colour of each region in each original variant: these become the presets.
const averages = Object.fromEntries(
  Object.entries(diffuse).map(([name, px]) => {
    const sums = REGIONS.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < label.length; i++) {
      if (!inside[i]) continue;
      const r = regionOfIsland[label[i]];
      if (REGIONS[r].main && !REGIONS[r].main.includes(label[i])) continue;
      for (let c = 0; c < 3; c++) sums[r][c] += LINEAR[px[3 * i + c]];
      sums[r][3]++;
    }
    return [name, sums.map(([r, g, b, n]) => [r / n, g / n, b / n])];
  }),
);
const luma = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// Detail = brightness / average brightness, so weave and stitching stay and colour goes.
// Each region uses its brightest variant, where the photo has the least noise.
// Stored at half strength (neutral = 0.5) to leave room for highlights; the shader doubles it.
const best = REGIONS.map((_, r) =>
  Object.keys(diffuse).reduce((a, b) => (luma(averages[b][r]) > luma(averages[a][r]) ? b : a)),
);
const positions = prim.getAttribute('POSITION').getArray().slice();
const heel = await stampHeel({ islands, positions, normal, orm, size: SIZE });
// Four channels: the detail in RGB, the heel mark's distance field in alpha.
const detail = Buffer.alloc(SIZE * SIZE * 4);
for (let i = 0; i < label.length; i++) {
  const r = regionOfIsland[label[i]];
  const px = diffuse[best[r]];
  const l = luma([LINEAR[px[3 * i]], LINEAR[px[3 * i + 1]], LINEAR[px[3 * i + 2]]]);
  detail.fill(toSrgb((0.5 * l) / luma(averages[best[r]][r])), 4 * i, 4 * i + 3);
  detail[4 * i + 3] = heel[i];
}

// One material, no variants, plus the region number on every vertex.
prim.setExtension('KHR_materials_variants', null);
const material = root.listMaterials()[0].setName('kadam-shoe');
prim.setMaterial(material);
root.listMaterials().slice(1).forEach((m) => m.dispose());
root.listExtensionsUsed().forEach((e) => e.extensionName === 'KHR_materials_variants' && e.dispose());
prim.setAttribute(
  '_REGION',
  doc
    .createAccessor('region')
    .setType('SCALAR')
    .setArray(Uint8Array.from(islands.islandOf, (id) => (id < 0 ? 0 : regionOfIsland[id])))
    .setBuffer(root.listBuffers()[0]),
);
root.listMeshes()[0].setName('Shoe');
root.getAsset().copyright = 'Shoe model © 2021 Shopify, CC BY 4.0, modified for KADAM';
await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

const slots = [
  { t: material.getNormalTexture(), px: normal, name: 'normal', quality: 86 },
  { t: material.getMetallicRoughnessTexture(), px: orm, name: 'orm', quality: 78 },
  { t: material.getBaseColorTexture(), px: detail, name: 'detail', quality: 78 },
];
await mkdir(OUT, { recursive: true });
const report = [['original (3 colourways)', source.length, '']];
for (const size of [2048, 1024]) {
  const parts = [];
  for (const { t, px, name, quality } of slots) {
    const image = await sharp(px, { raw: { width: SIZE, height: SIZE, channels: px.length / SIZE ** 2 } })
      .resize(size, size, { kernel: 'lanczos3' })
      .webp({ quality, effort: 6, smartSubsample: true, alphaQuality: 100 })
      .toBuffer();
    t.setImage(image).setMimeType('image/webp').setURI('').setName(name);
    parts.push(`${name} ${kb(image.length)}`);
  }
  if (!root.listExtensionsUsed().some((e) => e.extensionName === 'EXT_texture_webp')) {
    const WebP = ALL_EXTENSIONS.find((e) => e.EXTENSION_NAME === 'EXT_texture_webp');
    doc.createExtension(WebP).setRequired(true);
  }
  const file = new URL(`shoe-${size / 1024}k.glb`, OUT);
  await writeFile(file, await io.writeBinary(doc));
  report.push([`shoe-${size / 1024}k.glb (any colourway)`, (await stat(file)).size, parts.join(', ')]);
}

const hex = (c) => `#${c.map((v) => toSrgb(v).toString(16).padStart(2, '0')).join('')}`;
await mkdir(here('../../frontend/src/data/'), { recursive: true });
await writeFile(
  DATA,
  `${JSON.stringify(
    {
      regions: REGIONS.map(({ id, label: name }) => ({ id, label: name })),
      presets: Object.fromEntries(
        Object.entries(averages).map(([name, list]) => [
          name,
          Object.fromEntries(list.map((c, i) => [REGIONS[i].id, hex(c)])),
        ]),
      ),
    },
    null,
    2,
  )}\n`,
);

console.log('\nModel report');
for (const [name, bytes, parts] of report) {
  const saved = bytes === source.length ? '' : `-${(100 - (100 * bytes) / source.length).toFixed(1)}%`;
  console.log(name.padEnd(30), kb(bytes).padStart(8), saved.padStart(7), parts);
}
