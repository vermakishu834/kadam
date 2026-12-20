// A small square that follows the mouse, stretches with speed and takes the colour of the surface
// below it. Put data-cursor="View" on an element and it opens into a label there.
// The normal arrow stays visible except over labels, so nothing gets harder to use.
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';

const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"]';
const clamp = gsap.utils.clamp;

export default function Cursor() {
  const root = useRef(null);
  const dot = useRef(null);
  const tag = useRef(null);
  const text = useRef(null);

  useGSAP(() => {
    gsap.matchMedia().add(`${FULL_MOTION} and (hover: hover) and (pointer: fine)`, () => {
      const target = { x: 0, y: 0 };
      const at = { x: 0, y: 0, angle: 0 };
      const size = { value: 0 };
      let seen = false;
      let under = null;

      gsap.set(tag.current, { xPercent: -50, yPercent: -50, scale: 0 });

      const tick = (_, ms) => {
        if (!seen) return;
        // The same feel at 60 and 144 frames a second.
        const k = 1 - Math.exp(-ms / 65);
        const dx = (target.x - at.x) * k;
        const dy = (target.y - at.y) * k;
        at.x += dx;
        at.y += dy;
        const speed = Math.hypot(dx, dy);
        // Point along the movement; at rest, settle on the nearest straight angle.
        const goal = speed > 0.6 ? (Math.atan2(dy, dx) * 180) / Math.PI : Math.round(at.angle / 90) * 90;
        const turn = ((((goal - at.angle) % 180) + 270) % 180) - 90;
        at.angle += turn * Math.min(1, k * 1.6);
        const stretch = clamp(0, 1.4, speed / 22);
        gsap.set(root.current, { x: at.x, y: at.y });
        gsap.set(dot.current, { rotation: at.angle, scaleX: size.value * (1 + stretch), scaleY: size.value * (1 - stretch * 0.3) });
      };

      const show = (scale, opacity, label) => {
        gsap.to(size, { value: scale, duration: 0.3, ease: 'spring', overwrite: true });
        gsap.to(dot.current, { opacity, duration: 0.3, overwrite: 'auto' });
        if (label) text.current.textContent = label;
        gsap.to(tag.current, { scale: label ? 1 : 0, duration: label ? 0.45 : 0.2, ease: label ? 'spring' : 'exit', overwrite: true });
      };

      const look = (el) => {
        under = el;
        const label = el.closest('[data-cursor]')?.dataset.cursor;
        const style = getComputedStyle(el);
        for (const name of ['--mark', '--accent', '--on-accent']) root.current.style.setProperty(name, style.getPropertyValue(name));
        if (label) show(0, 0, label);
        else if (el.closest(INTERACTIVE)) show(4, 0.22);
        else show(1, 1);
      };

      const move = (e) => {
        if (e.pointerType === 'touch') return;
        target.x = e.clientX;
        target.y = e.clientY;
        if (!seen) {
          Object.assign(at, target);
          seen = true;
        }
      };
      const over = (e) => e.target !== under && e.target instanceof Element && look(e.target);
      const leave = () => {
        under = null;
        show(0, 0);
      };
      const down = () => gsap.fromTo(size, { value: size.value * 0.6 }, { value: size.value || 0, duration: 0.45, ease: 'spring', overwrite: true });

      gsap.ticker.add(tick);
      window.addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerover', over, { passive: true });
      document.addEventListener('pointerdown', down, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      return () => {
        gsap.ticker.remove(tick);
        window.removeEventListener('pointermove', move);
        document.removeEventListener('pointerover', over);
        document.removeEventListener('pointerdown', down);
        document.documentElement.removeEventListener('pointerleave', leave);
      };
    });
  });

  return (
    <div ref={root} className="pointer-events-none fixed top-0 left-0 z-60" aria-hidden="true">
      <div ref={dot} className="absolute -top-1.5 -left-1.5 size-3 bg-mark opacity-0" />
      <div ref={tag} className="stepped absolute bg-accent px-6 pt-4 pb-3 opacity-100 [--notch:11px]" style={{ transform: 'scale(0)' }}>
        <span ref={text} className="block font-display text-title leading-none font-bold whitespace-nowrap text-on-accent" />
      </div>
    </div>
  );
}
