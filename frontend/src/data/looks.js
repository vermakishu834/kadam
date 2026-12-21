// The lookbook: one day in four moments. Each look has a picture of one pair, rendered from our own
// 3D shoes (`npm run looks`, see /lab/look?look=subah), and two more shoes from the catalogue.
//
// scene: how the pair is posed. Every shoe: x, y (lift), z in world units (a shoe is 2 long, its
// sole at y = -0.5), turns rx, ry, rz in radians, and `left` for the mirrored left shoe.
// camera: turn and tilt around the pair, like /lab/render; fov only where the pair needs more room.
export const LOOKS = [
  {
    id: 'subah',
    name: 'Subah',
    hindi: 'सुबह',
    time: '6:10 am',
    line: 'Out before the city wakes.',
    text: 'Empty roads, the first chai, a long walk to nowhere in particular. Light shoes for the coolest hour.',
    surface: 'on-saffron',
    shoe: 'neem',
    alt: 'Neem sneakers, the left one lifted mid-step behind the right.',
    with: ['chai', 'gehu'],
    light: 'morning',
    camera: { turn: 0.62, tilt: 0.22 },
    scene: [
      { x: 0.55, y: 0, z: 0.42, ry: 0.05 },
      { x: -0.75, y: 0.32, z: -0.42, ry: 0.05, rz: -0.38, left: true },
    ],
  },
  {
    id: 'dopahar',
    name: 'Dopahar',
    hindi: 'दोपहर',
    time: '1:30 pm',
    line: 'Heat on the stone steps.',
    text: 'The stepwell at noon: one step down into the shade, one step back up into the sun.',
    surface: 'on-rice',
    shoe: 'dhoop',
    alt: 'Dhoop sneakers on two stone steps, one foot a step higher than the other.',
    with: ['mehendi', 'kesar'],
    light: 'noon',
    camera: { turn: 0.5, tilt: 0.3, fov: 21 }, // wider: the stairs need room
    stairs: true,
    scene: [
      { x: 0.7, y: 0.5, z: 0.38, ry: 0.1 },
      { x: -1.05, y: 0, z: -0.38, ry: 0.1, left: true },
    ],
  },
  {
    id: 'shaam',
    name: 'Shaam',
    hindi: 'शाम',
    time: '6:45 pm',
    line: 'The long walk home.',
    text: 'Shoes off at the door, one fallen on its side. The sole has done its work today.',
    surface: 'on-clay',
    shoe: 'sindoor',
    alt: 'Sindoor loafers kicked off, one standing, one fallen on its side showing the sole.',
    with: ['jamun', 'geru'],
    light: 'dusk',
    camera: { turn: 0.85, tilt: 0.42 },
    scene: [
      { x: -0.2, y: 0, z: -0.5, ry: 0.35, left: true },
      { x: 0.55, y: 0.05, z: 0.75, ry: -0.5, rx: -1.45 },
    ],
  },
  {
    id: 'raat',
    name: 'Raat',
    hindi: 'रात',
    time: '11:20 pm',
    line: 'Late trains, bright soles.',
    text: 'The last local, the city still awake. Black boots with a lug sole that grips a wet platform.',
    surface: 'on-night',
    shoe: 'koyla',
    alt: 'Koyla Chelsea boots standing side by side, lit blue from behind.',
    with: ['raat', 'badal'],
    light: 'night',
    camera: { turn: 0.38, tilt: 0.12 },
    scene: [
      { x: 0.5, y: 0, z: 0.4, ry: -0.15 },
      { x: -0.65, y: 0, z: -0.4, ry: 0.2, left: true },
    ],
  },
];

// The lights of each moment: [key colour, key strength, rim colour, rim strength].
export const LIGHTS = {
  morning: ['#fff1d8', 2.4, '#f9a11b', 2.2],
  noon: ['#ffffff', 3.2, '#fff3dc', 1.2],
  dusk: ['#ffd2a8', 2.2, '#b8452a', 2.6],
  night: ['#dfe2ff', 2.3, '#6f78ff', 4.2],
};

export const lookPicture = (id, size) => `/looks/${id}${size ? `-${size}` : ''}.webp`;
export const lookSet = (id) => `${lookPicture(id, 700)} 700w, ${lookPicture(id)} 1400w`;
