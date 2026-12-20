import { useImperativeHandle, useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import logo from '../../data/logo.json';

const [SYMBOL, ...LETTERS] = logo.horizontal.paths;
// The steps of the K, as the distance from the top in percent.
const STEPS = [52, 36, 18, -2];

// The intro animation, 1.8 seconds long:
//   0.0  the outline of the K draws itself
//   0.5  the K fills from the ground up, stopping at each step
//   0.8  the letters walk in: each one lifts, moves forward and lands
export function buildLogoTimeline(svg, vars) {
  const outline = svg.querySelector('[data-outline]');
  const symbol = svg.querySelector('[data-symbol]');
  const letters = svg.querySelectorAll('[data-letter]');
  const tl = gsap.timeline(vars);

  tl.fromTo(outline, { drawSVG: '0%', autoAlpha: 1 }, { drawSVG: '100%', duration: 0.75, ease: 'push' }, 0)
    .set(symbol, { clipPath: 'inset(102% -2% -2% -2%)' }, 0);
  STEPS.forEach((top, i) => {
    tl.to(symbol, { clipPath: `inset(${top}% -2% -2% -2%)`, duration: 0.18, ease: 'push' }, 0.5 + i * 0.15);
  });
  tl.to(outline, { autoAlpha: 0, duration: 0.2 }, 1.1);

  letters.forEach((letter, i) => {
    const at = 0.8 + i * 0.12;
    tl.fromTo(letter, { x: -34 }, { x: 0, duration: 0.52, ease: 'stride' }, at)
      .fromTo(letter, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, ease: 'none' }, at)
      .fromTo(letter, { y: 0 }, { y: -15, duration: 0.18, ease: 'power2.out' }, at)
      .to(letter, { y: 0, duration: 0.2, ease: 'power2.in' }, at + 0.18);
  });
  return tl;
}

// ref.current.play() starts it again. `onComplete` lets the intro loader hand over to the hero.
export default function AnimatedLogo({ ref, onComplete, className = '' }) {
  const svg = useRef(null);
  const timeline = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(FULL_MOTION, () => {
      timeline.current = buildLogoTimeline(svg.current, { onComplete });
    });
    mm.add(REDUCED, () => {
      gsap.set('[data-outline]', { autoAlpha: 0 });
      timeline.current = gsap.timeline({ onComplete }).from(svg.current, { autoAlpha: 0, duration: 0.6 });
    });
  }, { scope: svg });

  useImperativeHandle(ref, () => ({ play: () => timeline.current?.restart() }), []);

  return (
    <svg
      ref={svg}
      viewBox={logo.horizontal.viewBox}
      className={`overflow-visible ${className}`}
      fill="currentColor"
      fillRule="evenodd"
      role="img"
      aria-label="KADAM"
    >
      <path data-outline d={SYMBOL} fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="miter" />
      <path data-symbol d={SYMBOL} />
      {LETTERS.map((d) => (
        <path key={d} data-letter d={d} />
      ))}
    </svg>
  );
}
