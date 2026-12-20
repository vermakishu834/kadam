// Development page: every shared motion part in one place (step 0.7).
import { useRef } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { DURATION, EASE } from '../../motion/tokens.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { useTilt } from '../../motion/usePointerMotion.js';
import Button from '../../components/ui/Button.jsx';
import Logo from '../../components/brand/Logo.jsx';
import Marquee from '../../components/motion/Marquee.jsx';
import RevealText from '../../components/motion/RevealText.jsx';
import CountUp from '../../components/motion/CountUp.jsx';
import logo from '../../data/logo.json';

const USES = {
  stride: 'Arrives fast, lands softly. Entrances.',
  push: 'Slow, fast, slow. Page wipes and camera moves.',
  spring: 'Goes a little too far, then returns. Hover and taps.',
  exit: 'Starts slowly, leaves fast. Things going away.',
};

// One curve, drawn as a graph, with a block that moves by it.
function Ease({ name }) {
  const root = useRef(null);
  const [x1, y1, x2, y2] = EASE[name].map((n) => n * 100);
  const { contextSafe } = useGSAP({ scope: root });

  const play = contextSafe(() => {
    gsap
      .timeline({ defaults: { duration: DURATION.slow, overwrite: true } })
      .fromTo('.curve', { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none' }, 0)
      .fromTo('.runner', { left: 0, x: 0 }, { x: () => root.current.querySelector('.lane').clientWidth - 48, ease: name }, 0);
  });

  return (
    <button ref={root} type="button" onClick={play} onPointerEnter={play} className="ease grid w-full cursor-pointer grid-cols-[5rem_1fr] items-center gap-x-6 gap-y-3 text-left md:grid-cols-[6rem_18rem_1fr] md:gap-x-10">
      <svg viewBox="-4 -24 108 132" className="h-24 overflow-visible" aria-hidden="true">
        <path d="M0 0V100H100" fill="none" className="stroke-soft" strokeWidth="1.5" opacity="0.5" />
        <path className="curve stroke-mark" d={`M0 100C${x1} ${100 - y1} ${x2} ${100 - y2} 100 0`} fill="none" strokeWidth="5" />
      </svg>
      <span>
        <span className="block font-display text-title font-bold">{name}</span>
        <span className="block text-soft">{USES[name]}</span>
      </span>
      <span className="lane relative col-span-2 block h-12 border-b-2 border-soft/40 md:col-span-1">
        <span className="runner absolute bottom-0 left-0 block size-12 stepped bg-accent [--notch:9px]" />
      </span>
    </button>
  );
}

export default function MotionLab() {
  const root = useRef(null);
  const card = useRef(null);
  useTilt(card, 6);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.stair', { yPercent: 100, duration: 1, stagger: 0.09, delay: enterDelay() });
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.opening', start: 'top top', end: 'bottom top', scrub: 0.4 } })
          .to('.opening-text', { yPercent: -35 }, 0)
          .to('.stairs', { yPercent: 25 }, 0);
        gsap.from('.ease', { x: (i) => 120 + i * 70, autoAlpha: 0, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: '.eases', start: 'top 85%', end: 'top 25%', scrub: 0.5 } });
        gsap.fromTo('.stats li', { y: (i) => 60 + i * 50 }, { y: (i) => -i * 24, ease: 'none', scrollTrigger: { trigger: '.stats', start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
        gsap.from('.picture', { clipPath: 'inset(0% 0% 100% 0%)', ease: 'none', scrollTrigger: { trigger: '.picture', start: 'top 90%', end: 'top 35%', scrub: 0.5 } });
      });
    },
    { scope: root },
  );

  return (
    <main ref={root}>
      <title>Motion system, KADAM</title>
      <section className="opening on-saffron relative h-svh overflow-hidden bg-surface">
        <div className="stairs absolute inset-x-0 bottom-0 flex h-[46%] items-end" aria-hidden="true">
          {['h-[25%] bg-rice', 'h-[50%] bg-clay', 'h-[75%] bg-indigo', 'h-full bg-midnight'].map((c) => (
            <div key={c} className={`stair w-1/4 ${c}`} />
          ))}
        </div>
        <div className="opening-text relative px-gutter pt-8 md:pt-10">
          <Logo drawing={logo.horizontal} label="KADAM" className="w-36 md:w-44" />
          <RevealText as="h1" by="chars" className="mt-12 font-display text-display font-extrabold text-indigo">
            Built to move
          </RevealText>
          <div className="mt-6 flex items-center gap-7">
            <Button to="/design-lab/system">Change page</Button>
            <Button to="/lab/motion#eases" quiet>See the curves</Button>
          </div>
        </div>
      </section>

      <Marquee className="on-clay bg-surface py-2">
        {['कदम बढ़ाओ', 'Take the step', 'एक और कदम', 'Keep the rhythm'].map((t) => (
          <span key={t} lang={/[a-z]/.test(t) ? undefined : 'hi'} className="flex items-center font-display text-headline leading-[1.4] font-extrabold whitespace-nowrap">
            {t}
            <Logo drawing={logo.symbol} className="mx-[0.5em] size-[0.6em]" />
          </span>
        ))}
      </Marquee>

      <section className="on-rice bg-surface px-gutter py-section">
        <RevealText as="p" scrub className="max-w-[24ch] font-display text-headline font-bold">
          Every part of this site moves for a reason. It shows you where to look, what changed and what to do next.
        </RevealText>
      </section>

      <section id="eases" className="eases on-night overflow-hidden bg-surface px-gutter py-section">
        <RevealText className="font-display text-headline font-extrabold">Four ways to take a step</RevealText>
        <div className="mt-14 grid gap-12 md:gap-8">
          {Object.keys(EASE).map((name) => (
            <Ease key={name} name={name} />
          ))}
        </div>
      </section>

      <section className="on-rice grid items-center gap-16 bg-surface px-gutter py-section lg:grid-cols-2">
        <Link ref={card} to="/design-lab/system" data-cursor="View" className="block">
          <span className="picture on-clay stepped block bg-surface px-8 py-14 [--notch:28px]">
            <img data-float src="/products/kesar.webp" width="900" height="518" alt="Kadam Kesar, indigo with saffron panels" className="w-full" />
          </span>
        </Link>
        <ul className="stats grid gap-8">
          {[
            [22700, 'triangles in the shoe model'],
            [41, 'kilobytes for every font on the site'],
            [60, 'frames a second, our target'],
          ].map(([n, label]) => (
            <li key={label}>
              <CountUp to={n} className="block font-display text-display leading-none font-extrabold text-indigo" />
              <span className="text-lead text-soft">{label}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
