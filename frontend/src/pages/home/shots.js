// The camera shots of the night story, and the words that go with them.
//   turn      around the shoe, in radians: 0 looks at the outer side, positive moves to the toe
//   tilt      up (positive) or down (negative)
//   distance  how far away
//   x, y      where the shoe sits on screen, as a part of its width and height from the centre
//   roll      leaning the camera sideways
// `phone` replaces values on narrow screens, where the shoe stays above the words.
export const OPENING = {
  turn: 0.75, tilt: 0.16, distance: 6, x: 0.2, y: 0, roll: 0.1,
  phone: { distance: 8.6, x: 0, y: -0.06 },
  hindi: 'रात',
  title: 'After dark',
};

export const SHOTS = [
  {
    id: 'side', turn: -0.12, tilt: 0.06, distance: 4.5, x: 0.17, y: 0, roll: 0,
    phone: { distance: 10, x: 0, y: 0.16 },
    title: 'Breathes as you move',
    text: 'A knitted upper lets heat out and keeps its shape.',
  },
  {
    id: 'sole', turn: 0.35, tilt: -1.08, distance: 5.2, x: -0.18, y: 0, roll: -0.35,
    phone: { distance: 8.6, x: 0, y: 0.16 },
    title: 'Grips, then lets go',
    text: 'A rubber outsole under soft foam. Firm on wet roads, light on stairs.',
  },
  {
    id: 'heel', turn: -1.12, tilt: 0.22, distance: 3.9, x: 0.16, y: 0.02, roll: 0.06,
    phone: { distance: 6.4, x: 0, y: 0.16 },
    title: 'Signed at the heel',
    text: 'Our staircase sits where every step begins.',
  },
  {
    id: 'top', turn: 0.18, tilt: 1.12, distance: 5, x: -0.17, y: 0, roll: 0.5,
    phone: { distance: 8.4, x: 0, y: 0.16 },
    title: 'Holds without pressing',
    text: 'Flat laces spread the pressure across your foot.',
  },
];

export const framing = ({ turn, tilt, distance, x, y, roll, phone }, layout) => ({ turn, tilt, distance, x, y, roll, ...(layout === 'phone' ? phone : {}) });
