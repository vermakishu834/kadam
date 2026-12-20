// The page part of the night story. How it moves with the scroll is in story.js.
import { Fragment, useRef } from 'react';
import { gsap, useGSAP } from '../../motion/gsap.js';
import { MORPHS } from './shapes.js';
import { OPENING, SHOTS } from './shots.js';

// The night rises in these three columns, the right one first. They overlap by 1px so no seam shows.
const COLUMNS = ['left-[66%] w-[34%]', 'left-[33%] w-[calc(33%+1px)]', 'left-0 w-[calc(33%+1px)]'];

// Each word gets its own window to slide into. The extra space below keeps letters like g whole.
const Words = ({ children }) =>
  children.split(' ').map((word, i) => (
    <Fragment key={i}>
      <span className="-mb-[0.2em] inline-block overflow-hidden pb-[0.2em] align-top">
        <span className="word inline-block">{word}</span>
      </span>{' '}
    </Fragment>
  ));

function Shot({ shot }) {
  const shoeOnRight = shot.x > 0; // then the words go left. On phones they always go below.
  return (
    <div className="shot absolute inset-0">
      <div className={`float-far absolute inset-x-0 top-[4svh] flex h-[42svh] items-center justify-center landscape:inset-y-0 landscape:h-auto landscape:pb-[20svh] ${shoeOnRight ? 'landscape:justify-end' : 'landscape:justify-start'}`} aria-hidden="true">
        <span lang="hi" className="giant font-display text-[min(46vw,40svh)] leading-none font-extrabold whitespace-nowrap text-indigo landscape:text-[min(30vw,62svh)]">
          {shot.hindi}
        </span>
      </div>
      <div className={`absolute inset-0 flex items-end px-gutter pb-[9svh] landscape:items-center landscape:pb-[8svh] ${shoeOnRight ? '' : 'landscape:justify-end'}`}>
        <div className="float-near landscape:w-[37vw]">
          <h3 className="font-display text-scene-headline font-extrabold text-balance">
            <Words>{shot.title}</Words>
          </h3>
          <p className="shot-text mt-4 max-w-sm text-lead text-soft short:mt-2 short:text-caption">{shot.text}</p>
        </div>
      </div>
    </div>
  );
}

// `onStep(index)` scrolls to a shot.
export default function Story({ onStep }) {
  const root = useRef(null);

  // The words lean away from the mouse, the giant word behind the shoe follows it: depth.
  useGSAP(
    () => {
      if (!window.matchMedia('(hover: hover)').matches) return;
      const layers = [
        ['.float-near', -14],
        ['.float-far', 34],
      ].map(([target, distance]) => {
        const options = { duration: 0.9, ease: 'power3.out' };
        return { distance, x: gsap.quickTo(target, 'x', options), y: gsap.quickTo(target, 'y', options) };
      });
      const follow = (e) => {
        if (e.pointerType === 'touch') return;
        layers.forEach(({ distance, x, y }) => {
          x((e.clientX / window.innerWidth - 0.5) * 2 * distance);
          y((e.clientY / window.innerHeight - 0.5) * 2 * distance * 0.6);
        });
      };
      window.addEventListener('pointermove', follow, { passive: true });
      return () => window.removeEventListener('pointermove', follow);
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night pointer-events-none absolute inset-0" aria-label="The shoe at night">
      <div className="absolute inset-0" aria-hidden="true">
        {COLUMNS.map((column) => (
          <div key={column} className={`night-column absolute inset-y-0 bg-surface ${column}`} />
        ))}
      </div>
      {/* One shape that becomes another on every flight. Its middle is the middle of the shoe. */}
      <div className="backdrop absolute inset-0 grid place-items-center" aria-hidden="true">
        <svg viewBox="-50 -50 100 100" className="h-svh overflow-visible portrait:h-[58svh]">
          <polygon points={MORPHS.moon} className="fill-midnight" />
        </svg>
      </div>
      <div className="night-title relative px-gutter pt-[14svh] md:pt-[24svh]">
        <p lang="hi" className="font-display text-title font-bold text-mark">
          {OPENING.hindi}
        </p>
        <h2 className="max-w-[9ch] font-display text-scene-display font-extrabold">{OPENING.title}</h2>
      </div>

      {SHOTS.map((shot) => (
        <Shot key={shot.id} shot={shot} />
      ))}

      <nav className="story-steps pointer-events-auto absolute top-6 left-0 flex w-full px-gutter landscape:top-auto landscape:bottom-[3svh] landscape:w-auto" aria-label="Parts of the shoe">
        {SHOTS.map(({ id, step }, i) => (
          <button key={id} type="button" onClick={() => onStep(i)} className="group flex h-17 flex-1 cursor-pointer flex-col justify-end text-left text-caption font-semibold text-soft hover:text-fg landscape:w-20 landscape:flex-none short:h-13 short:w-16">
            {/* Three layers, one movement each: hover lifts, scroll builds, scroll fills. */}
            <span className="block transition-transform duration-300 ease-spring group-hover:-translate-y-1.5 group-active:translate-y-0">
              <span className="step relative block origin-bottom overflow-hidden bg-dusk/30" style={{ height: `${0.5 + i * 0.5}rem` }}>
                <span className="step-fill absolute inset-0 origin-left bg-accent" />
              </span>
            </span>
            <span className="mt-1.5">{step}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}
