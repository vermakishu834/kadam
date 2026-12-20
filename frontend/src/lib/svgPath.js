// Turns an SVG path into its corner points. It knows the commands our logo files use:
// M (start), h, v, l (lines) and c (curve, of which only the end is kept).
export function pathToPoints(path) {
  const points = [];
  let x = 0;
  let y = 0;
  for (const [, command, numbers] of path.matchAll(/([Mhvlc])([^A-Za-z]*)/g)) {
    const values = numbers.trim().split(/[\s,]+/).map(Number);
    const [a, b] = values.slice(-2);
    if (command === 'M') [x, y] = [a, b];
    else if (command === 'h') x += a;
    else if (command === 'v') y += a;
    else [x, y] = [x + a, y + b];
    points.push([x, y]);
  }
  return points;
}
