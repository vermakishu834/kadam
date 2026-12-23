import { useRef, useState } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import RevealText from '../../components/motion/RevealText.jsx';

export default function Type() {
  const root = useRef(null);
  const [text, setText] = useState('Take the step');

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const scrollTrigger = { trigger: '.rows', start: 'top bottom', end: 'bottom top', scrub: 0.5 };
        gsap.fromTo('.row-left', { xPercent: 4 }, { xPercent: -26, ease: 'none', scrollTrigger });
        gsap.fromTo('.row-right', { xPercent: -34 }, { xPercent: -4, ease: 'none', scrollTrigger });
        // No fade: half-faded words could not be read while they were on screen.
        gsap.from('.fonts > div', { y: (i) => 70 + i * 60, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.fonts', start: 'top 92%', end: 'top 50%', scrub: 0.5 } });
        gsap.from('.baseline', { scaleX: 0, duration: 1, ease: 'push', scrollTrigger: { trigger: '.tester', start: 'top 80%', once: true } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-saffron overflow-hidden bg-surface py-section">
      <RevealText className="max-w-[12ch] px-gutter font-display text-headline font-extrabold">One typeface, two scripts</RevealText>
      <div className="rows mt-10 font-display text-[clamp(6rem,21vw,24rem)] leading-[1.15] font-extrabold whitespace-nowrap text-indigo" aria-hidden="true">
        <p lang="hi" className="row-left w-max">कदम कदम कदम कदम</p>
        <p className="row-right w-max">Kadam Kadam Kadam</p>
      </div>
      <div className="fonts mt-14 grid gap-10 px-gutter md:grid-cols-2 md:gap-16">
        <div>
          <h3 className="font-display text-headline font-extrabold">Anek</h3>
          <p className="mt-2 max-w-md text-lead">Headlines, names and prices. Hindi and English share one voice because they come from one family.</p>
        </div>
        <div>
          <h3 className="text-headline font-bold">Figtree</h3>
          <p className="mt-2 max-w-md text-lead">Everything you read closely: sizes, details, forms and receipts. ₹6,299 stays clear even when it is small.</p>
        </div>
      </div>
      <label className="tester mt-20 block px-gutter">
        <span className="font-semibold">Type your own words</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={22}
          spellCheck="false"
          autoComplete="off"
          className="mt-2 block w-full bg-transparent pb-2 font-display text-[clamp(2.5rem,9vw,10rem)] leading-[1.2] font-extrabold text-indigo outline-none"
        />
        <span className="baseline block h-1 origin-left bg-indigo" />
      </label>
    </section>
  );
}
