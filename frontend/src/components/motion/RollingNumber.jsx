// A number made of rolling digits, like a counter in an old petrol pump. The digits roll into place
// when the number comes into view, and once more when you point at it.
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';

const TURNS = 2; // every strip holds the digits 0 to 9 this many times
const STRIP = Array.from({ length: TURNS * 10 }, (_, i) => i % 10);
// Moving a strip by one digit is moving it by this part of its own height.
const place = (digit, turn) => ((turn * 10 + digit) / STRIP.length) * -100;

export default function RollingNumber({ value, className = '' }) {
  const root = useRef(null);
  const text = value.toLocaleString('en-IN');

  useGSAP(
    (_, contextSafe) => {
      const strips = gsap.utils.toArray('.strip');
      const end = (i) => place(Number(strips[i].dataset.digit), TURNS - 1);
      // y: 0 everywhere, or GSAP reads the old percentage back as pixels and adds both.
      gsap.set(strips, { yPercent: end, y: 0 });

      gsap.matchMedia().add(FULL_MOTION, () => {
        const roll = (extra) =>
          gsap.fromTo(strips, { yPercent: (i) => place(Number(strips[i].dataset.digit), 0), y: 0 }, { yPercent: end, y: 0, duration: (i) => 1 + i * 0.16, ease: 'push', overwrite: true, ...extra });
        // From 0 the first time, so it counts up. One full turn after that.
        gsap.fromTo(strips, { yPercent: 0, y: 0 }, { yPercent: end, y: 0, duration: (i) => 1.2 + i * 0.22, ease: 'push', scrollTrigger: { trigger: root.current, start: 'top 85%', once: true } });

        let rolling = null;
        const again = contextSafe(() => {
          if (!rolling?.isActive()) rolling = roll();
        });
        const el = root.current;
        el.addEventListener('pointerenter', again);
        return () => el.removeEventListener('pointerenter', again);
      });
    },
    { scope: root, dependencies: [text], revertOnUpdate: true },
  );

  return (
    <span ref={root} className={`inline-flex leading-none tabular-nums ${className}`}>
      <span className="sr-only">{text}</span>
      {[...text].map((letter, i) =>
        /\d/.test(letter) ? (
          // Cut a little above the bottom edge, or a hairline of the next digit can show.
          <span key={i} className="block h-[1em] overflow-hidden [clip-path:inset(0_0_8%_0)]" aria-hidden="true">
            <span className="strip block" data-digit={letter}>
              {STRIP.map((digit, n) => (
                <span key={n} className="block h-[1em]">
                  {digit}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={i} aria-hidden="true">
            {letter}
          </span>
        ),
      )}
    </span>
  );
}
