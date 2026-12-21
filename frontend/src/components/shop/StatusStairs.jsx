// Where an order is on its way, drawn as four stairs (placed, packed, shipped, delivered): each a
// little higher, filled clay up to where the order stands, outlined after. A clay step mark (the
// logo's) stands on the current stair and hops to a stair you point at, then back.
// `small`: the row version on the orders list (no words, no mark).
// Layers of a stair, one motion each: li > .stair-rise (entrance clip) > .stair-fill (fill wipe).
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';

export const STEPS = [
  ['placed', 'Placed'],
  ['packed', 'Packed'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
];
export const statusWord = (status) => STEPS.find(([id]) => id === status)?.[1] ?? 'Cancelled';
export const placedDay = (at) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const MARK = 'M0 18V12H8V6H16V0H24V18Z'; // the logo's step, 24 x 18
const day = (at) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function StatusStairs({ status, history = [], small = false }) {
  const root = useRef(null);
  const cancelled = status === 'cancelled';
  const reached = cancelled ? -1 : STEPS.findIndex(([id]) => id === status);
  const when = Object.fromEntries(history.map(({ status: s, at }) => [s, at]));

  const { contextSafe } = useGSAP(
    () => {
      if (small) return;
      const delay = enterDelay();
      const mark = root.current.querySelector('.stair-mark');
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.fromTo('.stair-rise', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        // The stairs are built from the ground up, then the clay climbs them, then the mark lands.
        gsap.fromTo('.stair-rise', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'stride', stagger: 0.1, delay: delay + 0.2, clearProps: 'clipPath' });
        gsap.fromTo('.stair-fill', { scaleY: 0 }, { scaleY: 1, transformOrigin: 'bottom', duration: 0.5, ease: 'push', stagger: 0.18, delay: delay + 0.6 });
        if (mark) gsap.fromTo(mark, { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'spring', delay: delay + 0.9 + reached * 0.18 });
        // Scroll: the stairs lean back a little as the page moves on.
        gsap.to('.stair-row', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 60%', end: 'bottom top', scrub: 0.5 } });
      });
    },
    { scope: root, dependencies: [status, small], revertOnUpdate: true },
  );

  // The mark hops to the stair under the pointer, and home again when it leaves.
  const hop = contextSafe((index) => {
    const mark = root.current?.querySelector('.stair-mark');
    if (!mark || window.matchMedia(REDUCED).matches) return;
    const stairs = root.current.querySelectorAll('.stair-rise');
    const from = stairs[reached].getBoundingClientRect();
    const to = stairs[index].getBoundingClientRect();
    gsap.to(mark, { x: to.left - from.left, duration: 0.45, ease: 'push', overwrite: 'auto' });
    gsap.to(mark, { keyframes: { y: [0, -18, to.top - from.top] }, duration: 0.45, ease: 'none', overwrite: false });
  });

  if (small) {
    return (
      <span aria-hidden="true" className="inline-flex h-5 items-end gap-0.5">
        {STEPS.map(([id], i) => (
          <span key={id} className={`w-2 ${i <= reached ? 'bg-mark' : 'border border-fg/30'}`} style={{ height: `${(i + 1) * 25}%` }} />
        ))}
      </span>
    );
  }

  return (
    <div ref={root}>
      {cancelled && <p className="mb-4 font-bold text-alert">This order was cancelled{when.cancelled ? ` on ${day(when.cancelled)}` : ''}.</p>}
      <ol aria-label="Where your order is" className="stair-row grid max-w-xl grid-cols-4 items-end gap-1.5 sm:gap-2" onPointerLeave={() => reached >= 0 && hop(reached)}>
        {STEPS.map(([id, label], i) => {
          const done = i <= reached;
          return (
            <li key={id} aria-current={i === reached ? 'step' : undefined} onPointerEnter={() => reached >= 0 && hop(i)} className="relative">
              <div className="stair-rise relative border-2 border-fg/25" style={{ height: `${2.5 + i * 1.5}rem` }}>
                {done && <div className="stair-fill absolute -inset-0.5 bg-mark" />}
                {i === reached && (
                  <svg viewBox="0 0 24 18" aria-hidden="true" className="stair-mark absolute bottom-full left-1 mb-1 w-6 fill-mark">
                    <path d={MARK} />
                  </svg>
                )}
              </div>
              <p className={`mt-2 text-caption ${done ? 'font-bold' : 'text-soft'}`}>
                {label}
                <span className="block font-normal text-soft">{when[id] ? day(when[id]) : done ? '' : 'Not yet'}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
