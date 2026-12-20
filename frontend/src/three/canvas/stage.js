// The link between the page and the 3D scene.
//
//   stage     plain numbers. GSAP changes them, the scene reads them on every frame.
//             Changing them never re-renders React, so scrolling stays smooth.
//   useStage  the few things that do need a re-render: is it on, is it ready, which colours.
import { create } from 'zustand';
import { COLOURWAYS } from '../../data/colourways.js';
import { hasWebGL, pickTier } from './quality.js';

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
  light: { env: 0.8, key: 2.6, rim: 0, fill: 0.6 },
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
  tier: pickTier(),
  colourway: COLOURWAYS.kesar,
}));

export const showStage = (active) => useStage.setState(active ? { active, wanted: true } : { active });
