import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../../motion/gsap.js';
import Logo from '../../../components/brand/Logo.jsx';
import { COPY } from './copy.js';
import { playConcept } from './conceptMotion.js';

const SIZES = [64, 32, 16];

// The same content is drawn twice, dark and light. Scrolling wipes the light copy over the dark one.
function Stage({ concept, number, light, onReplay }) {
  const { idea, good, watch } = COPY[concept.id];
  return (
    <div
      aria-hidden={light || undefined}
      inert={light || undefined}
      className={`absolute inset-0 flex flex-col gap-6 px-6 pt-16 pb-8 md:px-14 md:pb-12 ${
        light ? 'stage-light pointer-events-none bg-rice text-midnight' : 'bg-night text-rice'
      }`}
    >
      <button
        type="button"
        onClick={onReplay}
        aria-label={`Replay the ${concept.name} animation`}
        className="flex min-h-0 flex-1 cursor-pointer items-center justify-center overflow-hidden"
      >
        <Logo drawing={concept.main} label={`KADAM logo concept ${number}, ${concept.name}`} className="logo h-full max-h-[42svh] w-full max-w-5xl" />
      </button>

      <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-end md:gap-12">
        <div className="info max-w-2xl">
          <h2 className="text-3xl font-bold md:text-5xl">
            {number}. {concept.name}
            <span className="ml-3 text-base font-normal opacity-70">{concept.type}</span>
          </h2>
          <p className="mt-3 text-base md:text-lg">{idea}</p>
          <p className="mt-2 text-sm opacity-75">
            {good} {watch}
          </p>
        </div>
        <div className="flex items-end gap-6">
          {SIZES.map((size) => (
            <div key={size} className="size grid justify-items-center gap-2">
              <Logo drawing={concept.small} width={size} height={size} />
              <span className="text-xs tabular-nums opacity-70">{size}px</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ConceptSection({ concept, number }) {
  const root = useRef(null);
  const timeline = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        // No `once` on a timeline's trigger: it can crash ScrollTrigger (see brand/Rules.jsx).
        timeline.current = playConcept(concept.id, gsap.utils.toArray('.logo', root.current), {
          scrollTrigger: { trigger: root.current, start: 'top 55%' },
        });
        gsap.from('.info > *, .size', {
          y: 30,
          autoAlpha: 0,
          duration: 0.8,
          stagger: 0.06,
          ease: 'stride',
          scrollTrigger: { trigger: root.current, start: 'top 45%' },
        });
        gsap.fromTo(
          '.stage-light',
          { clipPath: 'inset(0% 0% 0% 100%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
          },
        );
      });
      // No wipe: show dark on the left half and light on the right half.
      mm.add(REDUCED, () => {
        gsap.set('.stage-light', { clipPath: 'inset(0% 0% 0% 50%)' });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id={concept.id} className="relative h-[190svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <Stage concept={concept} number={number} onReplay={() => timeline.current?.restart()} />
        <Stage concept={concept} number={number} light />
      </div>
    </section>
  );
}
