// Where an order is on its way, drawn as four stairs (placed, packed, shipped, delivered): each a
// little higher, filled clay up to where the order stands, outlined after. A clay step mark (the
// logo's) stands on the current stair and hops to a stair you point at, then back.
// `small`: the row version on the orders list (no words, no mark).
// `onMove` (back office): the next stair is a button that asks to move the order up to it;
// `busy` while that is saved. When the status changes the mark hops to its new stair.
// A cancelled order keeps its stairs, dashed and empty.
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
export const placedDay = (at) => new Date(at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });
const MARK = 'M0 18V12H8V6H16V0H24V18Z'; // the logo's step, 24 x 18
const day = (at) => new Date(at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

export default function StatusStairs({ status, history = [], small = false, onMove, busy = false, label: name = 'Where your order is' }) {
  const root = useRef(null);
  const hovered = useRef(null); // the stair under the pointer: the mark may already be standing on it
  const cancelled = status === 'cancelled';
  const reached = cancelled ? -1 : STEPS.findIndex(([id]) => id === status);
  const when = Object.fromEntries(history.map(({ status: s, at }) => [s, at]));

  const { contextSafe } = useGSAP(
    () => {
      if (small) return;
      const delay = enterDelay();
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.fromTo('.stair-rise', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        const mark = root.current.querySelector('.stair-mark');
        // The stairs are built from the ground up, then the clay climbs them, then the mark lands.
        gsap.fromTo('.stair-rise', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'stride', stagger: 0.1, delay: delay + 0.2, clearProps: 'clipPath' });
        if (reached >= 0) gsap.fromTo('.stair-fill', { scaleY: 0 }, { scaleY: 1, transformOrigin: 'bottom', duration: 0.5, ease: 'push', stagger: 0.18, delay: delay + 0.6 });
        if (mark) gsap.fromTo(mark, { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'spring', delay: delay + 0.9 + reached * 0.18 });
        // Scroll: the stairs lean back a little as the page moves on.
        gsap.to('.stair-row', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 60%', end: 'bottom top', scrub: 0.5 } });
      });
    },
    { scope: root, dependencies: [small] }, // once: a new status must not rebuild the whole staircase
  );

  // The status moved while the page is open: the new stair fills and the mark hops up to it.
  const last = useRef(reached);
  useGSAP(
    () => {
      const from = last.current;
      last.current = reached;
      if (small || from === reached) return;
      const stairs = root.current.querySelectorAll('.stair-rise');
      const reduced = window.matchMedia(REDUCED).matches;
      if (reached < 0) {
        gsap.fromTo(stairs, { opacity: 0.2 }, { opacity: 1, duration: 0.3 });
        return;
      }
      const fill = stairs[reached].querySelector('.stair-fill');
      const mark = stairs[reached].querySelector('.stair-mark');
      if (reduced) {
        gsap.fromTo([fill, mark], { opacity: 0 }, { opacity: 1, duration: 0.3 });
        return;
      }
      gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, transformOrigin: 'bottom', duration: 0.4, ease: 'push' });
      // Already hovering there: the mark was waiting on that stair, so it only lands again.
      const start = hovered.current === reached || from < 0 ? { x: 0, y: -18 } : null;
      const here = stairs[reached].getBoundingClientRect();
      const there = stairs[from]?.getBoundingClientRect();
      gsap.fromTo(mark, start ?? { x: there.left - here.left, y: there.top - here.top }, { x: 0, y: 0, duration: 0.5, ease: 'spring' });
    },
    { scope: root, dependencies: [reached, small] },
  );

  // The mark hops to the stair under the pointer, and home again when it leaves.
  const hop = contextSafe((index) => {
    hovered.current = index;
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
          <span key={id} className={`w-2 ${i <= reached ? 'bg-mark' : 'border border-fg/30'} ${cancelled ? 'border-dashed' : ''}`} style={{ height: `${(i + 1) * 25}%` }} />
        ))}
      </span>
    );
  }

  return (
    <div ref={root}>
      {cancelled && <p className="mb-4 font-bold text-alert">This order was cancelled{when.cancelled ? ` on ${day(when.cancelled)}` : ''}.</p>}
      <ol aria-label={name} className="stair-row grid max-w-xl grid-cols-4 items-end gap-1.5 sm:gap-2" onPointerLeave={() => reached >= 0 && hop(reached)}>
        {STEPS.map(([id, label], i) => {
          const done = i <= reached;
          const next = Boolean(onMove) && !cancelled && i === reached + 1;
          return (
            <li key={id} aria-current={i === reached ? 'step' : undefined} onPointerEnter={() => reached >= 0 && hop(i)} className="relative">
              <div className={`stair-rise relative border-2 ${next ? 'border-fg' : 'border-fg/25'} ${cancelled ? 'border-dashed' : ''}`} style={{ height: `${2.5 + i * 1.5}rem` }}>
                {done && <div className="stair-fill absolute -inset-0.5 bg-mark" />}
                {next && (
                  <button
                    type="button"
                    onClick={() => !busy && onMove(id)}
                    aria-label={`Move here: mark the order as ${label.toLowerCase()}`}
                    aria-busy={busy || undefined}
                    aria-disabled={busy || undefined}
                    className="group/move absolute -inset-0.5 grid cursor-pointer place-items-center text-center text-caption leading-tight font-bold"
                  >
                    <span aria-hidden="true" className="absolute inset-0 bg-mark/15 opacity-0 transition-opacity duration-150 group-hover/move:opacity-100 group-focus-visible/move:opacity-100" />
                    {busy ? (
                      <span aria-hidden="true" className="steps-wait relative flex h-3 items-end gap-px">
                        {[4, 8, 12].map((h) => (
                          <span key={h} className="block w-1 bg-current" style={{ height: h }} />
                        ))}
                      </span>
                    ) : (
                      <span className="relative px-1 transition-transform duration-150 ease-stride group-active/move:scale-95">Move here</span>
                    )}
                  </button>
                )}
                {i === reached && (
                  <svg viewBox="0 0 24 18" aria-hidden="true" className="stair-mark absolute bottom-full left-1 mb-1 w-6 fill-mark">
                    <path d={MARK} />
                  </svg>
                )}
              </div>
              <p className={`mt-2 text-caption ${done ? 'font-bold' : 'text-soft'}`}>
                {label}
                <span className="block font-normal text-soft">{when[id] ? day(when[id]) : done || cancelled ? '' : 'Not yet'}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
