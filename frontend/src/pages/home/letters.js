// The fourth part of the scroll timeline: the shoe climbs the five letters of KADAM.
// The 3D letters are in three/scenes/Letters.jsx, the words on the page in Letters.jsx.
import { gsap } from '../../motion/gsap.js';
import { CAMERA, stage, view } from '../../three/canvas/stage.js';
import { LETTERS, STEP, WORD_WIDTH, middleAt } from '../../data/letterStairs.js';
import { MORNING, STAND } from '../../three/canvas/poses.js';
import { TURNTABLE } from './colours.js';

const ARRIVE = 0.95;
const HOP = 0.42; // one step from letter to letter
const BACK = 0.75; // the camera moves back until the whole word fits
const HOPS = LETTERS.length - 1;
export const LETTERS_LENGTH = ARRIVE + HOPS * HOP + BACK + 0.3;

const PRESS = 0.07; // how much a letter gives way, as a part of its height
// `size` is the height of a letter and `ground` the top of it, as parts of the screen height.
const LAYOUT = {
  wide: { x: 0.14, ground: 0.5, scale: 0.6, size: 0.32, jump: 0.15 },
  phone: { x: 0, ground: 0.52, scale: 0.34, size: 0.19, jump: 0.09 },
};
const CLOSE = { ...CAMERA, turn: 0.42, tilt: 0.14 };
const FAR = { turn: -0.3, tilt: 0.1 };

export function addLetters(timeline, root, at, { layout }) {
  const move = (target, from, to, duration, ease, when) => timeline.fromTo(target, from, { ...to, duration, ease, immediateRender: false }, when);
  const { x, ground, scale, size, jump } = LAYOUT[layout];
  const { letters, shoe } = stage;
  Object.assign(letters, { on: 0, at: 0, size, rise: LETTERS.map(() => 0), press: LETTERS.map(() => 0) });

  // The colours sink away under three falling columns.
  const columns = gsap.utils.toArray('.letters-column', root);
  gsap.set(columns, { yPercent: -101 });
  timeline.to(columns, { yPercent: 0, duration: 0.6, stagger: 0.1, ease: 'push' }, at);
  timeline.to(root.querySelector('.colour-bar'), { autoAlpha: 0, duration: 0.12 }, at);
  const words = gsap.utils.toArray('.letters-words > *', root);
  gsap.set(words, { y: 70, opacity: 0 });
  timeline.to(words, { y: 0, opacity: 1, duration: 0.4, stagger: 0.08, ease: 'stride' }, at + 0.6);

  // The letters rise out of the ground one after another and get their depth.
  move(letters, { on: 0 }, { on: 1 }, 0.01, 'none', at + 0.3);
  LETTERS.forEach((_, i) => move(letters.rise, { [i]: 0 }, { [i]: 1 }, 0.55, 'stride', at + 0.35 + i * 0.09));

  // One big jump from the block onto the K.
  const stand = STAND[layout];
  move(shoe, { x: stand.x, ground: stand.ground, scale: stand.scale }, { x, ground, scale }, ARRIVE - 0.1, 'push', at);
  move(shoe, { ry: TURNTABLE[1] }, { ry: -0.2 }, ARRIVE, 'push', at);
  move(shoe, { lift: 0 }, { lift: jump * 1.3 }, ARRIVE * 0.6, 'power2.out', at);
  move(shoe, { lift: jump * 1.3 }, { lift: 0 }, ARRIVE * 0.4, 'power2.in', at + ARRIVE * 0.6);
  move(stage.camera, CAMERA, CLOSE, ARRIVE, 'push', at);
  // The main light follows the pointer here, so the sides of the letters light up in turn.
  move(stage.light, { seek: 0 }, { seek: 1 }, ARRIVE, 'none', at);
  move(stage.light, { fill: MORNING.fill }, { fill: 0.5 }, ARRIVE, 'none', at);

  // A letter gives way under the shoe and springs back. The shoe goes down and up with it.
  const land = (i, when) => {
    move(letters.press, { [i]: 0 }, { [i]: PRESS }, 0.05, 'power2.out', when);
    move(letters.press, { [i]: PRESS }, { [i]: 0 }, 0.09, 'sine.inOut', when + 0.05);
    move(shoe, { lift: 0 }, { lift: -PRESS * size }, 0.05, 'power2.out', when);
    move(shoe, { lift: -PRESS * size }, { lift: 0 }, 0.09, 'sine.inOut', when + 0.05);
  };
  land(0, at + ARRIVE);
  for (let i = 0; i < HOPS; i++) {
    const start = at + ARRIVE + 0.15 + i * HOP;
    const air = HOP - 0.15;
    move(letters, { at: i }, { at: i + 1 }, air, 'sine.inOut', start);
    move(shoe, { lift: 0 }, { lift: jump }, air / 2, 'power2.out', start);
    move(shoe, { lift: jump }, { lift: 0 }, air / 2, 'power2.in', start + air / 2);
    move(shoe, { rz: 0 }, { rz: 0.3 }, air * 0.35, 'sine.out', start);
    move(shoe, { rz: 0.3 }, { rz: 0 }, air * 0.65, 'sine.inOut', start + air * 0.35);
    land(i + 1, start + air);
  }

  // Back until the whole word fits, with its middle in the middle of the screen. Functions, because
  // the answer depends on the size of the window.
  const fit = () => {
    const { width, height } = view({ width: window.innerWidth, height: window.innerHeight });
    const letter = size * height;
    const zoom = Math.max(1, (WORD_WIDTH * letter) / (0.72 * width)); // some air: the near end looks larger
    const middleX = x * width + (WORD_WIDTH / 2 - middleAt(HOPS)) * letter * Math.cos(FAR.turn);
    const middleY = (0.5 - ground) * height - (0.5 + (HOPS * STEP) / 2) * letter;
    return { distance: CAMERA.distance * zoom, x: 0.03 - middleX / (width * zoom), y: -0.12 - middleY / (height * zoom) };
  };
  const back = at + ARRIVE + 0.15 + HOPS * HOP;
  move(stage.camera, { ...CLOSE }, { ...FAR, distance: () => fit().distance, x: () => fit().x, y: () => fit().y }, BACK, 'push', back);
  move(shoe, { ry: -0.2 }, { ry: 0.25 }, BACK, 'push', back);
}
