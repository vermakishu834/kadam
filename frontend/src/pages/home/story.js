// The second part of the scroll timeline: night falls and the camera flies around the shoe.
import { gsap } from '../../motion/gsap.js';
import { CAMERA, centred, stage } from '../../three/canvas/stage.js';
import { EVENING, START, TURNS } from './climb.js';
import { callouts } from './Callouts.jsx';
import { MORPHS } from './shapes.js';
import { OPENING, SHOTS, framing } from './shots.js';

export const NIGHTLIGHT = { env: 0.24, key: 1, rim: 11, fill: 6 };
const FLY = 0.8; // how long the camera travels between two shots
const STAY = 0.95; // how long it stays with one, so there is time to read
const FIRST = 1.75; // when the first flight starts: before it, night falls and the title shows

export const STORY = FIRST + SHOTS.length * (FLY + STAY); // length of the story, in timeline units
// The moment a shot can be read, counted from the start of the story.
export const readingTime = (index) => FIRST + index * (FLY + STAY) + FLY + 0.35;

export function addStory(timeline, root, at, { layout, sky }) {
  const move = (target, from, to, duration, ease, when) => timeline.fromTo(target, from, { ...to, duration, ease, immediateRender: false }, when);

  // Night climbs up in three columns, like stairs, while the light on the shoe changes.
  // Hidden first with `set`: a staggered fromTo() shows everything after its first element too early.
  const columns = gsap.utils.toArray('.night-column', root);
  gsap.set(columns, { yPercent: 101 });
  timeline.to(columns, { yPercent: 0, duration: 0.7, stagger: 0.16, ease: 'push' }, at);
  move(stage.light, EVENING, NIGHTLIGHT, 0.9, 'push', at + 0.15);
  // Fully covered: stop drawing the day.
  // Opacity keeps the headline for screen readers; visibility takes its links out of the Tab order.
  timeline
    .set(sky, { hidden: true }, at + 1.03)
    .set(root.querySelector('.hero'), { opacity: 0 }, at + 1.03)
    .set(root.querySelectorAll('.hero a'), { visibility: 'hidden' }, at + 1.03);

  // The shoe floats to the middle of the 3D world. From here on only the camera moves.
  const start = START[layout];
  const opening = framing(OPENING, layout);
  move(stage.shoe, { x: start.x, ground: start.ground, scale: start.scale }, { x: 0, ground: centred(1), scale: 1 }, 1.1, 'push', at);
  move(stage.shoe, { ry: TURNS.at(-1), rx: 0.05 }, { ry: 0, rx: 0 }, 1.1, 'push', at);
  move(stage.camera, CAMERA, opening, 1.1, 'push', at);
  move(stage, { follow: 1 }, { follow: 0.6 }, 1.1, 'none', at);

  const title = gsap.utils.toArray('.night-title > *', root);
  gsap.set(title, { y: 90, opacity: 0 }); // opacity only, so screen readers can always read it
  timeline
    .to(title, { y: 0, opacity: 1, duration: 0.4, stagger: 0.1, ease: 'stride' }, at + 0.85)
    .to(title, { y: -70, opacity: 0, duration: 0.3, stagger: 0.06, ease: 'exit' }, at + 1.7);

  // The shape behind the shoe starts as a moon. It follows the shoe, because it moves by the same
  // part of the screen with the same ease as the camera.
  const shape = root.querySelector('.backdrop polygon');
  const backdrop = root.querySelector('.backdrop');
  const place = ({ x, y }) => ({ xPercent: x * 100, yPercent: -y * 100 });
  gsap.set(shape, { attr: { points: MORPHS.moon }, scale: 0, transformOrigin: '50% 50%' });
  gsap.set(backdrop, place(opening));
  timeline.to(shape, { scale: 1, duration: 0.6, ease: 'stride' }, at + 0.8);
  callouts.forEach((callout) => (callout.shown = 0));

  let time = at + FIRST;
  let from = opening;
  let shapeBefore = 'moon';
  SHOTS.forEach((shot, i) => {
    const to = framing(shot, layout);
    move(stage.camera, from, to, FLY, 'push', time);
    // Never quite still: keep drifting in the same direction while the visitor reads.
    const drift = { turn: to.turn + (to.turn > from.turn ? 0.14 : -0.14), distance: to.distance * 0.965 };
    move(stage.camera, { turn: to.turn, distance: to.distance }, drift, STAY, 'sine.out', time + FLY);
    addWords(timeline, root, i, time);
    move(backdrop, place(from), place(to), FLY, 'push', time);
    move(shape, { attr: { points: MORPHS[shapeBefore] } }, { attr: { points: MORPHS[shot.id] } }, FLY, 'push', time);
    shapeBefore = shot.id;
    callouts
      .filter((callout) => callout.shot === shot)
      .forEach((callout, n) => {
        move(callout, { shown: 0 }, { shown: 1 }, 0.32, 'none', time + FLY - 0.08 + n * 0.1);
        move(callout, { shown: 1 }, { shown: 0 }, 0.2, 'none', time + FLY + STAY - 0.12);
      });
    from = { ...to, ...drift };
    time += FLY + STAY;
  });
  addSteps(timeline, root, at + FIRST);
  move(stage, { travel: 2 }, { travel: 6 }, time - at, 'none', at);
  return from; // where the camera is now, for the next part
}

