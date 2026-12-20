// Development page: compare the six logo concepts (step 0.3).
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import concepts from '../../data/logo-concepts.json';
import ConceptSection from './brand/ConceptSection.jsx';
import Logo from '../../components/brand/Logo.jsx';

function OverviewCard({ concept, number }) {
  return (
    <a href={`#${concept.id}`} className="card group grid grid-cols-2 overflow-hidden rounded-lg">
      <span className="col-span-2 flex items-baseline gap-2 bg-night pb-3 font-bold text-rice">
        {number}. {concept.name}
        <span className="text-sm font-normal text-dusk">{concept.type}</span>
      </span>
      {['bg-[#1e1e21] text-rice', 'bg-rice text-midnight'].map((tone) => (
        <span key={tone} className={`flex h-32 items-center justify-center p-5 md:h-40 ${tone}`}>
          <Logo
            drawing={concept.main}
            className="h-full max-h-20 w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 motion-reduce:transition-none"
          />
        </span>
      ))}
    </a>
  );
}

export default function BrandLab() {
  const root = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.intro > *', { y: 40, autoAlpha: 0, duration: 1, stagger: 0.09, ease: 'stride' });
        gsap.from('.card', { y: 70, autoAlpha: 0, duration: 0.9, stagger: 0.07, delay: 0.2, ease: 'stride' });
        gsap.to('.overview-inner', {
          yPercent: -8,
          scale: 0.94,
          autoAlpha: 0.2,
          ease: 'none',
          scrollTrigger: { trigger: '.overview', start: 'bottom 85%', end: 'bottom top', scrub: true },
        });
        gsap.to('.bar', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.3 },
        });
      });
    },
    { scope: root },
  );

  return (
    <main ref={root} className="on-night bg-surface">
      <div className="bar fixed inset-x-0 top-0 z-20 h-1 origin-left scale-x-0 bg-[#8a8a8a]" aria-hidden="true" />
      <section className="overview min-h-svh px-6 py-12 md:px-14">
        <div className="overview-inner origin-top">
          <header className="intro max-w-2xl">
            <h1 className="text-4xl font-bold md:text-6xl">Six ways to take a step</h1>
            <p className="mt-4 text-lg text-dusk">
              Every concept is black and white on purpose. If the shape works without colour, it works anywhere.
            </p>
          </header>
          <div className="mt-10 grid gap-x-8 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
            {concepts.map((c, i) => (
              <OverviewCard key={c.id} concept={c} number={i + 1} />
            ))}
          </div>
        </div>
      </section>
      {concepts.map((c, i) => (
        <ConceptSection key={c.id} concept={c} number={i + 1} />
      ))}
    </main>
  );
}
