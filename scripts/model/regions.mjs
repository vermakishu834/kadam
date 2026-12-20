// Which part of the shoe each UV island belongs to.
// An island is a piece of the shoe's surface once it is unfolded flat. Every part of this
// model has its own islands, so a part can be stored per vertex, with no mask texture.
// The numbers are the order in which build.mjs discovers the islands.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const REGIONS = [
  { id: 'upper', label: 'Mesh upper', islands: [7, 17, 18, ...range(19, 24)] },
  { id: 'accents', label: 'Side panels', islands: range(55, 74), main: [55, 60, 65, 70] },
  { id: 'laces', label: 'Laces', islands: range(0, 6) },
  { id: 'tabs', label: 'Pull tabs', islands: range(25, 32) },
  { id: 'lining', label: 'Lining', islands: range(8, 16) },
  { id: 'midsole', label: 'Midsole', islands: [41, 42, 43, 44, 46, 47, 48, 49] },
  { id: 'outsole', label: 'Outsole', islands: [45] },
  { id: 'heel', label: 'Heel patch', islands: range(50, 54) },
  { id: 'eyelets', label: 'Eyelets', islands: range(33, 40) },
];

export const ISLAND_COUNT = 75;

// Branding in the source textures (2048px space). Each box is covered with clean surface
// copied from `from` rows on the same island, with soft edges.
export const PATCHES = [
  { name: 'heel emblem', x: 551, y: 604, w: 88, h: 120, fromY: 566, fromH: 36, shiftX: 12, feather: 5 },
  { name: 'sole lettering', x: 1722, y: 738, w: 96, h: 282, fromY: 452, fromH: 282, shiftX: 8, feather: 12 },
];
