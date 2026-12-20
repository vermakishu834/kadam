// The second part of the scroll timeline: night falls and the camera flies around the shoe.
import { gsap } from '../../motion/gsap.js';
import { CAMERA, centred, stage } from '../../three/canvas/stage.js';
import { EVENING, START, TURNS } from './climb.js';
import { OPENING, SHOTS, framing } from './shots.js';

export const NIGHTLIGHT = { env: 0.24, key: 1, rim: 11, fill: 6 };
const FLY = 0.8; // how long the camera travels between two shots
const STAY = 0.55; // how long it stays with one
const FIRST = 1.75; // when the first flight starts: before it, night falls and the title shows

export const STORY = FIRST + SHOTS.length * (FLY + STAY); // length of the story, in timeline units

export function addStory(timeline, root, at, { layout, sky }) {
  const move = (target, from, to, duration, ease, when) => timeline.fromTo(target, from, { ...to, duration, ease, immediateRender: false }, when);

  // Night climbs up in three columns, like stairs, while the light on the shoe changes.
  // Hidden first with `set`: a staggered fromTo() shows everything after its first element too early.
  const columns = gsap.utils.toArray('.night-column', root);
  gsap.set(columns, { yPercent: 101 });
  timeline.to(columns, { yPercent: 0, duration: 0.7, stagger: 0.16, ease: 'push' }, at);
  move(stage.light, EVENING, NIGHTLIGHT, 0.9, 'push', at + 0.15);
  // Fully covered: stop drawing the day.
  timeline.set(sky, { hidden: true }, at + 1.03).set(root.querySelector('.hero'), { autoAlpha: 0 }, at + 1.03);

  // The shoe floats to the middle of the 3D world. From here on only the camera moves.
  const start = START[layout];
  const opening = framing(OPENING, layout);
  move(stage.shoe, { x: start.x, ground: start.ground, scale: start.scale }, { x: 0, ground: centred(1), scale: 1 }, 1.1, 'push', at);
  move(stage.shoe, { ry: TURNS.at(-1), rx: 0.05 }, { ry: 0, rx: 0 }, 1.1, 'push', at);
  move(stage.camera, CAMERA, opening, 1.1, 'push', at);
  move(stage, { follow: 1 }, { follow: 0.6 }, 1.1, 'none', at);

  const title = gsap.utils.toArray('.night-title > *', root);
  gsap.set(title, { y: 90, autoAlpha: 0 });
  timeline
    .to(title, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.1, ease: 'stride' }, at + 0.85)
    .to(title, { y: -70, autoAlpha: 0, duration: 0.3, stagger: 0.06, ease: 'exit' }, at + 1.7);

  let time = at + FIRST;
  let from = opening;
  SHOTS.forEach((shot) => {
    const to = framing(shot, layout);
    move(stage.camera, from, to, FLY, 'push', time);
    // Never quite still: keep drifting in the same direction while the visitor reads.
    const drift = { turn: to.turn + (to.turn > from.turn ? 0.14 : -0.14), distance: to.distance * 0.965 };
    move(stage.camera, { turn: to.turn, distance: to.distance }, drift, STAY, 'sine.out', time + FLY);
    from = { ...to, ...drift };
    time += FLY + STAY;
  });
  move(stage, { travel: 2 }, { travel: 6 }, time - at, 'none', at);
}
