// Turns the downloaded Chelsea boot and loafer into web-ready KADAM models, the same way
// build.mjs treats the sneaker: one material, a part number on every vertex, a colour-free
// detail texture with the KADAM mark in its alpha channel, compressed geometry and textures.
// Run: npm run types   (from the scripts folder; needs the zips unpacked in model/.source/)
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune, transformPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { symbol } from '../brand/logo.mjs';
import { toPath } from '../brand/geometry.mjs';
import { TYPES } from './types.mjs';

const here = (p) => new URL(p, import.meta.url);
const OUT = here('../../frontend/public/models/');
const DATA = here('../../frontend/src/data/');
const SIZE = 2048;
const LENGTH = 0.298; // toe to heel in metres, the same as the sneaker, so every page fits all three
const SPREAD = 8;
const SUPER = 8;

const toLinear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i));
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
const norm = (v) => v.map((c) => c / Math.hypot(...v));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Same rule as islands.mjs: triangles that share a vertex (same position and UV) are one island.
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
    const key = [uv[2 * i].toFixed(5), uv[2 * i + 1].toFixed(5), pos[3 * i].toFixed(4), pos[3 * i + 1].toFixed(4), pos[3 * i + 2].toFixed(4)].join();
    if (seen.has(key)) parent[find(i)] = find(seen.get(key));
    else seen.set(key, i);
  });
  for (let t = 0; t < index.length; t += 3) {
    parent[find(index[t])] = find(index[t + 1]);
    parent[find(index[t + 1])] = find(index[t + 2]);
  }
  const ids = new Map();
  const islandOf = new Int16Array(parent.length).fill(-1);
  for (let t = 0; t < index.length; t += 3) {
    const root = find(index[t]);
    if (!ids.has(root)) ids.set(root, ids.size);
  }
  for (const v of index) islandOf[v] = ids.get(find(v));
  return { islandOf, index, uv: Float32Array.from(uv), count: ids.size };
}

// Region number of every texture pixel, grown outwards so the gaps between islands have one too.
function rasterize({ islandOf, index, uv }, regionOfIsland) {
  const label = new Int16Array(SIZE * SIZE).fill(-1);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [uv[2 * index[t + k]] * SIZE, uv[2 * index[t + k] + 1] * SIZE]);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!area) continue;
    const region = regionOfIsland[islandOf[index[t]]];
    const xs = [a[0], b[0], c[0]];
    const ys = [a[1], b[1], c[1]];
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(SIZE - 1, Math.max(...ys)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(SIZE - 1, Math.max(...xs)); x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const w0 = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
        const w1 = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
        if (w0 >= -0.01 && w1 >= -0.01 && w0 + w1 <= 1.01) label[y * SIZE + x] = region;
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

// Paints out small marks: inside each box, pixels much brighter (or, with `both`, also darker)
// than their surroundings take the colour of a median-filtered copy. The same pixels are
// smoothed in the normal and roughness maps, so pressed-in marks go too.
async function clean(maps, boxes) {
  for (const box of boxes) {
    const m = 16;
    const x0 = Math.max(0, box.x - m);
    const y0 = Math.max(0, box.y - m);
    const w = Math.min(SIZE - x0, box.w + 2 * m);
    const h = Math.min(SIZE - y0, box.h + 2 * m);
    const medians = await Promise.all(
      maps.map((px) => sharp(px, { raw: { width: SIZE, height: SIZE, channels: 3 } }).extract({ left: x0, top: y0, width: w, height: h }).median(box.median ?? 17).raw().toBuffer()),
    );
    const base = maps[0];
    const mask = new Uint8Array(w * h);
    for (let y = m; y < h - m; y++) {
      for (let x = m; x < w - m; x++) {
        const i = 3 * ((y0 + y) * SIZE + x0 + x);
        const j = 3 * (y * w + x);
        const l = luma(base[i], base[i + 1], base[i + 2]);
        const ml = luma(medians[0][j], medians[0][j + 1], medians[0][j + 2]);
        const diff = box.both ? Math.abs(l - ml) : l - ml;
        if (diff > (box.threshold ?? 14)) mask[y * w + x] = 1;
      }
    }
    const grown = mask.slice();
    const g = box.grow ?? 2;
    for (let y = g; y < h - g; y++) {
      for (let x = g; x < w - g; x++) {
        if (!mask[y * w + x]) continue;
        for (let dy = -g; dy <= g; dy++) for (let dx = -g; dx <= g; dx++) grown[(y + dy) * w + x + dx] = 1;
      }
    }
    let n = 0;
    for (let k = 0; k < grown.length; k++) {
      if (!grown[k]) continue;
      n++;
      const i = 3 * ((y0 + Math.floor(k / w)) * SIZE + x0 + (k % w));
      maps.forEach((px, p) => px.set(medians[p].subarray(3 * k, 3 * k + 3), i));
    }
    console.log(`  painted out ${n} px at ${box.x},${box.y}`);
  }
}

// Box blur, three passes (close to a Gaussian), done in place on a float image.
function blur(img, r) {
  const tmp = new Float32Array(img.length);
  for (let pass = 0; pass < 3; pass++) {
    for (const [a, b, step, line] of [[img, tmp, 1, SIZE], [tmp, img, SIZE, 1]]) {
      for (let l = 0; l < SIZE; l++) {
        const o = l * line;
        let sum = 0;
        for (let k = -r; k <= r; k++) sum += a[o + Math.min(SIZE - 1, Math.max(0, k)) * step];
        for (let k = 0; k < SIZE; k++) {
          b[o + k * step] = sum / (2 * r + 1);
          sum += a[o + Math.min(SIZE - 1, k + r + 1) * step] - a[o + Math.max(0, k - r) * step];
        }
      }
    }
  }
  return img;
}

// Brightness of the surroundings, from pixels of the same part only, for parts with `flatten`:
// dividing by it removes big worn patches and keeps the fine grain.
function localAverage(lum, label, inside, region) {
  const sum = new Float32Array(SIZE * SIZE);
  const weight = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < lum.length; i++) if (inside[i] && label[i] === region) (sum[i] = lum[i]), (weight[i] = 1);
  blur(sum, 20);
  blur(weight, 20);
  return sum.map((v, i) => (weight[i] > 1e-3 ? v / weight[i] : 0));
}

