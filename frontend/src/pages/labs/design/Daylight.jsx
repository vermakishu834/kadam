import { useRef } from 'react';
import { gsap, useGSAP, SplitText, FULL_MOTION } from '../../../motion/gsap.js';
import { useMagnetic, useTilt } from '../../../motion/usePointerMotion.js';
import Logo from '../../../components/brand/Logo.jsx';
import logo from '../../../data/logo.json';
import Specimen from './Specimen.jsx';
import { rupees } from './directions.js';

function Button({ children }) {
  const ref = useRef(null);
  useMagnetic(ref);
  return (
    <button ref={ref} type="button" className="group cursor-pointer overflow-hidden rounded-full bg-[#1f4dff] px-8 py-4 text-base font-semibold text-white">
      <span className="relative block overflow-hidden">
        <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">{children}</span>
        <span aria-hidden="true" className="absolute inset-0 translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0">
          {children}
        </span>
      </span>
    </button>
  );
}

export default function Daylight({ direction, heroRef }) {
  const root = useRef(null);
  const card = useRef(null);
  useTilt(card, 4);
  const { product } = direction;

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const when = { trigger: root.current, start: 'top 45%' };
        SplitText.create('.day-title', {
          type: 'lines',
          mask: 'lines',
          linesClass: 'title-line',
          autoSplit: true,
          onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, stagger: 0.1, ease: 'stride', scrollTrigger: when }),
        });
        gsap.from('.day-rule', { scaleX: 0, duration: 1.2, ease: 'push', scrollTrigger: when });
        gsap.from('.day-ui', { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.09, delay: 0.4, ease: 'stride', scrollTrigger: when });
        gsap.to('.day-move', { yPercent: -45, ease: 'none', scrollTrigger: { trigger: '.day-hero', start: 'top top', end: 'bottom top', scrub: 0.5 } });
        gsap.from('.day-image', { clipPath: 'inset(100% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.day-details', start: 'top 85%', end: 'top 25%', scrub: 0.5 } });
        gsap.from('.swatch span:first-child', { scaleY: 0, transformOrigin: '50% 100%', stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.day-details', start: 'top 75%', end: 'top 20%', scrub: 0.5 } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id={direction.id} className="bg-[#f3f4f5] font-[Archivo_Variable] text-[#0d0d0f]">
      <div ref={heroRef} className="day-hero relative h-svh overflow-hidden px-6 pt-20 pb-8 md:px-12 md:pb-12">
        <div className="flex h-full flex-col justify-between">
          <div>
            <Logo drawing={logo.horizontal} label="KADAM" className="day-ui w-36 md:w-44" />
            <div className="day-rule mt-6 h-px origin-left bg-[#0d0d0f]" />
            <div className="day-move">
              <h2 className="day-title mt-6 text-[clamp(3rem,10.2vw,13rem)] leading-[0.98] font-extrabold tracking-[-0.045em] [font-stretch:118%]">
                One step <br />
                is enough
              </h2>
            </div>
          </div>
          <div className="relative z-20 flex max-w-sm flex-col items-start gap-6">
            <p className="day-ui text-lg text-[#4c525a]">{direction.idea}</p>
            <div className="day-ui flex items-center gap-6">
              <Button>Shop now</Button>
              <a href="#daylight" className="group relative py-2 font-semibold">
                See it in 360°
                <span className="absolute inset-x-0 bottom-1 h-0.5 origin-right bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-0" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="day-details grid gap-16 px-6 py-24 md:px-12 lg:grid-cols-2 lg:gap-24">
        <article ref={card} className="group cursor-pointer">
          <div className="day-image relative overflow-hidden bg-[#e1e4e8] px-8 py-14">
            <span className="absolute inset-0 bg-[#1f4dff] transition-[clip-path] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [clip-path:inset(100%_0_0_0)] group-hover:[clip-path:inset(0)]" />
            <img data-float src="/products/aero-side.webp" width="900" height="518" loading="lazy" alt="White shoe with cobalt blue panels" className="relative w-full" />
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-4">
            <h3 className="text-2xl font-bold md:text-3xl">{product.name}</h3>
            <p className="text-2xl tabular-nums md:text-3xl">{rupees(product.price)}</p>
          </div>
          <p className="mt-1 text-[#4c525a]">{product.line}</p>
        </article>
        <Specimen direction={direction} ring="#0d0d0f22" displayClass="font-extrabold tracking-[-0.045em] [font-stretch:118%]" />
      </div>
    </section>
  );
}
