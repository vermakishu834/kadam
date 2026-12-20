import { useRef } from 'react';
import { gsap, useGSAP, SplitText, FULL_MOTION } from '../../../motion/gsap.js';
import { useMagnetic, useTilt } from '../../../motion/usePointerMotion.js';
import Logo from '../../../components/brand/Logo.jsx';
import logo from '../../../data/logo.json';
import Specimen from './Specimen.jsx';
import { rupees } from './directions.js';

function Button({ children, ghost }) {
  const ref = useRef(null);
  useMagnetic(ref);
  return (
    <button
      ref={ref}
      type="button"
      className={`group relative cursor-pointer overflow-hidden px-7 py-4 text-base font-semibold ${
        ghost ? 'text-[#f2f4f6] shadow-[inset_0_0_0_1px_#9aa3ad]' : 'bg-[#ff3355] text-[#0a0a0c]'
      }`}
    >
      <span className="absolute inset-0 bg-[#f2f4f6] transition-[clip-path] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [clip-path:inset(100%_0_0_0)] group-hover:[clip-path:inset(0)]" />
      <span className="relative transition-colors duration-300 group-hover:text-[#0a0a0c]">{children}</span>
    </button>
  );
}

export default function Night({ direction, heroRef }) {
  const root = useRef(null);
  const card = useRef(null);
  useTilt(card);
  const { product } = direction;

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        SplitText.create('.night-title span', {
          type: 'chars',
          onSplit: (s) =>
            gsap.from(s.chars, {
              yPercent: 105,
              duration: 1,
              stagger: 0.035,
              ease: 'stride',
              scrollTrigger: { trigger: root.current, start: 'top 60%' },
            }),
        });
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: '.night-hero', start: 'top top', end: 'bottom top', scrub: 0.5 },
          })
          .to('.night-row-1', { xPercent: -22 }, 0)
          .to('.night-row-2', { xPercent: 22 }, 0)
          .to('.night-glow', { scale: 1.7, autoAlpha: 0.2 }, 0);
        gsap.from('.night-ui > *', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.09, delay: 0.5, ease: 'stride', scrollTrigger: { trigger: root.current, start: 'top 60%' } });
        gsap.from('.swatch', { yPercent: 60, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: '.night-details', start: 'top 80%', end: 'top 20%', scrub: 0.6 } });
        gsap.from('.night-card', { y: 160, rotation: -3, scrollTrigger: { trigger: '.night-details', start: 'top 95%', end: 'top 20%', scrub: 0.6 } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id={direction.id} className="bg-[#0a0a0c] font-[Instrument_Sans_Variable] text-[#f2f4f6]">
      <div ref={heroRef} className="night-hero relative h-svh overflow-hidden">
        <div className="night-glow absolute top-1/2 left-1/2 size-[90vmin] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[radial-gradient(closest-side,#ff335566,transparent)]" />
        <h2 className="night-title absolute inset-0 flex flex-col justify-center pt-[9svh] font-[Anybody_Variable] text-[41vw] md:text-[min(46svh,30vw)] leading-[0.8] font-extrabold uppercase [font-stretch:50%]">
          <span className="night-row-1 block overflow-hidden px-[4vw] pt-[0.08em] whitespace-nowrap">Take the</span>
          <span className="night-row-2 block overflow-hidden px-[4vw] pt-[0.08em] text-right whitespace-nowrap text-[#ff3355]">step</span>
        </h2>
        <div className="grain absolute inset-0" />
        <div className="night-ui relative z-20 flex h-full flex-col justify-between px-6 pt-20 pb-8 md:px-12 md:pb-12">
          <Logo drawing={logo.horizontal} label="KADAM" className="w-36 md:w-44" />
          <div className="flex flex-col gap-5">
            <p className="max-w-64 text-[#c3cad1]">{direction.idea}</p>
            <div className="flex gap-3">
              <Button>Shop now</Button>
              <Button ghost>See it in 360°</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="night-details grid gap-12 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <div className="night-card">
          <article ref={card} className="group relative overflow-hidden bg-[#17171b] p-6 md:p-8">
            <h3 className="font-[Anybody_Variable] text-[clamp(4.5rem,11vw,10rem)] leading-[0.8] font-extrabold text-[#26262c] uppercase transition-colors duration-500 [font-stretch:50%] group-hover:text-[#ff3355]">
              {product.name.split(' ')[1]}
            </h3>
            <img data-float src="/products/raat-side.webp" width="900" height="518" loading="lazy" alt="Black shoe with neon red panels" className="relative -mt-[12%] w-full" />
            <div className="mt-6 flex items-end justify-between gap-4">
              <p className="text-[#c3cad1]">
                <strong className="block text-xl text-[#f2f4f6]">{product.name}</strong>
                {product.line}
              </p>
              <p className="font-[Anybody_Variable] text-4xl font-bold [font-stretch:60%]">{rupees(product.price)}</p>
            </div>
          </article>
        </div>
        <Specimen direction={direction} ring="#ffffff22" displayClass="font-[Anybody_Variable] font-extrabold [font-stretch:50%]" />
      </div>
    </section>
  );
}
