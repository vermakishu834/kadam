// A number whose changed digits slide: up when it grows, down when it shrinks. Only the digits that
// change move, so ₹10,998 to ₹16,497 rolls three places and leaves the rest still. Screen readers get
// the whole number once, from the sr-only copy.
import { useEffect, useRef } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { EASE } from '../../motion/tokens.js';

const slide = {
  enter: (up) => ({ y: up ? '100%' : '-100%' }),
  still: { y: 0 },
  leave: (up) => ({ y: up ? '-100%' : '100%' }),
};

export default function Amount({ value, format = (n) => n.toLocaleString('en-IN'), className = '' }) {
  // The value of the last render, kept after it is drawn (React may render twice before drawing).
  const last = useRef(value);
  const up = value >= last.current;
  useEffect(() => {
    last.current = value;
  }, [value]);
  const text = format(value);
  // Digits are counted from the right, so ₹9,999 to ₹10,000 keeps the places lined up.
  const chars = [...text].reverse();

  return (
    <span className={`relative inline-flex tabular-nums ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex flex-row-reverse">
        {chars.map((char, i) => (
          <span key={i} className="relative inline-block overflow-hidden [clip-path:inset(0_-0.1em)]">
            <AnimatePresence mode="popLayout" initial={false} custom={up}>
              <m.span key={char} className="inline-block" custom={up} variants={slide} initial="enter" animate="still" exit="leave" transition={{ duration: 0.35, ease: EASE.stride }}>
                {char}
              </m.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </span>
  );
}