// The words of one shot. They come in with the movement of the picture, and leave with the next one.
function addWords(timeline, root, index, time) {
  const shot = root.querySelectorAll('.shot')[index];
  const words = shot.querySelectorAll('.word');
  const text = shot.querySelector('.shot-text');
  const giant = shot.querySelector('.giant');
  const { enter } = SHOTS[index];
  const next = SHOTS[index + 1]?.enter;

  const percent = ({ x, y }, amount) => ({ xPercent: x * amount, yPercent: y * amount });
  const offset = ({ x, y }, amount) => ({ x: x * amount, y: y * amount });
  const back = ({ x, y }) => ({ x: -x, y: -y });
  const rest = { xPercent: 0, yPercent: 0 };
  // A giant word is slow and far away: it moves a third of its size, the title its full size.
  const near = { ...percent(enter, 34), opacity: 0 };
  const drifted = { xPercent: enter.x ? 5 : -5, yPercent: 0, opacity: 1 };

  gsap.set(words, percent(enter, 125));
  gsap.set(text, { ...offset(enter, 40), opacity: 0 });
  gsap.set(giant, near);
  const move = (target, start, to, at) => timeline.fromTo(target, start, { ...to, immediateRender: false }, at);

  const arrive = time + FLY;
  move(giant, near, { ...rest, opacity: 1, duration: FLY, ease: 'stride' }, time + 0.1);
  move(giant, { ...rest, opacity: 1 }, { ...drifted, duration: STAY - 0.1 }, arrive + 0.1);
  move(words, percent(enter, 125), { ...rest, duration: 0.42, stagger: 0.06, ease: 'stride' }, arrive - 0.3);
  move(text, { ...offset(enter, 40), opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.35, ease: 'stride' }, arrive - 0.05);
  if (!next) return; // the last words are covered by the next scene

  const leave = arrive + STAY;
  move(words, rest, { ...percent(back(next), 125), duration: 0.26, stagger: 0.03, ease: 'exit' }, leave - 0.08);
  move(text, { x: 0, y: 0, opacity: 1 }, { ...offset(back(next), 40), opacity: 0, duration: 0.2, ease: 'exit' }, leave - 0.08);
  move(giant, drifted, { xPercent: drifted.xPercent - next.x * 34, yPercent: -next.y * 34, opacity: 0, duration: 0.4, ease: 'exit' }, leave);
}

// The small staircase: it builds up once, then every shot fills its own step.
function addSteps(timeline, root, time) {
  const steps = root.querySelectorAll('.step');
  gsap.set('.story-steps', { autoAlpha: 0 });
  gsap.set(steps, { scaleY: 0 });
  timeline.set('.story-steps', { autoAlpha: 1 }, time).to(steps, { scaleY: 1, duration: 0.3, stagger: 0.08, ease: 'spring' }, time);
  root.querySelectorAll('.step-fill').forEach((fill, i) => {
    timeline.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: FLY + STAY }, time + i * (FLY + STAY));
  });
}