// The KADAM symbol as a distance field, placed on one island. right and up are the directions
// on the shoe (model space) that the symbol's x and -y follow.
async function stampMark({ islands, regionOfIsland, positions, normal, orm, mark, regionIndex }) {
  const { islandOf, index, uv } = islands;
  const view = mark.view === 'back' ? { right: [0, 0, 1], up: [0, 1, 0], a: 1, b: 2 } : { right: [0, 0, 1], up: [1, 0, 0], a: 0, b: 2 };
  const tris = [];
  for (let t = 0; t < index.length; t += 3) if (islandOf[index[t]] === mark.island) tris.push(t);
  const P = (v) => [positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]];
  const verts = [...new Set(tris.flatMap((t) => [index[t], index[t + 1], index[t + 2]]))].map(P);
  const mean = [0, 1, 2].map((k) => verts.reduce((s, p) => s + p[k], 0) / verts.length);
  const target = [...mean];
  if (mark.at.y !== undefined) target[1] = mark.at.y;
  if (mark.at.along !== undefined) {
    const xs = verts.map((p) => p[0]);
    target[0] = Math.min(...xs) + mark.at.along * (Math.max(...xs) - Math.min(...xs));
  }
  // The triangle under the target, seen along the view direction.
  let best = null;
  for (const t of tris) {
    const [a, b, c] = [0, 1, 2].map((k) => P(index[t + k]));
    const A = [a[view.a], a[view.b]], B = [b[view.a], b[view.b]], C = [c[view.a], c[view.b]];
    const T = [target[view.a], target[view.b]];
    const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(den) < 1e-12) continue;
    const w0 = ((B[1] - C[1]) * (T[0] - C[0]) + (C[0] - B[0]) * (T[1] - C[1])) / den;
    const w1 = ((C[1] - A[1]) * (T[0] - C[0]) + (A[0] - C[0]) * (T[1] - C[1])) / den;
    const w2 = 1 - w0 - w1;
    const miss = Math.max(0, -w0) + Math.max(0, -w1) + Math.max(0, -w2);
    // Prefer the side that faces the viewer (largest coordinate along the view axis).
    const facing = view.a === 1 ? -Math.min(a[0], b[0], c[0]) : Math.max(a[1], b[1], c[1]);
    const score = miss * 100 - facing;
    if (!best || score < best.score) best = { score, t, w: [w0, w1, w2] };
  }
  const centre = [0, 1].map((k) => best.w.reduce((s, w, j) => s + w * uv[2 * index[best.t + j] + k], 0) * SIZE);

  // Texture pixels per metre along right and up, averaged over triangles near the centre.
  const m = [0, 0, 0, 0];
  let total = 0;
  for (const t of tris) {
    const [a, b, c] = [0, 1, 2].map((k) => index[t + k]);
    if (Math.hypot(uv[2 * a] * SIZE - centre[0], uv[2 * a + 1] * SIZE - centre[1]) > 60) continue;
    const e1 = P(b).map((v, k) => v - P(a)[k]);
    const e2 = P(c).map((v, k) => v - P(a)[k]);
    const r1 = dot(e1, view.right), u1 = dot(e1, view.up), r2 = dot(e2, view.right), u2 = dot(e2, view.up);
    const det = r1 * u2 - r2 * u1;
    if (Math.abs(det) < 1e-12) continue;
    const du1 = (uv[2 * b] - uv[2 * a]) * SIZE, du2 = (uv[2 * c] - uv[2 * a]) * SIZE;
    const dv1 = (uv[2 * b + 1] - uv[2 * a + 1]) * SIZE, dv2 = (uv[2 * c + 1] - uv[2 * a + 1]) * SIZE;
    const w = Math.abs(det);
    m[0] += (w * (du1 * u2 - du2 * u1)) / det; // du per right
    m[1] += (w * (dv1 * u2 - dv2 * u1)) / det; // dv per right
    m[2] += (w * (du2 * r1 - du1 * r2)) / det; // du per up
    m[3] += (w * (dv2 * r1 - dv1 * r2)) / det; // dv per up
    total += w;
  }
  const [ur, vr, uu, vu] = m.map((v) => v / total);
  const k = mark.height / 100;
  const box = Math.ceil(Math.hypot(ur, vr, uu, vu) * mark.height * 1.2 + 4 * SPREAD);
  const big = box * SUPER;
  const matrix = [ur * k, vr * k, -uu * k, -vu * k].map((v) => v * SUPER);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${big}" height="${big}"><rect width="100%" height="100%"/><g transform="matrix(${matrix.join(' ')} ${(box / 2) * SUPER} ${(box / 2) * SUPER}) translate(-50 -50)"><path fill="#fff" d="${toPath(symbol)}"/></g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const inside = (x, y) => data[y * big + x] > 127;
  const edge = [];
  for (let y = 1; y < big; y++) for (let x = 1; x < big; x++) if (inside(x, y) !== inside(x - 1, y) || inside(x, y) !== inside(x, y - 1)) edge.push(x, y);
  const field = new Float32Array(box * box);
  for (let y = 0; y < box; y++) {
    for (let x = 0; x < box; x++) {
      const px = Math.floor((x + 0.5) * SUPER);
      const py = Math.floor((y + 0.5) * SUPER);
      let d = Infinity;
      for (let i = 0; i < edge.length; i += 2) d = Math.min(d, (edge[i] - px) ** 2 + (edge[i + 1] - py) ** 2);
      field[y * box + x] = (Math.sqrt(d) / SUPER) * (inside(px, py) ? 1 : -1);
    }
  }
  const alpha = Buffer.alloc(SIZE * SIZE, 255);
  const at = (x, y) => field[Math.min(box - 1, Math.max(0, y)) * box + Math.min(box - 1, Math.max(0, x))];
  const height = (x, y) => Math.min(1, Math.max(0, (at(x, y) + 1.5) / 3)) * 1.5;
  const left = Math.round(centre[0] - box / 2);
  const top = Math.round(centre[1] - box / 2);
  for (let y = 0; y < box; y++) {
    for (let x = 0; x < box; x++) {
      const d = at(x, y);
      if (d < -SPREAD) continue;
      const i = (top + y) * SIZE + left + x;
      if (regionOfIsland.label[i] !== regionIndex) continue; // stay on this part
      alpha[i] = Math.round(159.5 - (95.5 * Math.max(-SPREAD, Math.min(SPREAD, d))) / SPREAD);
      const dx = (height(x + 1, y) - height(x - 1, y)) / 2;
      const dy = (height(x, y + 1) - height(x, y - 1)) / 2;
      const n = [normal[3 * i] / 127.5 - 1 - dx, normal[3 * i + 1] / 127.5 - 1 + dy, normal[3 * i + 2] / 127.5 - 1];
      const l = Math.hypot(...n);
      n.forEach((v, c) => (normal[3 * i + c] = Math.round((v / l + 1) * 127.5)));
      const on = Math.min(1, Math.max(0, d + 0.5));
      orm[3 * i + 1] = Math.round(orm[3 * i + 1] * (1 - on) + 95 * on);
    }
  }
  console.log(`  mark at texture ${centre.map(Math.round)}, ${box}px box`);
  return alpha;
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
await mkdir(OUT, { recursive: true });
const report = [];

