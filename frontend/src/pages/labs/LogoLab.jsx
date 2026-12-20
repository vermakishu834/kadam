// Development page: the chosen logo, how it is constructed, and its versions (step 0.4).
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import logo from '../../data/logo.json';
import Logo from './brand/Logo.jsx';

const WIDTH = Number(logo.horizontal.viewBox.split(' ')[2]);

// Construction lines, in logo units. Horizontal lines mark the steps, upright lines the treads.
const GUIDES = [
  ...[0, 18, 36, 100].map((y) => [-14, y, WIDTH + 14, y]),
  ...[28, 52, 76, 100, 124].map((x) => [x, -14, x, 114]),
  [112, 18, 34, 76.5], // stair pitch, 3 in 4
  [56, 38.4, 110, 114], // push-off, 7 in 5
];

const NOTES = [
  ['Three equal steps', 'The arm of the K climbs 18 up and 24 across, three times.'],
  ['The name starts on the first step', 'The top of the letters lines up with the lowest tread, one step away from the symbol.'],
  ['Steps inside the A', 'The opening of each A is a small staircase, so the name carries the idea without the symbol.'],
];

function Stage({ light }) {
  return (
    <div
      aria-hidden={light || undefined}
      className={`absolute inset-0 flex flex-col justify-center gap-[7svh] px-8 md:px-24 ${
        light ? 'stage-light bg-paper text-ink' : 'bg-ink text-paper'
      }`}
    >
      <div className="relative mx-auto w-full max-w-6xl">
        <Logo drawing={logo.horizontal} label="KADAM logo" className="logo block w-full" />
        <svg viewBox={logo.horizontal.viewBox} className="guides absolute inset-0 w-full overflow-visible" aria-hidden="true">
          {GUIDES.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={light ? '#c2410c' : '#ff8a4c'} strokeWidth="0.4" />
          ))}
        </svg>
      </div>
      <ul className="mx-auto grid w-full max-w-6xl gap-5 md:grid-cols-3 md:gap-10">
        {NOTES.map(([title, text]) => (
          <li key={title} className="note">
            <h2 className="font-bold md:text-lg">{title}</h2>
            <p className="mt-1 text-sm opacity-75 md:text-base">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Goes on an inner element: a CSS transition on an element GSAP also moves would fight with it.
const lift =
  'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 motion-reduce:transition-none';

export default function LogoLab() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        gsap.utils.toArray('.logo').forEach((svg) => {
          const [symbol, ...letters] = svg.children;
          const tl = gsap.timeline({ delay: 0.2 });
          tl.set(symbol, { clipPath: 'inset(102% -2% -2% -2%)' });
          [64, 36, 18, -2].forEach((top, i) =>
            tl.to(symbol, { clipPath: `inset(${top}% -2% -2% -2%)`, duration: 0.28, ease: 'push' }, i * 0.26),
          );
          tl.from(letters, { x: -36, duration: 0.8, stagger: 0.07, ease: 'stride' }, 0.75).from(
            letters,
            { autoAlpha: 0, duration: 0.25, stagger: 0.07 },
            0.75,
          );
        });

        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: '.build', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
          })
          .from('.stage-dark line', { drawSVG: '0%', duration: 1, stagger: 0.08 }, 0)
          .from('.stage-light line', { drawSVG: '0%', duration: 1, stagger: 0.08 }, 0)
          .from('.stage-dark .note', { y: 40, autoAlpha: 0, duration: 0.7, stagger: 0.35 }, 0.2)
          .from('.stage-light .note', { y: 40, autoAlpha: 0, duration: 0.7, stagger: 0.35 }, 0.2)
          .fromTo('.stage-light', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4 }, 2);

        gsap.from('.tile', {
          y: (i) => 60 + i * 40,
          autoAlpha: 0,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: '.versions', start: 'top 90%', end: 'top 25%', scrub: 0.6 },
        });
      });
      mm.add(REDUCED, () => gsap.set('.stage-light', { display: 'none' }));
    },
    { scope: root },
  );

  return (
    <main ref={root}>
      <h1 className="sr-only">The KADAM logo</h1>
      <section className="build relative h-[320svh] motion-reduce:h-svh">
        <div className="sticky top-0 h-svh overflow-hidden">
          <div className="stage-dark">
            <Stage />
          </div>
          <Stage light />
        </div>
      </section>

      <section className="versions grid min-h-svh content-center gap-4 p-4 md:p-8 lg:grid-cols-3" aria-label="Logo versions">
        <div className="tile min-w-0">
          <div className={`grid min-h-72 place-items-center rounded-lg bg-paper p-10 text-ink ${lift}`}>
            <Logo drawing={logo.stacked} label="Stacked logo" className="h-44" />
          </div>
        </div>
        <div className="tile min-w-0">
          <div className={`grid min-h-72 place-items-center rounded-lg bg-[#1e1e21] p-10 ${lift}`}>
            <Logo drawing={logo.wordmark} label="Wordmark" className="w-full max-w-xs" />
          </div>
        </div>
        <div className="tile min-w-0">
          <div className={`flex min-h-72 items-end justify-center gap-5 rounded-lg bg-paper px-4 pt-10 pb-24 text-ink md:gap-6 lg:gap-8 ${lift}`}>
            {[96, 48, 32, 16].map((s) => (
              <Logo key={s} drawing={logo.symbol} label={`Symbol at ${s} pixels`} width={s} height={s} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
