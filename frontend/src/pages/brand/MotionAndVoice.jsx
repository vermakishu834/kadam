import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { EASE } from '../../motion/tokens.js';
import EaseRow from '../../components/motion/EaseRow.jsx';
import RevealText from '../../components/motion/RevealText.jsx';

export function Motion() {
  const root = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        // No fade: half-faded words could not be read while they were on screen.
        gsap.from('.ease', { x: (i) => 120 + i * 70, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: '.eases', start: 'top 95%', end: 'top 35%', scrub: 0.5 } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night overflow-hidden bg-surface px-gutter py-section">
      <RevealText className="max-w-[13ch] font-display text-headline font-extrabold">We move the way feet do</RevealText>
      <p className="mt-4 max-w-md text-lead text-soft">Push off quickly, land softly. Point at a row to see it move.</p>
      <div className="eases mt-14 grid gap-12 md:gap-8">
        {Object.keys(EASE).map((name) => (
          <EaseRow key={name} name={name} />
        ))}
      </div>
    </section>
  );
}

const LINES = [
  ['Hurry!!! Selling out FAST!!!', 'Six pairs left in size 9.'],
  ['Oops! Something went wrong :(', 'Your order did not go through. Try again.'],
  ['Experience premium comfort.', 'Take the step.'],
];

export function Voice() {
  const root = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.utils.toArray('.line').forEach((line) => {
          gsap
            .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: line, start: 'top 80%', end: 'top 40%', scrub: 0.5 } })
            .from(line.querySelector('.strike'), { scaleX: 0 }, 0)
            .from(line.querySelector('.right'), { yPercent: 115 }, 0.25);
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-rice overflow-hidden bg-surface px-gutter py-section">
      <RevealText className="font-display text-headline font-extrabold">Say less, mean it</RevealText>
      <ul className="mt-14 grid gap-12">
        {LINES.map(([wrong, right]) => (
          <li key={right} className="line group border-t-2 border-midnight pt-6">
            <p className="relative inline-block text-lead text-soft">
              <span className="sr-only">Not this: </span>
              {wrong}
              <span className="strike absolute inset-x-0 top-1/2 h-0.5 origin-left bg-mark" aria-hidden="true" />
            </p>
            <div className="overflow-hidden pt-2">
              <p className="right pb-2 text-balance font-display text-headline font-extrabold">
                <span className="sr-only">This: </span>
                <span className="block transition-transform duration-300 ease-spring group-hover:translate-x-4 motion-reduce:transition-none">{right}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