for (const [type, cfg] of Object.entries(TYPES)) {
  console.log(`\n${type}`);
  const file = here(`./.source/${cfg.source}/scene.gltf`);
  const doc = await io.read(decodeURIComponent(file.pathname).slice(1));
  const root = doc.getRoot();
  const node = root.listNodes().find((n) => n.getName() === cfg.node);
  const mesh = node.getMesh();
  const prim = mesh.listPrimitives()[0];
  const material = prim.getMaterial();

  // Islands come first, on the untouched vertices, so the numbers match islands.mjs.
  const islands = findIslands(prim);
  const regionOfIsland = new Uint8Array(islands.count).fill(255);
  cfg.regions.forEach((r, i) => r.islands.forEach((id) => (regionOfIsland[id] = i)));
  if (regionOfIsland.includes(255)) throw new Error(`${type}: islands without a part: ${[...regionOfIsland.keys()].filter((i) => regionOfIsland[i] === 255)}`);

  // Stand the shoe up: toe to +x, up to +y, sole on y = 0, centred, LENGTH long.
  const up = norm(cfg.up);
  const toe = norm(cfg.toe.map((v, k) => v - dot(cfg.toe, up) * up[k]));
  const side = cross(toe, up);
  const W = node.getWorldMatrix();
  const R = [toe[0], up[0], side[0], 0, toe[1], up[1], side[1], 0, toe[2], up[2], side[2], 0, 0, 0, 0, 1];
  const mul = (a, b) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[Math.floor(i / 4) * 4 + k], 0));
  transformPrimitive(prim, mul(R, W));
  const pos = prim.getAttribute('POSITION').getArray();
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) (lo[k] = Math.min(lo[k], pos[i + k])), (hi[k] = Math.max(hi[k], pos[i + k]));
  const s = LENGTH / (hi[0] - lo[0]);
  const T = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, -s * (lo[0] + hi[0]) / 2, -s * lo[1], -s * (lo[2] + hi[2]) / 2, 1];
  transformPrimitive(prim, T);
  const positions = prim.getAttribute('POSITION').getArray();
  console.log(`  size ${(LENGTH * 100).toFixed(1)} x ${(s * (hi[1] - lo[1]) * 100).toFixed(1)} x ${(s * (hi[2] - lo[2]) * 100).toFixed(1)} cm`);

  // Textures at 2048px.
  const read = async (tex) => sharp(tex.getImage()).resize(SIZE, SIZE, { kernel: 'lanczos3' }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const base = await read(material.getBaseColorTexture());
  const normal = await read(material.getNormalTexture());
  const orm = await read(material.getMetallicRoughnessTexture());
  await clean([base, normal, orm], cfg.clean);

  const raster = rasterize(islands, regionOfIsland);
  const { label, inside } = raster;
  const sums = cfg.regions.map(() => [0, 0, 0, 0]);
  for (let i = 0; i < label.length; i++) {
    if (!inside[i]) continue;
    for (let c = 0; c < 3; c++) sums[label[i]][c] += LINEAR[base[3 * i + c]];
    sums[label[i]][3]++;
  }
  const average = sums.map(([r, g, b, n]) => [r / n, g / n, b / n]);

  // `even` evens out worn, patchy gloss: roughness moves that far towards the part's mean.
  cfg.regions.forEach((r, k) => {
    if (!r.even) return;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < label.length; i++) if (inside[i] && label[i] === k) (sum += orm[3 * i + 1]), n++;
    const mean = sum / n;
    for (let i = 0; i < label.length; i++) if (label[i] === k) orm[3 * i + 1] = Math.round(mean + (orm[3 * i + 1] - mean) * (1 - r.even));
  });

  const markRegion = cfg.regions.findIndex((r) => r.islands.includes(cfg.mark.island));
  const alpha = await stampMark({ islands, regionOfIsland: raster, positions, normal, orm, mark: cfg.mark, regionIndex: markRegion });
  const lum = Float32Array.from({ length: SIZE * SIZE }, (_, i) => luma(LINEAR[base[3 * i]], LINEAR[base[3 * i + 1]], LINEAR[base[3 * i + 2]]));
  const local = cfg.regions.map((r, k) => r.flatten && localAverage(lum, label, inside, k));
  const detail = Buffer.alloc(SIZE * SIZE * 4);
  for (let i = 0; i < label.length; i++) {
    const l = lum[i];
    const avg = (local[label[i]] && local[label[i]][i]) || luma(...average[label[i]]);
    // `soften` below 1 flattens worn, scratched textures so a new colour reads clean; 0 keeps
    // only the normal map's grain (for colour textures that are almost black).
    const ratio = (l / Math.max(avg, 1e-4)) ** (cfg.regions[label[i]].soften ?? 1);
    detail.fill(toSrgb(Math.min(1, 0.5 * ratio)), 4 * i, 4 * i + 3);
    detail[4 * i + 3] = alpha[i];
  }

  // One node, one material, plus the part number on every vertex.
  for (const n of root.listNodes()) if (n !== node) n.dispose();
  node.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]).setName(type);
  root.listScenes().forEach((sc) => sc.listChildren().forEach((c) => sc.removeChild(c)));
  root.listScenes()[0].addChild(node);
  for (const a of ['TEXCOORD_1', 'TEXCOORD_2', 'TEXCOORD_3']) prim.setAttribute(a, null);
  prim.setAttribute(
    '_REGION',
    doc.createAccessor('region').setType('SCALAR')
      .setArray(Uint8Array.from(islands.islandOf, (id) => (id < 0 ? 0 : regionOfIsland[id])))
      .setBuffer(root.listBuffers()[0]),
  );
  material.setName(`kadam-${type}`).setDoubleSided(true).setOcclusionTexture(material.getMetallicRoughnessTexture());
  mesh.setName(type);
  root.listBuffers().slice(1).forEach((b) => b.dispose());
  root.getAsset().copyright = `${cfg.credit} for KADAM`;
  await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

  const slots = [
    { t: material.getNormalTexture(), px: normal, name: 'normal', quality: 86 },
    { t: material.getMetallicRoughnessTexture(), px: orm, name: 'orm', quality: 78 },
    { t: material.getBaseColorTexture(), px: detail, name: 'detail', quality: 78 },
  ];
  if (!root.listExtensionsUsed().some((e) => e.extensionName === 'EXT_texture_webp')) {
    doc.createExtension(ALL_EXTENSIONS.find((e) => e.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
  }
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
    const out = new URL(`${type}-${size / 1024}k.glb`, OUT);
    await writeFile(out, await io.writeBinary(doc));
    report.push([`${type}-${size / 1024}k.glb`, (await stat(out)).size, parts.join(', ')]);
  }

  const hex = (c) => `#${c.map((v) => toSrgb(v).toString(16).padStart(2, '0')).join('')}`;
  await writeFile(
    new URL(`${type}.json`, DATA),
    `${JSON.stringify(
      {
        regions: cfg.regions.map(({ id, label: name }) => ({ id, label: name })),
        mark: cfg.mark.region,
        credit: cfg.credit,
        presets: { original: Object.fromEntries(average.map((c, i) => [cfg.regions[i].id, hex(c)])) },
      },
      null,
      2,
    )}\n`,
  );
}

console.log('\nModel report');
for (const [name, bytes, parts] of report) console.log(name.padEnd(20), kb(bytes).padStart(8), parts);
