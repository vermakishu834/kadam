import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import Logo from '../../components/brand/Logo.jsx';
import RevealText from '../../components/motion/RevealText.jsx';
import logo from '../../data/logo.json';

// Each mistake is an animation from right to wrong. It plays when the tile comes into view and
// runs backwards while you point at it, which repairs the logo.
const DRIFT = [0, 16, -12, 10, -14, 12];
const MIXED = ['#f9a11b', '#b8452a', '#1c6b45', '#23256b', '#a8123a', '#5a5680'];
const MISTAKES = [
  ['Do not stretch it', (tl) => tl.to('svg', { scaleX: 1.2, scaleY: 0.5 })],
  ['Do not tilt it', (tl) => tl.to('svg', { rotation: -14 })],
  ['Do not move its parts', (tl) => tl.to('path', { x: (i) => i * 7, y: (i) => DRIFT[i] })],
  ['Do not mix colours', (tl) => tl.to('path', { fill: (i) => MIXED[i] })],
];

function Mistake({ rule, build }) {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        const el = root.current;
        const tl = gsap.timeline({
          defaults: { duration: 0.7, ease: 'spring', transformOrigin: '50% 50%' },
          // No `once` on a timeline: a trigger that kills itself while the next one is being made
          // breaks ScrollTrigger. The default actions already play it only one time.
          scrollTrigger: { trigger: el, start: 'top 60%' },
        });
        build(tl);
        const repair = () => tl.reverse();
        const spoil = () => tl.play();
        el.addEventListener('pointerenter', repair);
        el.addEventListener('pointerleave', spoil);
        return () => {
          el.removeEventListener('pointerenter', repair);
          el.removeEventListener('pointerleave', spoil);
        };
      });
      mm.add(REDUCED, () => {
        build(gsap.timeline({ paused: true, defaults: { transformOrigin: '50% 50%' } })).progress(1);
      });
    },
    { scope: root },
  );

  return (
    <li ref={root}>
      <div className="grid aspect-4/3 place-items-center overflow-hidden bg-midnight/6 p-[13%]">
        <Logo drawing={logo.horizontal} className="w-full" />
      </div>
      <p className="mt-4 font-display text-title font-bold">{rule}</p>
    </li>
  );
}

export default function Rules() {
  const root = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.mistakes > li', { y: (i) => 60 + (i % 2) * 90, ease: 'none', scrollTrigger: { trigger: '.mistakes', start: 'top bottom', end: 'top 30%', scrub: 0.5 } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-rice overflow-hidden bg-surface px-gutter pb-section">
      <RevealText className="font-display text-headline font-extrabold">Keep it whole</RevealText>
      <p className="mt-4 max-w-md text-lead text-soft">Leave one step of empty space around it, and never go below 16 pixels.</p>
      <ul className="mistakes mt-12 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {MISTAKES.map(([rule, build]) => (
          <Mistake key={rule} rule={rule} build={build} />
        ))}
      </ul>
    </section>
  );
}
