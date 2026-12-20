// The third part of the scroll timeline: morning comes and the shoe lands on a block, where the
// visitor can change its colour. The page part and the clicks are in Colours.jsx.
import { gsap } from '../../motion/gsap.js';
import { CAMERA, centred, stage } from '../../three/canvas/stage.js';
import { NIGHTLIGHT } from './story.js';

export const COLOURS = 2.7; // length of this part, in timeline units
const ARRIVE = 0.95;

// `ground` is the top of the block: see the classes of `.colour-block` in Colours.jsx.
export const STAND = { wide: { x: 0.17, ground: 0.76, scale: 1.3 }, phone: { x: 0, ground: 0.62, scale: 0.58 } };
// A little light from behind, so the black shoe keeps its outline.
export const MORNING = { env: 0.85, key: 2.6, rim: 2.5, fill: 1.5 };
export const TURNTABLE = [-0.8, 0.3]; // the shoe turns while the visitor scrolls

// `camera` is where the night story left the camera.
export function addColours(timeline, root, at, { layout, camera }) {
  const move = (target, from, to, duration, ease, when) => timeline.fromTo(target, from, { ...to, duration, ease, immediateRender: false }, when);
  const stand = STAND[layout];

  // Morning slides in from the left in three rows, the lowest first. All three scenes move together:
  // only the chosen one is visible. Sliding rows cost nothing; a moving clip-path dropped frames.
  root.querySelectorAll('.colour-scene').forEach((scene) => {
    const rows = [...scene.querySelectorAll('.colour-row')].reverse();
    gsap.set(rows, { xPercent: -101 });
    timeline.to(rows, { xPercent: 0, duration: 0.6, stagger: 0.12, ease: 'push' }, at);
  });
  const blocks = gsap.utils.toArray('.colour-block', root);
  gsap.set(blocks, { yPercent: 101 });
  timeline.to(blocks, { yPercent: 0, duration: 0.4, ease: 'stride' }, at + 0.55);
  timeline.set(root.querySelector('.story-steps'), { autoAlpha: 0 }, at + 0.5);

  move(stage.camera, camera, CAMERA, ARRIVE, 'push', at);
  move(stage.light, NIGHTLIGHT, MORNING, 0.8, 'push', at + 0.1);
  move(stage, { follow: 0.6, glow: 0.9 }, { follow: 1, glow: 0.35 }, ARRIVE, 'none', at);
  move(stage, { travel: 6 }, { travel: 7.5 }, COLOURS, 'none', at);
  move(stage.shoe, { x: 0, ground: centred(1), scale: 1 }, stand, ARRIVE, 'push', at);
  move(stage.shoe, { rx: 0 }, { rx: 0.05 }, ARRIVE, 'push', at);
  move(stage.shoe, { ry: 0 }, { ry: TURNTABLE[0] }, ARRIVE, 'push', at);
  move(stage.shoe, { ry: TURNTABLE[0] }, { ry: TURNTABLE[1] }, COLOURS - ARRIVE, 'sine.inOut', at + ARRIVE);
  // Up with the camera, then down onto the block: that also throws up the landing dust.
  move(stage.shoe, { lift: 0 }, { lift: 0.14 }, 0.6, 'sine.inOut', at + 0.1);
  move(stage.shoe, { lift: 0.14 }, { lift: 0 }, 0.25, 'power2.in', at + 0.7);

  const text = gsap.utils.toArray('.colour-text', root);
  const giants = gsap.utils.toArray('.colour-giant', root);
  gsap.set(text, { y: 70, opacity: 0 });
  gsap.set(giants, { xPercent: 12, opacity: 0 });
  move(text, { y: 70, opacity: 0 }, { y: 0, opacity: 1 }, 0.45, 'stride', at + 0.6);
  move(giants, { xPercent: 12 }, { xPercent: -8 }, COLOURS - 0.2, 'none', at + 0.2);

  move(giants, { opacity: 0 }, { opacity: 1 }, 0.3, 'none', at + 0.7);

  // The colour buttons pop up one after another.
  const bar = root.querySelector('.colour-bar');
  const swatches = gsap.utils.toArray('.colour-swatch', root);
  gsap.set(bar, { autoAlpha: 0, y: 60 });
  gsap.set(swatches, { scale: 0 });
  timeline
    .to(bar, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'stride' }, at + 0.75)
    .to(swatches, { scale: 1, duration: 0.3, stagger: 0.08, ease: 'spring' }, at + 0.85);
}
