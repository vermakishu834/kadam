import { gsap, useGSAP, FULL_MOTION } from './gsap.js';

const FINE_POINTER = `${FULL_MOTION} and (hover: hover)`;

// Magnetic: the element leans towards the pointer and springs back when it leaves.
export function useMagnetic(ref, strength = 0.3) {
  useGSAP(() => {
    gsap.matchMedia().add(FINE_POINTER, () => {
      const el = ref.current;
      const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
      const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
      const move = (e) => {
        const r = el.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * strength);
        y((e.clientY - r.top - r.height / 2) * strength);
      };
      const leave = () => (x(0), y(0));
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    });
  });
}

// Tilt: the card turns in 3D with the pointer. A child marked data-float moves the other way,
// which makes it look closer than the card.
export function useTilt(ref, degrees = 8) {
  useGSAP(() => {
    gsap.matchMedia().add(FINE_POINTER, () => {
      const el = ref.current;
      const float = el.querySelectorAll('[data-float]');
      const options = { duration: 0.7, ease: 'stride' };
      gsap.set(el, { transformPerspective: 900 });
      const rx = gsap.quickTo(el, 'rotationX', options);
      const ry = gsap.quickTo(el, 'rotationY', options);
      const fx = float.length ? gsap.quickTo(float, 'x', options) : () => {};
      const fy = float.length ? gsap.quickTo(float, 'y', options) : () => {};
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * degrees * 2);
        rx(-py * degrees * 2);
        fx(px * 26);
        fy(py * 26);
      };
      const leave = () => [rx, ry, fx, fy].forEach((to) => to(0));
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    });
  });
}
