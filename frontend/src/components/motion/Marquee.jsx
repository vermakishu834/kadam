import { useRef } from 'react';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION } from '../../motion/gsap.js';
import { scrollVelocity } from '../../motion/scroll.js';

// An endless row. It leans and speeds up with the scroll, turns around when you scroll up,
// and slows down under the pointer. `copies`: enough to fill a wide screen while one copy wraps
// around. Long rows need fewer, and fewer letters are faster to paint. `paused` holds the row still.
export default function Marquee({ children, speed = 110, copies = 4, paused = false, className = '' }) {
  const root = useRef(null);
  const track = useRef(null);
  const halted = useRef(paused); // read by the ticker, so pausing never restarts the row
  halted.current = paused;

  useGSAP(() => {
    gsap.matchMedia().add(FULL_MOTION, () => {
      const el = root.current;
      const pace = { value: 1 };
      let width = 1;
      let offset = 0;
      let direction = 1;
      let push = 0;

      const tick = (_, ms) => {
        if (halted.current) {
          if (push) gsap.set(track.current, { skewX: (push = 0) });
          return;
        }
        const v = gsap.utils.clamp(-60, 60, scrollVelocity());
        if (Math.abs(v) > 1) direction = Math.sign(v);
        push += (v - push) * (1 - Math.exp(-ms / 120));
        offset = gsap.utils.wrap(0, width, offset + (direction * speed * pace.value + push * 16) * (ms / 1000));
        gsap.set(track.current, { x: -offset, skewX: push * -0.35 });
      };

      const area = ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        onRefresh: () => (width = track.current.firstElementChild.offsetWidth),
        // Only runs while visible.
        onToggle: (self) => (self.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
      });
      const slow = () => gsap.to(pace, { value: 0.25, overwrite: true });
      const fast = () => gsap.to(pace, { value: 1, overwrite: true });
      el.addEventListener('pointerenter', slow);
      el.addEventListener('pointerleave', fast);
      return () => {
        area.kill();
        gsap.ticker.remove(tick);
        el.removeEventListener('pointerenter', slow);
        el.removeEventListener('pointerleave', fast);
      };
    });
  });

  return (
    <div ref={root} className={`overflow-hidden ${className}`}>
      <div ref={track} className="flex w-max will-change-transform">
        {Array.from({ length: copies }, (_, i) => (
          <div key={i} className="flex shrink-0 items-center" aria-hidden={i > 0 || undefined}>
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
