import { useRef } from 'react';
import { gsap, useGSAP, SplitText, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { STAGGER } from '../../motion/tokens.js';
import { enterDelay } from '../../motion/pageTransition.js';

const HINDI = /[\u0900-\u097f]/;
const RISE = { chars: { yPercent: 130, rotation: 6 }, words: { yPercent: 130 }, lines: { yPercent: 130 } };
const EACH = { chars: STAGGER.chars, words: STAGGER.items, lines: STAGGER.blocks };

// Text that rises from behind a mask when it comes into view.
//   by     chars, words or lines. Hindi never splits into chars: its letters join together.
//   scrub  instead of rising, the words light up one by one as the page scrolls.
export default function RevealText({ as: Tag = 'h2', by = 'words', scrub, delay = 0, children, className = '', ...rest }) {
  const ref = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(FULL_MOTION, () => {
      const el = ref.current;
      const unit = by === 'chars' && HINDI.test(el.textContent) ? 'words' : by;
      SplitText.create(el, {
        type: scrub ? 'words' : unit === 'lines' ? 'lines' : `lines,${unit}`,
        mask: scrub ? undefined : 'lines',
        linesClass: 'title-line',
        autoSplit: !scrub,
        onSplit: (split) =>
          scrub
            ? gsap.from(split.words, {
                opacity: 0.16,
                stagger: 0.5,
                ease: 'none',
                scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: 0.5 },
              })
            : gsap.from(split[unit], {
                ...RISE[unit],
                duration: 1,
                stagger: EACH[unit],
                delay: delay + enterDelay(),
                scrollTrigger: { trigger: el, start: 'top 88%', once: true },
              }),
      });
    });
    mm.add(REDUCED, () => {
      gsap.from(ref.current, { autoAlpha: 0, scrollTrigger: { trigger: ref.current, start: 'top 95%', once: true } });
    });
  });

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
