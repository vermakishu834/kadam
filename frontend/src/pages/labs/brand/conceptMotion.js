import { gsap } from '../../../motion/gsap.js';

// Each logo enters in a way that acts out its own idea.
// `parts` are the shapes in drawing order. Distances are in logo units (letters are 100 high).
const enter = {
  // Letters walk in from the left, one foot after the other.
  stride: (tl, parts) =>
    tl
      .from(parts, { x: -90, duration: 0.9, stagger: 0.09, ease: 'stride' })
      .from(parts, { autoAlpha: 0, duration: 0.25, stagger: 0.09 }, 0)
      .from(parts, { y: (i) => (i % 2 ? -26 : 0), duration: 0.5, stagger: 0.09, ease: 'bounce.out' }, 0.15),

  // Each letter climbs from further below than the last.
  ascent: (tl, parts) =>
    tl.from(parts, { y: (i) => 50 + i * 22, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'stride' }),

  // The K is uncovered upwards in three stops, one per stair.
  climb: (tl, parts) =>
    [66, 33, -2].reduce(
      (t, top, i) => t.to(parts, { clipPath: `inset(${top}% -2% -2% -2%)`, duration: 0.4, ease: 'push' }, i * 0.38),
      tl.set(parts, { clipPath: 'inset(102% -2% -2% -2%)' }),
    ),

  // Rubber blocks stamp onto the ground.
  tread: (tl, parts) =>
    tl.from(parts, {
      scale: 1.6,
      autoAlpha: 0,
      transformOrigin: '50% 50%',
      duration: 0.5,
      stagger: 0.12,
      ease: 'power4.in',
    }),

  // The wall rises, the figure climbs up to it, then the name follows.
  landing: (tl, parts) =>
    tl
      .from(parts[0], { scaleY: 0, transformOrigin: '50% 100%', duration: 0.5, ease: 'push' })
      .from(parts[1], { x: 60, y: 70, autoAlpha: 0, duration: 0.8, ease: 'stride' }, 0.25)
      .from(parts.slice(2), { x: -40, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: 'stride' }, 0.55),

  // The line draws itself, KADAM stands up on it and कदम drops down from it.
  shirorekha: (tl, parts) =>
    tl
      .from(parts[5], { scaleX: 0, transformOrigin: '0% 50%', duration: 0.7, ease: 'push' })
      .from(parts.slice(0, 5), { y: 60, autoAlpha: 0, duration: 0.8, stagger: 0.06, ease: 'stride' }, 0.4)
      .from(parts.slice(6, 9), { y: -60, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'stride' }, 0.6)
      .from(parts[9], { scaleY: 0, transformOrigin: '50% 0%', duration: 0.5, ease: 'push' }, 1.1),
};

// `logos` are the dark and the light copy of one logo. Both play together.
export function playConcept(id, logos, vars = {}) {
  const master = gsap.timeline(vars);
  logos.forEach((svg) => master.add(enter[id](gsap.timeline(), Array.from(svg.children)), 0));
  return master;
}
