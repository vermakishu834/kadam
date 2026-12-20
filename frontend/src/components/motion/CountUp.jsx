import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { DURATION } from '../../motion/tokens.js';

const plain = (n) => n.toLocaleString('en-IN');

// Counts from zero when it comes into view. The real number is in the page from the start,
// so search engines, screen readers and reduced motion always get it.
export default function CountUp({ to, format = plain, className = '' }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const count = { value: 0 };
        const write = () => (ref.current.textContent = format(Math.round(count.value)));
        write();
        gsap.to(count, {
          value: to,
          duration: DURATION.scene,
          onUpdate: write,
          scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true },
        });
        return () => ref.current && (ref.current.textContent = format(to));
      });
    },
    { dependencies: [to], revertOnUpdate: true },
  );

  return (
    <span className={`tabular-nums ${className}`}>
      <span className="sr-only">{format(to)}</span>
      <span ref={ref} aria-hidden="true">{format(to)}</span>
    </span>
  );
}
