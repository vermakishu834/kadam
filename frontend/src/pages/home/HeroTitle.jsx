// The headline. Each word is a stack of layers, so several motions can run at the same time
// without fighting over one transform:
//   lean   slants with the scroll speed        (here)
//   near   stretches towards the pointer       (here)
//   beat   jumps and lands with the shoe       (titleMotion.js, driven by the hero)
//   rise   comes up from behind a mask         (here, once)
//   roll   swaps the English word per stair    (titleMotion.js)
import { useRef } from 'react';
import { gsap, useGSAP, measureFirst, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { scrollVelocity } from '../../motion/scroll.js';

const HINDI = ['कदम', 'बढ़ाओ']; // whole words: Hindi letters join, so they are never split
const ENDINGS = ['forward', 'lighter', 'higher']; // one for each stair

const Word = ({ children, className = '' }) => (
  <span className={`near inline-block origin-[50%_85%] ${className}`}>
    <span className="beat inline-block origin-[50%_85%]">
      <span className="title-window inline-grid">{children}</span>
    </span>
  </span>
);

const Letters = ({ text, className = '' }) => (
  <span className={`whitespace-nowrap [grid-area:1/1] ${className}`}>
    {[...text].map((letter, i) => (
      <span key={i} className="rise inline-block">
        <span className="roll inline-block">{letter}</span>
      </span>
    ))}
  </span>
);

export default function HeroTitle() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        measureFirst('.rise, .roll, .beat, .near, .lean', root.current);
        gsap.from('.rise', { yPercent: 160, duration: 1, stagger: (i) => (i < 2 ? i * 0.08 : 0.2 + i * 0.02), delay: 0.25 + enterDelay() });

        // Lean back when the page moves fast, like a passenger in a bus.
        const lean = gsap.quickTo('.lean', 'skewX', { duration: 0.5, ease: 'power3.out' });
        const tick = () => lean(gsap.utils.clamp(-9, 9, scrollVelocity() * 0.16));
        gsap.ticker.add(tick);
        return () => gsap.ticker.remove(tick);
      });

      mm.add(`${FULL_MOTION} and (hover: hover)`, () => {
        const words = gsap.utils.toArray('.near').map((el) => ({
          el,
          stretch: gsap.quickTo(el, 'scaleY', { duration: 0.7, ease: 'elastic.out(1, 0.5)' }),
          last: 1,
        }));
        const move = (e) => {
          for (const word of words) {
            const box = word.el.getBoundingClientRect();
            const dx = Math.max(box.left - e.clientX, 0, e.clientX - box.right);
            const dy = Math.max(box.top - e.clientY, 0, e.clientY - box.bottom);
            const near = Math.max(0, 1 - Math.hypot(dx, dy) / 140);
            const to = Math.round((1 + near * 0.16) * 50) / 50; // in steps, so the spring is not restarted all the time
            if (to !== word.last) word.stretch((word.last = to));
          }
        };
        window.addEventListener('pointermove', move, { passive: true });
        return () => window.removeEventListener('pointermove', move);
      });

      mm.add(REDUCED, () => {
        gsap.from(root.current, { opacity: 0 }); // opacity only: the heading stays readable
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="mt-[min(3rem,6svh)] font-display font-extrabold text-indigo">
      <div className="lean origin-bottom-left">
        <h1 lang="hi" aria-label={HINDI.join(' ')} className="text-scene-display">
          {HINDI.map((word, i) => (
            <Word key={word} className={i ? 'ml-[0.22em]' : ''}>
              <span className="rise inline-block" aria-hidden="true">
                {word}
              </span>
            </Word>
          ))}
        </h1>
        <p className="text-scene-headline">
          <span className="sr-only">Step forward</span>
          <span aria-hidden="true">
            <Word>
              <Letters text="Step" />
            </Word>
            <Word className="ml-[0.22em]">
              {ENDINGS.map((ending, i) => (
                <Letters key={ending} text={ending} className={`ending ${i ? 'motion-reduce:hidden' : ''}`} />
              ))}
            </Word>
          </span>
        </p>
      </div>
    </div>
  );
}
