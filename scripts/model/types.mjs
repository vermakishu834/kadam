// The two extra shoe types: where each comes from, which UV island belongs to which part,
// how the model stands, where the KADAM mark goes and which marks of the artist are painted out.
// Island numbers are the order in which islands.mjs finds them (node model/islands.mjs <name>).
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const TYPES = {
  chelsea: {
    source: 'chelsea', // .source/chelsea/scene.gltf, from the Sketchfab zip
    node: 'Object_2',
    credit: '"Chelsea Boots Lowpoly" by MalahovaVladislava, CC BY 4.0, modified',
    // Directions in the source's world space, measured from the sole (plane fit) and the pull tabs.
    up: [-0.0278, 0.9996, 0.0047],
    toe: [-0.9508, -0.025, -0.3089],
    regions: [
      { id: 'leather', label: 'Leather upper', islands: [7, 46, 47, 49], soften: 0, even: 0.8 },
      { id: 'gore', label: 'Elastic sides', islands: [45, 48] },
      { id: 'tabs', label: 'Pull tabs', islands: [50, 57], soften: 0, even: 0.6 },
      { id: 'collar', label: 'Collar trim', islands: range(51, 56), soften: 0, even: 0.6 },
      { id: 'sole', label: 'Lug sole', islands: [0, 3], soften: 0.3 },
      { id: 'tread', label: 'Tread', islands: [1, 2, 4, 5, 6, 8, 9, ...range(10, 44)], soften: 0.4 },
    ],
    // On the back strip, seen from behind (right = +z), a little above the sole.
    mark: { island: 49, region: 'tabs', height: 0.022, at: { y: 0.085 }, view: 'back' },
    clean: [],
  },
  loafer: {
    source: 'loafer',
    node: 'Object_4', // the source is a pair; this is one shoe
    credit: '"Leather women\'s shoes" by SUSUSUBE, CC BY 4.0, modified',
    up: [-0.7305, 0.6662, -0.1502],
    toe: [-0.675, -0.6708, 0.3073],
    regions: [
      { id: 'vamp', label: 'Moc toe', islands: [1, 15, 16, 17] },
      { id: 'quarters', label: 'Quarters', islands: [0, 2, 6, 7, 8, 9] },
      { id: 'strap', label: 'Penny strap', islands: range(18, 25) },
      { id: 'lining', label: 'Lining', islands: [3, 4, 5] },
      { id: 'insole', label: 'Insole', islands: [13] },
      { id: 'sole', label: 'Sole', islands: [10, 14] },
      { id: 'heel', label: 'Block heel', islands: [11, 12] },
    ],
    // On the insole near the heel, seen from above with the toe pointing up.
    mark: { island: 13, region: 'quarters', height: 0.026, at: { along: 0.22 }, view: 'top' },
    // The artist's own marks (a code and logo on the lining, a bear and "Made in Blender" on
    // the insole, a faint bear under the sole), in 2048px texture space.
    clean: [
      { x: 500, y: 400, w: 200, h: 200 },
      { x: 1840, y: 600, w: 190, h: 170, both: true, threshold: 6, median: 31, grow: 3 },
      { x: 595, y: 1280, w: 110, h: 115, both: true, threshold: 4, median: 31, grow: 3 },
    ],
  },
};
