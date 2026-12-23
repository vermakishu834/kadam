// The first part of the scroll timeline: the shoe climbs two stairs.
import { gsap, measureFirst } from '../../motion/gsap.js';
import { stage } from '../../three/canvas/stage.js';
import { addJump, addWordChange, hideNextEndings } from './titleMotion.js';

// The direction the shoe faces on each stair, and how high it hops (in screen heights).
export const TURNS = [-0.42, -0.12, 0.38];
const HOP = { wide: 0.2, phone: 0.13 };

// Where the shoe stands at the start. `ground` is the top of the clay stair: --top in Hero.jsx.
export const START = { wide: { x: 0.205, ground: 0.64, scale: 1.12 }, phone: { x: 0.08, ground: 0.56, scale: 0.54 } };

// The sun stands behind the shoe. It sinks behind the stairs while the shoe climbs.
export const SUN = { wide: { sunX: 0.7, sunY: 0.4, sunSize: 0.27 }, phone: { sunX: 0.6, sunY: 0.43, sunSize: 0.17 } };
const SUNSET = 0.36; // how far it sinks, in screen heights

export const DAYLIGHT = { env: 0.8, key: 2.6, rim: 0, fill: 0.6 };
export const EVENING = { env: 0.55, key: 1.9, rim: 5, fill: 0.6 };

export const CLIMB = 2.4; // length of the climb, in timeline units

// Adds the climb at the start of the timeline.
export function addClimb(timeline, root, { layout, sky }) {
  const hop = HOP[layout];
  const sun = SUN[layout];
  const [first, second] = gsap.utils.toArray('.stair', root);
  const stairs = root.querySelector('.stairs');
  const foot = root.querySelector('.hero-foot');
  const run = () => second.offsetLeft - first.offsetLeft;
  const rise = () => first.offsetTop - second.offsetTop;
  measureFirst('.beat, .roll', root);
  hideNextEndings(root);

  // fromTo everywhere: the start of each move is fixed, whatever the shoe was doing before.
  const move = (from, to, duration, ease, at) => timeline.fromTo(stage.shoe, from, { ...to, duration, ease, immediateRender: false }, at);

  timeline.to(foot, layout === 'phone' ? { yPercent: 100, duration: 0.3 } : { opacity: 0, y: -30, duration: 0.2 }, 0);
  // Faded text stays readable for screen readers; the buttons must also leave the keyboard's path.
  if (layout !== 'phone') timeline.set(foot.querySelectorAll('a'), { visibility: 'hidden' }, 0.2);
  TURNS.slice(1).forEach((turn, i) => {
    const at = 0.12 + i * 1.1;
    // The staircase slides past while the shoe hops, so it looks like the shoe travels.
    timeline.to(stairs, { x: () => -run() * (i + 1), y: () => rise() * (i + 1), duration: 0.8, ease: 'push' }, at);
    move({ lift: 0 }, { lift: hop }, 0.4, 'power2.out', at);
    move({ lift: hop }, { lift: 0 }, 0.4, 'power2.in', at + 0.4);
    // Toe up while rising, toe down just before landing, flat on the ground.
    move({ rz: 0 }, { rz: 0.34 }, 0.28, 'sine.out', at);
    move({ rz: 0.34 }, { rz: -0.12 }, 0.36, 'sine.inOut', at + 0.28);
    move({ rz: -0.12 }, { rz: 0 }, 0.16, 'sine.out', at + 0.64);
    move({ ry: TURNS[i] }, { ry: turn }, 0.8, 'push', at);
    addJump(timeline, root, at, 0.8);
    addWordChange(timeline, root, i, at + 0.1, 0.7);
  });
  // Evening: the sky deepens and the light on the shoe turns low and warm.
  const evening = { duration: 2.1, immediateRender: false };
  timeline
    .fromTo(sky, { evening: 0, sunY: sun.sunY }, { evening: 1, sunY: sun.sunY + SUNSET, ...evening }, 0)
    .fromTo(stage.light, DAYLIGHT, { ...EVENING, ...evening }, 0)
    .fromTo(stage, { travel: 0, glow: 0.35 }, { travel: 2, glow: 0.9, ...evening }, 0);
}
