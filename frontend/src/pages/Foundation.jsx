// Temporary page (step 0.1): proves React, Tailwind, GSAP and Three.js work together.
// The real hero replaces it in Phase 1.
import { Suspense, lazy, useRef } from 'react';
import { gsap, useGSAP, SplitText, REDUCED, FULL_MOTION } from '../motion/gsap.js';

const StepsScene = lazy(() => import('./StepsScene.jsx'));

export default function Foundation() {
  const root = useRef(null);
  // A ref, not state: it changes every scroll frame and must not re-render React.
  const progress = useRef(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(FULL_MOTION, () => {
        SplitText.create('.headline', {
          type: 'lines,chars',
          mask: 'lines',
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.chars, { yPercent: 110, duration: 1, stagger: 0.02, ease: 'stride' }),
        });

        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: root.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 1,
              onUpdate: (self) => {
                progress.current = self.progress;
              },
            },
          })
          .to('.headline-wrap', { scale: 0.62, skewX: -8, duration: 1 }, 0)
          .to('.progress-bar', { scaleX: 1, duration: 1 }, 0)
          .from('.closing', { yPercent: 60, autoAlpha: 0, duration: 0.35 }, 0.65);
      });

      mm.add(REDUCED, () => {
        gsap.from('.headline, .closing', { autoAlpha: 0, duration: 0.6 });
      });
    },
    { scope: root },
  );

  return (
    <main ref={root} className="on-night bg-surface relative h-[300vh]">
      <div className="progress-bar fixed inset-x-0 top-0 z-20 h-0.5 origin-left scale-x-0 bg-rice" aria-hidden="true" />
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0" aria-hidden="true">
          <Suspense fallback={null}>
            <StepsScene progress={progress} />
          </Suspense>
        </div>
        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-6 md:p-12">
          <div className="headline-wrap origin-top-left">
            <h1 className="headline text-[clamp(3.5rem,13vw,12rem)] leading-[1.15] font-bold tracking-tight">
              Take the step.
            </h1>
          </div>
          <p className="closing max-w-sm text-lg text-rice">
            The foundation is running. Scroll moves the headline, the camera and the steps from one
            shared value.
          </p>
        </div>
      </div>
    </main>
  );
}
