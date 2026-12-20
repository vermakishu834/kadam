// Development page: the chosen design system (step 0.6b). Kesar by day, the same brand by night.
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { STAGGER } from '../../motion/tokens.js';
import { enterDelay } from '../../motion/pageTransition.js';
import Button from '../../components/ui/Button.jsx';
import Logo from '../../components/brand/Logo.jsx';
import logo from '../../data/logo.json';
import DayNightShoe from './system/DayNightShoe.jsx';

// How far down the screen the top of the clay step is. Matches the h-[..] classes below.
const stand = (phone) => (phone ? 0.58 : 0.64);

// The night rises in these three columns. They overlap by 1px so no seam shows.
const COLUMNS = ['left-[66%] w-[34%]', 'left-[33%] w-[calc(33%+1px)]', 'left-0 w-[calc(33%+1px)]'];

const SURFACES = [
  ['on-saffron', 'Saffron', 'Openings and big moments'],
  ['on-rice', 'Rice', 'Shopping, reading, forms'],
  ['on-clay', 'Clay', 'Product cards and highlights'],
  ['on-indigo', 'Indigo', 'Footer and quiet panels'],
  ['on-night', 'Night', 'The scroll story and 3D scenes'],
];

const TYPE = [
  ['font-display text-headline font-extrabold', 'Headline', 'Made to move'],
  ['font-display text-title font-bold', 'Title', 'Kadam Kesar, ₹6,299'],
  ['text-lead font-medium', 'Lead', 'Indigo mesh with a saffron stride.'],
  ['text-body', 'Body', 'Light on the foot and steady on the road. Sizes 6 to 11.'],
  ['text-caption', 'Caption', 'Order KDM-10482, placed 14 March'],
];

export default function SystemLab() {
  const root = useRef(null);
  const night = useRef(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        gsap.from('.day > *', { y: 60, autoAlpha: 0, duration: 1, stagger: STAGGER.blocks, delay: enterDelay() });

        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: '.shift', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
          })
          .to('.day', { yPercent: -30, duration: 1 }, 0)
          .fromTo('.column', { yPercent: 101 }, { yPercent: 0, duration: 0.8, stagger: 0.25, ease: 'push' }, 0.1)
          .to(night, { current: 1, duration: 1, ease: 'push' }, 0.35)
          .from('.dark > *', { y: 80, autoAlpha: 0, duration: 0.5, stagger: 0.12, ease: 'stride' }, 1.3)
          .to({}, { duration: 0.3 });

        gsap.from('.surface', {
          y: (i) => 80 + i * 60,
          stagger: 0.05,
          ease: 'none',
          scrollTrigger: { trigger: '.surfaces', start: 'top bottom', end: 'top 20%', scrub: 0.6 },
        });
        gsap.utils.toArray('.type-row').forEach((row) =>
          gsap.from(row.children, {
            x: (i) => (i ? 120 : -40),
            autoAlpha: 0,
            ease: 'none',
            scrollTrigger: { trigger: row, start: 'clamp(top 95%)', end: 'clamp(top 60%)', scrub: 0.6 },
          }),
        );
      });
      mm.add(REDUCED, () => {
        gsap.from('.day, .surface, .type-row', { autoAlpha: 0 });
      });
    },
    { scope: root },
  );

  return (
    <main ref={root}>
      <title>Design system, KADAM</title>
      <section className="shift on-saffron relative h-[300svh] bg-surface motion-reduce:h-svh">
        <div className="sticky top-0 h-svh overflow-hidden">
          <div className="absolute inset-0" aria-hidden="true">
            <div className="absolute right-0 bottom-0 h-[42%] w-[74%] bg-clay md:h-[36%] md:w-[52%]" />
            <div className="absolute right-0 bottom-0 h-[53%] w-[7%] bg-indigo md:h-[54%]" />
            <div className="absolute bottom-0 left-0 h-[31%] w-full bg-rice md:h-[18%] md:w-[48%]" />
          </div>
          <div className="day relative px-gutter pt-8 md:pt-10">
            <Logo drawing={logo.horizontal} label="KADAM" className="w-36 text-midnight md:w-44" />
            <h1 className="mt-12 font-display text-display font-extrabold text-indigo">
              <span lang="hi">कदम बढ़ाओ</span>
            </h1>
            <p className="font-display text-headline font-extrabold text-indigo">Step forward</p>
          </div>

          <div className="absolute inset-0 motion-reduce:hidden" aria-hidden="true">
            {COLUMNS.map((c) => (
              <div key={c} className={`column absolute inset-y-0 bg-night ${c}`} />
            ))}
          </div>
          <div className="dark on-night absolute inset-x-0 top-0 px-gutter pt-[14svh] motion-reduce:hidden md:pt-[22svh]">
            <p lang="hi" className="font-display text-title font-bold text-mark">रात</p>
            <h2 className="max-w-[9ch] font-display text-headline font-extrabold md:text-display">After dark</h2>
          </div>

          <div className="absolute inset-0 z-10" aria-hidden="true">
            <DayNightShoe progress={night} stand={stand} />
          </div>
        </div>
      </section>

      <section className="on-rice bg-surface px-gutter py-section">
        <h2 className="max-w-[14ch] font-display text-headline font-extrabold">Five surfaces, one set of parts</h2>
        <ul className="surfaces mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SURFACES.map(([surface, name, use]) => (
            <li key={surface} className="surface">
              {/* A border cannot follow the stepped corner, so the outline is a dark shape behind. */}
              <div className={`stepped h-full ${surface === 'on-rice' ? 'bg-midnight p-0.5' : ''}`}>
                <div className={`${surface} stepped flex h-full min-h-88 flex-col justify-between bg-surface p-6 pt-9`}>
                  <div>
                    <Logo drawing={logo.symbol} className="h-12 text-mark" />
                    <h3 className="mt-6 font-display text-title font-bold">{name}</h3>
                    <p className="text-soft">{use}</p>
                  </div>
                  <div className="flex flex-col items-start">
                    <Button quiet>See all</Button>
                    <Button>Add to cart</Button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="on-rice overflow-hidden bg-surface px-gutter pb-section">
        <h2 className="sr-only">Type sizes</h2>
        {TYPE.map(([style, name, text]) => (
          <div key={name} className="type-row grid gap-2 border-t-2 border-midnight py-7 md:grid-cols-[10rem_1fr] md:items-baseline">
            <p className="text-caption font-semibold text-soft">{name}</p>
            <p className={style}>{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
