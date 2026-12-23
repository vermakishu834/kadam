import { useRef } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import Logo from '../../components/brand/Logo.jsx';
import RevealText from '../../components/motion/RevealText.jsx';
import logo from '../../data/logo.json';

// The K climbs into view, then the camera flies into its stem until the colour fills the screen
// and becomes the background of the next section.
export default function Opening() {
  const root = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.mark-fill', { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.9, ease: 'steps(5)', delay: enterDelay() });
        gsap.from('.intro', { y: 30, opacity: 0, duration: 0.9, delay: 0.5 + enterDelay() });

        const mark = root.current.querySelector('.mark');
        // The stem is 28 units of 100 wide, so its centre is at 14% of the symbol.
        const zoom = () => 1.2 * Math.max(window.innerWidth / (mark.offsetWidth * 0.28), window.innerHeight / mark.offsetHeight);
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
          })
          // The words leave behind a mask, not with a fade: they stay readable as long as they are seen,
          // and screen readers keep the heading. The link, once gone, leaves the Tab order.
          .fromTo('.words', { clipPath: 'inset(0% 0% 0% 0%)' }, { yPercent: -60, clipPath: 'inset(0% 0% 100% 0%)', duration: 0.45 }, 0)
          .set('.words > a', { visibility: 'hidden' }, 0.45)
          .to(
            mark,
            {
              x: () => window.innerWidth / 2 - (mark.offsetLeft + mark.offsetWidth * 0.14),
              y: () => window.innerHeight / 2 - (mark.offsetTop + mark.offsetHeight / 2),
              duration: 0.75,
              ease: 'push',
            },
            0,
          )
          .to(mark, { scale: zoom, duration: 1, ease: 'power3.in' }, 0);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-saffron relative h-[230svh] bg-surface motion-reduce:h-auto">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="mark absolute right-gutter bottom-[10svh] size-[min(62svh,72vw)] origin-[14%_50%] md:bottom-[14svh]">
          <Logo drawing={logo.symbol} className="mark-fill size-full text-midnight" />
        </div>
        <div className="words relative px-gutter pt-8 md:pt-10">
          <Link to="/" aria-label="KADAM, home" className="inline-block">
            <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
          </Link>
          <RevealText as="h1" by="chars" className="mt-12 max-w-[6ch] font-display text-display font-extrabold text-indigo">
            The brand
          </RevealText>
          <p className="intro mt-5 max-w-[21rem] text-lead font-medium">
            Kadam means “step” in Hindi. Everything here comes from that one word.
          </p>
        </div>
      </div>
    </section>
  );
}
