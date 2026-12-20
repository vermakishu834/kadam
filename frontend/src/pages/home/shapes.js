// The big shape behind the shoe. It changes into another shape on every camera flight.
// A morph is only a list of points moving to new places, so every shape needs the same number of
// points, in an order that makes the journeys short. `matchPoints` takes care of both.
import logo from '../../data/logo.json';

const POINTS = 32;

// Our symbol is drawn with horizontal, vertical and slanted lines only: easy to turn into points.
function pathToPoints(path) {
  const points = [];
  let x = 0;
  let y = 0;
  for (const [, command, numbers] of path.matchAll(/([Mhvl])([^A-Za-z]*)/g)) {
    const [a, b] = numbers.split(',').map(Number);
    if (command === 'M') [x, y] = [a, b];
    else if (command === 'h') x += a;
    else if (command === 'v') y += a;
    else [x, y] = [x + a, y + b];
    points.push([x, y]);
  }
  return points;
}

// All shapes sit around 0, 0: the middle of the shoe. The screen is 100 high.
const SHAPES = {
  moon: [[-14, -34], [14, -34], [14, -28], [24, -28], [24, -18], [30, -18], [30, 18], [24, 18], [24, 28], [14, 28], [14, 34], [-14, 34], [-14, 28], [-24, 28], [-24, 18], [-30, 18], [-30, -18], [-24, -18], [-24, -28], [-14, -28]],
  side: [[-58, 34], [-58, 16], [-30, 16], [-30, -2], [-2, -2], [-2, -20], [26, -20], [26, -38], [58, -38], [58, 34]],
  sole: [[-46, 40], [-46, 10], [-28, 10], [-28, -8], [-10, -8], [-10, -26], [8, -26], [8, -42], [46, -42], [46, -12], [28, -12], [28, 6], [10, 6], [10, 24], [-8, 24], [-8, 40]],
  heel: pathToPoints(logo.symbol.paths[0]).map(([x, y]) => [(x - 50) * 0.92, (y - 50) * 0.92]),
  top: [[-13, -44], [13, -44], [13, -28], [28, -28], [28, -13], [44, -13], [44, 13], [28, 13], [28, 28], [13, 28], [13, 44], [-13, 44], [-13, 28], [-28, 28], [-28, 13], [-44, 13], [-44, -13], [-28, -13], [-28, -28], [-13, -28]],
};

const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);

// Splits the longest edges until there are enough points. The shape looks the same.
function addPoints(shape) {
  const points = [...shape];
  while (points.length < POINTS) {
    const lengths = points.map((p, i) => distance(p, points[(i + 1) % points.length]));
    const i = lengths.indexOf(Math.max(...lengths));
    const [a, b] = [points[i], points[(i + 1) % points.length]];
    points.splice(i + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return points;
}

// Any point may be the first one. Choose the start that makes the total journey shortest.
function matchPoints(shape, before) {
  const points = addPoints(shape);
  if (!before) return points;
  const turned = points.map((_, start) => [...points.slice(start), ...points.slice(0, start)]);
  const journey = (candidate) => candidate.reduce((sum, p, i) => sum + distance(p, before[i]) ** 2, 0);
  return turned.reduce((best, candidate) => (journey(candidate) < journey(best) ? candidate : best));
}

// Same direction around the shape everywhere, or a morph would turn it inside out.
const area = (shape) => shape.reduce((sum, [x, y], i) => sum + x * shape[(i + 1) % shape.length][1] - shape[(i + 1) % shape.length][0] * y, 0);
const clockwise = (shape) => (area(shape) > 0 ? shape : [...shape].reverse());

let before = null;
export const MORPHS = Object.fromEntries(
  Object.entries(SHAPES).map(([name, shape]) => {
    before = matchPoints(clockwise(shape), before);
    return [name, before.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ')];
  }),
);
