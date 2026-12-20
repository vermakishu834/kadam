// Small drawing kit for building letters out of simple shapes.
// Units: letters are 100 high, y points down, 0 is the top and 100 the baseline.
import paper from 'paper';

paper.setup(new paper.Size(10, 10));

export const poly = (...pts) => new paper.Path({ segments: pts, closed: true, insert: false });
export const rect = (x1, y1, x2, y2) => poly([x1, y1], [x2, y1], [x2, y2], [x1, y2]);
export const circle = (x, y, r) => new paper.Path.Circle({ center: [x, y], radius: r, insert: false });
export const round = (x1, y1, x2, y2, r) =>
  new paper.Path.Rectangle({ from: [x1, y1], to: [x2, y2], radius: r, insert: false });

// A straight stroke whose ends are cut flat (parallel to the baseline). `w` is its horizontal width.
export const bar = (x1, y1, x2, y2, w) =>
  poly([x1 - w / 2, y1], [x1 + w / 2, y1], [x2 + w / 2, y2], [x2 - w / 2, y2]);
// The same, with ends cut upright. `h` is its vertical height.
export const vbar = (x1, y1, x2, y2, h) =>
  poly([x1, y1 - h / 2], [x2, y2 - h / 2], [x2, y2 + h / 2], [x1, y1 + h / 2]);

export const union = (...s) => s.reduce((a, b) => a.unite(b, { insert: false }));
export const cut = (a, ...s) => s.reduce((r, b) => r.subtract(b, { insert: false }), a);
export const clip = (a, b) => a.intersect(b, { insert: false });
export const move = (s, x, y = 0) => {
  const c = s.clone({ insert: false });
  c.translate(new paper.Point(x, y));
  return c;
};
export const scale = (s, kx, ky = kx) => {
  const c = s.clone({ insert: false });
  c.scale(kx, ky, new paper.Point(0, 0));
  return c;
};

// Places letters one after another. `gaps` are the spaces between neighbours, set by eye.
export function word(letters, gaps) {
  let x = 0;
  return letters.map((letter, i) => {
    const placed = move(letter, x - letter.bounds.left);
    x = placed.bounds.right + (gaps[i] ?? 0);
    return placed;
  });
}

// Clean path data: rounded numbers, no hidden leftovers from the shape maths.
export function toPath(shape) {
  const s = shape.clone({ insert: false });
  s.reorient?.(true, true);
  (s.children ?? [s]).slice().forEach((c) => Math.abs(c.area) < 0.5 && c.remove());
  return s.getPathData(null, 2);
}

// Polygon whose corners are true circular arcs of the given radius.
export function softPoly(radius, ...pts) {
  const path = new paper.Path({ insert: false, closed: true });
  pts.forEach((p, i) => {
    const at = new paper.Point(p);
    const a = new paper.Point(pts.at(i - 1)).subtract(at).normalize();
    const b = new paper.Point(pts[(i + 1) % pts.length]).subtract(at).normalize();
    const angle = Math.acos(a.dot(b));
    const reach = radius / Math.tan(angle / 2);
    const handle = (4 / 3) * Math.tan((Math.PI - angle) / 4) * radius;
    path.add(new paper.Segment(at.add(a.multiply(reach)), null, a.multiply(-handle)));
    path.add(new paper.Segment(at.add(b.multiply(reach)), b.multiply(-handle), null));
  });
  return path;
}
