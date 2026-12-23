// Two moving bands of words (with a button that stops them), then four true numbers about this project, set out like stairs.
import { useRef, useState } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import Logo from '../../components/brand/Logo.jsx';
import Marquee from '../../components/motion/Marquee.jsx';
import RevealText from '../../components/motion/RevealText.jsx';
import RollingNumber from '../../components/motion/RollingNumber.jsx';
import logo from '../../data/logo.json';

const NUMBERS = [
  { value: 9, label: 'parts of the shoe, each with its own colour' },
  { value: 22700, label: 'triangles in the 3D model' },
  { value: 1570, after: 'KB', label: 'for the whole shoe. Phones get a lighter one.' },
  { before: '₹', value: 0, label: 'spent. Every tool behind this site is free.' },
];

const Band = ({ words }) =>
  words.map((word) => (
    <span key={word} className="flex items-center font-display text-headline font-extrabold whitespace-nowrap" lang={/[\u0900-\u097f]/.test(word) ? 'hi' : undefined}>
      <span className="px-6 py-3 md:px-10">{word}</span>
      <Logo drawing={logo.symbol} className="h-[0.6em] text-mark" />
    </span>
  ));

export default function Numbers() {
  const root = useRef(null);
  const [paused, setPaused] = useState(false);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        // The bands slide in from both sides, then the marquee inside them takes over.
        gsap.utils.toArray('.band').forEach((band, i) => {
          gsap.from(band, { xPercent: i ? -60 : 60, ease: 'none', scrollTrigger: { trigger: '.bands', start: 'top bottom', end: 'top 45%', scrub: 0.5 } });
        });
        // The numbers drift in at different speeds, the lower ones from further away.
        gsap.utils.toArray('.number-row').forEach((row, i) => {
          gsap.fromTo(row, { x: `${6 + i * 5}vw` }, { x: '0vw', ease: 'none', scrollTrigger: { trigger: row, start: 'top bottom', end: 'top 35%', scrub: 0.6 } });
        });
        gsap.utils.toArray('.number-line').forEach((line) => {
          gsap.from(line, { scaleX: 0, ease: 'none', scrollTrigger: { trigger: line, start: 'top 95%', end: 'top 55%', scrub: 0.5 } });
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-rice relative overflow-clip bg-surface" aria-labelledby="numbers-title">
      <div className="bands">
        <div className="band on-saffron w-full bg-surface">
          <Marquee copies={3} paused={paused}>
            <Band words={['Step lighter', 'कदम बढ़ाओ', 'Step higher', 'One step becomes momentum']} />
          </Marquee>
        </div>
        <div className="band on-clay w-full bg-surface" aria-hidden="true">
          <Marquee speed={-80} copies={3} paused={paused}>
            <Band words={['हवा', 'Breathe', 'पकड़', 'Grip', 'आराम', 'Ease']} />
          </Marquee>
        </div>
      </div>

      {/* The bands move for as long as they are on screen, so they can be stopped (WCAG 2.2.2).
          With reduced motion they never move, and the button is not there. */}
      <div className="relative z-10 h-0 motion-reduce:hidden">
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className="absolute top-3 right-gutter inline-flex min-h-8 cursor-pointer items-center gap-2 text-caption font-semibold underline-offset-4 transition-transform duration-150 ease-stride hover:underline active:scale-[0.97]"
        >
          <svg viewBox="0 0 12 12" className="size-3 fill-current" aria-hidden="true">
            <path d={paused ? 'M2 1L11 6L2 11Z' : 'M2 1H5V11H2ZM7 1H10V11H7Z'} />
          </svg>
          {paused ? 'Play motion' : 'Pause motion'}
        </button>
      </div>

      <div className="px-gutter py-section">
        <RevealText id="numbers-title" className="max-w-[12ch] font-display text-headline font-extrabold">
          Small steps, counted
        </RevealText>
        <ul className="mt-12 md:mt-20">
          {NUMBERS.map(({ before, value, after, label }, i) => (
            <li key={label} className="relative py-6 md:py-8 md:pl-[calc(var(--i)*7vw)]" style={{ '--i': i }}>
              <span className="number-line absolute top-0 right-0 left-0 h-0.5 origin-left bg-fg md:left-[calc(var(--i)*7vw)]" aria-hidden="true" />
              <div className="number-row flex flex-col gap-x-8 gap-y-1 md:flex-row md:items-end">
                <p className="font-display text-display leading-none font-extrabold text-mark">
                  {before}
                  <RollingNumber value={value} />
                  {after && <span className="ml-[0.15em] text-[0.45em]">{after}</span>}
                </p>
                <p className="max-w-[16rem] text-lead font-medium md:pb-[1.1vw]">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
