// The size chart for the sizes KADAM makes (UK 5 to 11; India uses UK sizes). A common chart, not a
// measurement of our own lasts: each UK size is one third of an inch (8.5 mm) longer than the one
// before. `foot` is the longest foot, heel to longest toe, in cm, that a size fits.
export const SIZES = [
  { uk: 5, eu: '38', us: '6', foot: 23.7 },
  { uk: 6, eu: '39', us: '7', foot: 24.5 },
  { uk: 7, eu: '40.5', us: '8', foot: 25.4 },
  { uk: 8, eu: '42', us: '9', foot: 26.2 },
  { uk: 9, eu: '43', us: '10', foot: 27.1 },
  { uk: 10, eu: '44.5', us: '11', foot: 27.9 },
  { uk: 11, eu: '45.5', us: '12', foot: 28.8 },
];

export const RULER = { from: 22, to: 30 }; // cm shown on the size guide's ruler
const STEP = 0.85; // cm between two sizes

// The size for a foot: the smallest one it fits (between two sizes, the larger). null when the
// foot is shorter than UK 5 is made for, or longer than UK 11.
export function sizeFor(cm) {
  if (!(cm > 0)) return null;
  if (cm <= SIZES[0].foot - STEP) return null;
  return SIZES.find(({ foot }) => cm <= foot + 0.001) ?? null;
}
