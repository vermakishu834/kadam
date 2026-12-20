import { useRef } from 'react';
import { gsap, useGSAP } from '../../motion/gsap.js';
import { DURATION, EASE } from '../../motion/tokens.js';

const USES = {
  stride: 'Arrives fast, lands softly. Entrances.',
  push: 'Slow, fast, slow. Page wipes and camera moves.',
  spring: 'Goes a little too far, then returns. Hover and taps.',
  exit: 'Starts slowly, leaves fast. Things going away.',
};

// One curve, drawn as a graph, with a block that moves by it. Plays on hover, focus and tap.
export default function EaseRow({ name }) {
  const root = useRef(null);
  const [x1, y1, x2, y2] = EASE[name].map((n) => n * 100);
  const { contextSafe } = useGSAP({ scope: root });

  const play = contextSafe(() => {
    gsap
      .timeline({ defaults: { duration: DURATION.slow, overwrite: true } })
      .fromTo('.curve', { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none' }, 0)
      .fromTo('.runner', { left: 0, x: 0 }, { x: () => root.current.querySelector('.lane').clientWidth - 48, ease: name }, 0);
  });

  return (
    <button ref={root} type="button" onClick={play} onPointerEnter={play} onFocus={play} className="ease grid w-full cursor-pointer grid-cols-[5rem_1fr] items-center gap-x-6 gap-y-3 text-left md:grid-cols-[6rem_18rem_1fr] md:gap-x-10">
      <svg viewBox="-4 -24 108 132" className="h-24 overflow-visible" aria-hidden="true">
        <path d="M0 0V100H100" fill="none" className="stroke-soft" strokeWidth="1.5" opacity="0.5" />
        <path className="curve stroke-mark" d={`M0 100C${x1} ${100 - y1} ${x2} ${100 - y2} 100 0`} fill="none" strokeWidth="5" />
      </svg>
      <span>
        <span className="block font-display text-title font-bold">{name}</span>
        <span className="block text-soft">{USES[name]}</span>
      </span>
      <span className="lane relative col-span-2 block h-12 border-b-2 border-soft/40 md:col-span-1">
        <span className="runner absolute bottom-0 left-0 block size-12 stepped bg-accent [--notch:9px]" />
      </span>
    </button>
  );
}
