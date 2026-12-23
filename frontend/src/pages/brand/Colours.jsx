import { useRef, useState } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import RevealText from '../../components/motion/RevealText.jsx';

// Wider on phones, taller on larger screens: together the colours form a staircase.
const COLOURS = [
  ['rice', 'Rice', 'Shopping, reading', 'on-rice bg-rice', 'w-[58%] md:h-[50%]'],
  ['saffron', 'Saffron', 'Openings', 'on-saffron bg-saffron', 'w-[66%] md:h-[60%]'],
  ['clay', 'Clay', 'Highlights', 'on-clay bg-clay', 'w-[74%] md:h-[70%]'],
  ['indigo', 'Indigo', 'Buttons, footer', 'on-indigo bg-indigo', 'w-[82%] md:h-[80%]'],
  ['midnight', 'Midnight', 'Text', 'on-night bg-midnight', 'w-[91%] md:h-[90%]'],
  ['night', 'Night', 'The scroll story', 'on-night bg-night', 'w-full md:h-full'],
];

// Read from the stylesheet, so this page can never show an old value.
const hex = (id) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${id}`).trim();

export default function Colours() {
  const root = useRef(null);
  const timer = useRef(null);
  const [copied, setCopied] = useState(null);

  const copy = async (id) => {
    try {
      await navigator.clipboard.writeText(hex(id));
    } catch {
      return; // The browser refused. The code is still on screen to copy by hand.
    }
    setCopied(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1600);
  };

  useGSAP(
    () => {
      const climb = (from) =>
        gsap.from('.colour', { ...from, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: '.colours', start: 'top 90%', end: 'top 20%', scrub: 0.5 } });
      const mm = gsap.matchMedia();
      mm.add(`${FULL_MOTION} and (min-width: 48rem)`, () => {
        climb({ yPercent: 101 });
      });
      mm.add(`${FULL_MOTION} and (max-width: 47.99rem)`, () => {
        climb({ xPercent: -101 });
      });
      return () => clearTimeout(timer.current);
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-rice relative overflow-hidden bg-surface">
      {/* The colour cards need to stand out from rice, so this section is a little darker. */}
      <div className="absolute inset-0 bg-midnight/8" />
      <div className="relative px-gutter pt-section">
        <RevealText className="max-w-[12ch] font-display text-headline font-extrabold">Six colours, light to dark</RevealText>
        <p className="mt-4 text-lead text-soft">Choose one to copy its code.</p>
      </div>
      <ul className="colours relative mt-10 flex flex-col overflow-hidden md:-mt-24 md:h-[80svh] md:flex-row md:items-end">
        {COLOURS.map(([id, name, use, surface, size]) => (
          <li key={id} className={`colour ${size} md:w-1/6`}>
            <button
              type="button"
              onClick={() => copy(id)}
              className={`${surface} group flex size-full cursor-pointer items-start px-gutter py-5 text-left focus-visible:-outline-offset-8 md:px-5 md:pt-6`}
            >
              <span className="block transition-transform duration-300 ease-spring group-hover:translate-x-2 motion-reduce:transition-none md:group-hover:translate-x-0 md:group-hover:translate-y-2">
                <span className="sr-only">Copy </span>
                <span className="block font-display text-title font-bold">{name}</span>
                <span className="relative block overflow-hidden tabular-nums">
                  <span className={`block transition-transform duration-300 ease-stride ${copied === id ? '-translate-y-full' : ''}`}>{hex(id)}</span>
                  <span aria-hidden="true" className={`absolute inset-0 font-bold transition-transform duration-300 ease-stride ${copied === id ? '' : 'translate-y-full'}`}>
                    Copied
                  </span>
                </span>
                <span className="block text-soft">{use}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sr-only" role="status">
        {copied && `${copied} copied`}
      </p>
    </section>
  );
}
