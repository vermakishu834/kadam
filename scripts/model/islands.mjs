// Draws a model's UV islands over its colour texture, numbered, so regions can be assigned.
// Run: node model/islands.mjs chelsea   (reads model/.source/chelsea/scene.gltf)
// Writes .source/<name>/islands.png and islands.json (both stay out of git).
import { writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';

const name = process.argv[2];
const dir = new URL(`./.source/${name}/`, import.meta.url);
const SIZE = 2048;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(decodeURIComponent(new URL('scene.gltf', dir).pathname).slice(1));
const root = doc.getRoot();

const islands = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const m = node.getWorldMatrix();
  mesh.listPrimitives().forEach((prim, p) => {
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
    const byRoot = new Map();
    for (let t = 0; t < index.length; t += 3) {
      const r = find(index[t]);
      if (!byRoot.has(r)) byRoot.set(r, { node: node.getName(), mesh: mesh.getName(), prim: p, tris: [], uv, pos, m });
      byRoot.get(r).tris.push(t);
      byRoot.get(r).index = index;
    }
    islands.push(...byRoot.values());
  });
}

const world = (m, x, y, z) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
const svg = [];
const list = islands.map((isl, id) => {
  const u = [], v = [], w = [[Infinity, -Infinity], [Infinity, -Infinity], [Infinity, -Infinity]];
  let area = 0;
  for (const t of isl.tris) {
    const vs = [0, 1, 2].map((k) => isl.index[t + k]);
    const pts = vs.map((i) => [isl.uv[2 * i] * SIZE, isl.uv[2 * i + 1] * SIZE]);
    area += Math.abs((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])) / 2;
    pts.forEach(([a, b]) => (u.push(a), v.push(b)));
    for (const i of vs) {
      const p = world(isl.m, isl.pos[3 * i], isl.pos[3 * i + 1], isl.pos[3 * i + 2]);
      p.forEach((c, k) => ((w[k][0] = Math.min(w[k][0], c)), (w[k][1] = Math.max(w[k][1], c))));
    }
    svg.push(`<polygon points="${pts.map((q) => q.join(',')).join(' ')}" fill="hsl(${(id * 137) % 360} 90% 55%)" fill-opacity="0.35"/>`);
  }
  const cx = u.reduce((a, b) => a + b) / u.length, cy = v.reduce((a, b) => a + b) / v.length;
  return { id, node: isl.node, prim: isl.prim, tris: isl.tris.length, uvArea: Math.round(area), uv: [cx, cy].map(Math.round), world: w.map((r) => r.map((c) => +c.toFixed(3))) };
});
for (const i of list) {
  svg.push(`<text x="${i.uv[0]}" y="${i.uv[1]}" font-size="${i.tris > 200 ? 44 : 26}" font-family="Arial" font-weight="bold" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke" text-anchor="middle">${i.id}</text>`);
}
const base = root.listMaterials()[0].getBaseColorTexture();
const img = await sharp(base.getImage()).resize(SIZE, SIZE).removeAlpha()
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${svg.join('')}</svg>`) }])
  .jpeg({ quality: 85 }).toBuffer();
await writeFile(new URL('islands.jpg', dir), img);
await writeFile(new URL('islands.json', dir), JSON.stringify(list, null, 1));
console.log(name, 'islands:', list.length);
for (const i of list) console.log(i.id, i.node, 'prim', i.prim, 'tris', i.tris, 'uvArea', i.uvArea, 'world', JSON.stringify(i.world));
