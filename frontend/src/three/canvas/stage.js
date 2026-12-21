// The link between the page and the 3D scene.
//
//   stage     plain numbers. GSAP changes them, the scene reads them on every frame.
//             Changing them never re-renders React, so scrolling stays smooth.
//   useStage  the few things that do need a re-render: is it on, is it ready, which colours.
import { create } from 'zustand';
import { COLOURWAYS } from '../../data/colourways.js';
import { hasWebGL, pickTier } from './quality.js';

// The resting camera. Everything placed by screen position is measured with this one.
export const CAMERA = { turn: 0, tilt: 0, distance: 6, x: 0, y: 0, roll: 0, air: 0 };
// `air` 1: move back on squarer screens, where the shoe would cover the words beside it.
export const LENS = 30; // field of view, in degrees
export const SOLE = 0.51; // from the shoe's centre to the ground, before scaling

// The visible area around the shoe, in world units, for the resting camera.
const VIEW_HEIGHT = 2 * CAMERA.distance * Math.tan((LENS * Math.PI) / 360);
export const view = (size) => ({ width: (VIEW_HEIGHT * size.width) / size.height, height: VIEW_HEIGHT });
// The value of `ground` that puts the middle of the shoe in the middle of the world.
export const centred = (scale) => 0.5 + (SOLE * scale) / VIEW_HEIGHT;

export const stage = {
  loaded: 0, // how much of the shoe has been downloaded, 0 to 1
  shoe: {
    x: 0, // from the centre, as a part of the screen width
    ground: 0.64, // where the sole stands, as a part of the screen height from the top
    lift: 0, // height above the ground, as a part of the screen height
    scale: 1,
    rx: 0,
    ry: 0,
    rz: 0,
  },
  camera: { ...CAMERA }, // see pages/home/shots.js for the meaning of each number
  light: { env: 0.8, key: 2.6, rim: 0, fill: 0.6, seek: 0 }, // seek 1: the main light follows the pointer
  // The word KADAM as 3D stairs: which letter is under the shoe, how far each has risen, and how
  // much each is pressed down. See scenes/Letters.jsx.
  letters: { on: 0, at: 0, size: 0.3, rise: [0, 0, 0, 0, 0], press: [0, 0, 0, 0, 0] },
  highlight: null, // the part of the shoe that is lit up, for example 'laces'
  recolour: null, // a palette that must appear at once instead of gliding in
  onPins: null, // called after every frame with a function that finds shoe points on the screen
  // The customizer: right of the seam (a part of the screen width) the shoe wears `yours`.
  // null: no seam, one colouring everywhere.
  seam: null,
  yours: null, // { upper: '#...', ... } with the model's parts
  pick: null, // (clientX, clientY) => number of the part under that point, or null. Set by the scene.
  spin: 0, // a full turn after a click, added to shoe.ry, which belongs to the scroll timeline
  hop: 0, // the same for shoe.lift
  panel: 0, // a product page's size panel is open (1): the shoe steps aside to make room
  view: { turn: 0, tilt: 0, zoom: 1 }, // the 360° viewer on product pages, added to the shoe on top of everything
  scrolled: 0, // how far the pinned section has left the screen, in screen heights
  follow: 1, // how much the shoe turns towards the pointer
  travel: 0, // stairs climbed so far: the dust slides past with it
  dust: 0, // how visible the floating dust is
  glow: 0, // strength of the bloom, 0 switches it off
  pointer: { x: 0, y: 0, inside: 0 }, // -1 to 1 from the centre; inside = 1 once the mouse has moved
};

export const useStage = create(() => ({
  supported: hasWebGL(),
  active: false, // a 3D section is on screen
  wanted: false, // some page has asked for 3D, so load the canvas
  ready: false, // the shoe is loaded and compiled
  readyModel: null, // which shoe type `ready` is about
  tier: pickTier(),
  colourway: COLOURWAYS.kesar, // the visitor's choice on the home page
  guest: null, // the colours of the product page that is open; they go before `colourway`
  model: 'sneaker', // the guest's shoe type (src/three/shoe/models.js); the home page uses the sneaker
}));

// Shows one product (its colours and its shoe type) without touching the visitor's own choice.
// null ends it. Another type means another model: `ready` is false until that one is loaded.
export function dressShoe(guest, model = 'sneaker') {
  stage.recolour = guest ?? useStage.getState().colourway;
  useStage.setState({ guest, model: guest ? model : 'sneaker' });
}

// True when the shoe on the stage is this type and is ready to be drawn.
export const readyFor = (model) => (s) => s.ready && s.readyModel === model;

// Download and prepare the 3D shoe without showing it, because the visitor will probably need it soon.
export const prepareStage = () => useStage.setState({ wanted: true });
export const showStage = (active) => useStage.setState(active ? { active, wanted: true } : { active });
