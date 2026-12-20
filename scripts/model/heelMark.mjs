// Puts the KADAM symbol on the blank heel patch.
//
// The symbol is stored as a signed distance field: each pixel holds its distance to the
// symbol's edge instead of "inside or outside". The shader finds the edge again at any zoom,
// so a 90px mark stays sharp when the camera is close.
import sharp from 'sharp';
import { symbol } from '../brand/logo.mjs';
import { toPath } from '../brand/geometry.mjs';

const HEEL_ISLAND = 50;
const CENTER = [597, 668]; // texture pixel in the middle of the patch
const HEIGHT = 0.098; // symbol height in model units; the patch is 0.2 high
export const SPREAD = 8; // the field covers this many pixels on each side of the edge
const SUPER = 8;
const BOX = 160;

// How texture pixels move when you travel up (+y) and right (+z) on the shoe, seen from behind.
function patchAxes({ islandOf, index, uv }, pos, size) {
  const m = [0, 0, 0, 0];
  let total = 0;
  for (let t = 0; t < index.length; t += 3) {
    if (islandOf[index[t]] !== HEEL_ISLAND) continue;
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const near = Math.hypot(uv[2 * a] * size - CENTER[0], uv[2 * a + 1] * size - CENTER[1]);
    if (near > 45) continue;
    const z1 = pos[3 * b + 2] - pos[3 * a + 2];
    const y1 = pos[3 * b + 1] - pos[3 * a + 1];
    const z2 = pos[3 * c + 2] - pos[3 * a + 2];
    const y2 = pos[3 * c + 1] - pos[3 * a + 1];
    const det = z1 * y2 - z2 * y1;
    if (Math.abs(det) < 1e-9) continue;
    const du1 = (uv[2 * b] - uv[2 * a]) * size;
    const du2 = (uv[2 * c] - uv[2 * a]) * size;
    const dv1 = (uv[2 * b + 1] - uv[2 * a + 1]) * size;
    const dv2 = (uv[2 * c + 1] - uv[2 * a + 1]) * size;
    const w = Math.abs(det);
    m[0] += (w * (du1 * y2 - du2 * y1)) / det; // du per z
    m[1] += (w * (dv1 * y2 - dv2 * y1)) / det; // dv per z
    m[2] += (w * (du2 * z1 - du1 * z2)) / det; // du per y
    m[3] += (w * (dv2 * z1 - dv1 * z2)) / det; // dv per y
    total += w;
  }
  return m.map((v) => v / total);
}

async function distanceField(axes) {
  const [uz, vz, uy, vy] = axes;
  const k = HEIGHT / 100;
  const half = BOX / 2;
  // Symbol x goes right (+z); symbol y goes down (-y).
  const matrix = [uz * k, vz * k, -uy * k, -vy * k].map((v) => v * SUPER);
  const big = BOX * SUPER;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${big}" height="${big}"><rect width="100%" height="100%"/><g transform="matrix(${matrix.join(' ')} ${half * SUPER} ${half * SUPER}) translate(-50 -50)"><path fill="#fff" d="${toPath(symbol)}"/></g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const inside = (x, y) => data[y * big + x] > 127;

  const edge = [];
  for (let y = 1; y < big; y++) {
    for (let x = 1; x < big; x++) {
      if (inside(x, y) !== inside(x - 1, y) || inside(x, y) !== inside(x, y - 1)) edge.push(x, y);
    }
  }
  const field = new Float32Array(BOX * BOX);
  for (let y = 0; y < BOX; y++) {
    for (let x = 0; x < BOX; x++) {
      const px = Math.floor((x + 0.5) * SUPER);
      const py = Math.floor((y + 0.5) * SUPER);
      let best = Infinity;
      for (let i = 0; i < edge.length; i += 2) {
        best = Math.min(best, (edge[i] - px) ** 2 + (edge[i + 1] - py) ** 2);
      }
      field[y * BOX + x] = (Math.sqrt(best) / SUPER) * (inside(px, py) ? 1 : -1);
    }
  }
  return field;
}

// Presses the mark into the normal map, makes it glossier, and returns the alpha channel
// that carries the field: 255 far outside, about 160 on the edge, 64 deep inside.
export async function stampHeel({ islands, positions, normal, orm, size }) {
  const field = await distanceField(patchAxes(islands, positions, size));
  const alpha = Buffer.alloc(size * size, 255);
  const at = (x, y) => field[Math.min(BOX - 1, Math.max(0, y)) * BOX + Math.min(BOX - 1, Math.max(0, x))];
  const height = (x, y) => Math.min(1, Math.max(0, (at(x, y) + 1.5) / 3)) * 1.5;

  for (let y = 0; y < BOX; y++) {
    for (let x = 0; x < BOX; x++) {
      const d = at(x, y);
      if (d < -SPREAD) continue;
      const i = (CENTER[1] - BOX / 2 + y) * size + CENTER[0] - BOX / 2 + x;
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
  return alpha;
}
