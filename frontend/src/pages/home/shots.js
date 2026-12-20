// The camera shots of the night story, and the words that go with them.
//   turn      around the shoe, in radians: 0 looks at the outer side, positive moves to the toe
//   tilt      up (positive) or down (negative)
//   distance  how far away
//   x, y      where the shoe sits on screen, as a part of its width and height from the centre
//   roll      leaning the camera sideways
//   enter     the side the words come from: x -1 left, 1 right; y -1 above, 1 below. It matches the
//             way the picture moves: when the camera dives under the shoe, everything rises.
//   callouts  labels with a line to a `point` on the shoe (in the shoe's own space); `label` is where
//             the label stands: right and down from the middle of the shoe, in screen heights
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
    enter: { x: -1, y: 0 }, step: 'Mesh', hindi: 'हवा',
    title: 'Breathes as you move',
    text: 'A knitted upper lets heat out and keeps its shape.',
    callouts: [
      { name: 'Knitted mesh', region: 'upper', detail: 'One piece from heel to toe, so nothing rubs.', point: [0.58, -0.16, 0.18], label: { wide: [0.3, -0.28], phone: [0.04, -0.17] } },
      { name: 'Side panels', region: 'accents', detail: 'Hold the middle of your foot in place.', point: [0.06, -0.18, 0.31], label: { wide: [0.16, 0.32], phone: [-0.16, 0.19] } },
    ],
  },
  {
    id: 'sole', turn: 0.35, tilt: -1.08, distance: 5.2, x: -0.18, y: 0, roll: -0.35,
    phone: { distance: 8.6, x: 0, y: 0.16 },
    enter: { x: 0, y: 1 }, step: 'Sole', hindi: 'पकड़',
    title: 'Grips, then lets go',
    text: 'A rubber outsole under soft foam. Firm on wet roads, light on stairs.',
    callouts: [
      { name: 'Rubber outsole', region: 'outsole', detail: 'Fine grooves run across it for grip.', point: [0.45, -0.5, 0.15], label: { wide: [0.24, 0.32], phone: [0.02, 0.23] } },
      { name: 'Foam midsole', region: 'midsole', detail: 'Softens the landing on every step.', point: [-0.4, -0.42, 0.26], label: { wide: [-0.36, -0.3], phone: [-0.19, -0.17] } },
    ],
  },
  {
    id: 'heel', turn: -1.12, tilt: 0.22, distance: 3.9, x: 0.16, y: 0.02, roll: 0.06,
    phone: { distance: 6.4, x: 0, y: 0.16 },
    enter: { x: -1, y: 0 }, step: 'Heel', hindi: 'निशान',
    title: 'Signed at the heel',
    text: 'Our staircase sits where every step begins.',
    callouts: [
      { name: 'KADAM mark', region: 'heel', detail: 'A K whose arm is a three-step staircase.', point: [-0.83, 0.12, -0.04], label: { wide: [-0.58, 0.28], phone: [-0.19, 0.265] } },
      { name: 'Pull tab', region: 'tabs', detail: 'One at the heel, one at the tongue.', point: [-0.84, 0.28, -0.01], label: { wide: [0.16, -0.36], phone: [0.04, -0.18] } },
    ],
  },
  {
    id: 'top', turn: 0.18, tilt: 1.12, distance: 5, x: -0.17, y: 0, roll: 0.5,
    phone: { distance: 8.4, x: 0, y: 0.16 },
    enter: { x: 0, y: -1 }, step: 'Laces', hindi: 'आराम',
    title: 'Holds without pressing',
    text: 'Flat laces spread the pressure across your foot.',
    callouts: [
      { name: 'Flat laces', region: 'laces', detail: 'Wide and thin, so you do not feel them.', point: [0.08, 0.14, 0.05], label: { wide: [0.31, 0.3], phone: [0.04, 0.24] } },
      { name: 'Soft lining', region: 'lining', detail: 'Padded around the ankle.', point: [-0.59, -0.29, -0.12], label: { wide: [-0.02, -0.36], phone: [0, -0.18] } },
    ],
  },
];

export const framing = ({ turn, tilt, distance, x, y, roll, phone }, layout) => ({ turn, tilt, distance, x, y, roll, air: 1, ...(layout === 'phone' ? { ...phone, air: 0 } : {}) });
