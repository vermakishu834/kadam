import { useRef } from 'react';
import { gsap, useGSAP, SplitText, FULL_MOTION } from '../../../motion/gsap.js';
import { useMagnetic, useTilt } from '../../../motion/usePointerMotion.js';
import Logo from '../../../components/brand/Logo.jsx';
import logo from '../../../data/logo.json';
import Specimen from './Specimen.jsx';
import { rupees } from './directions.js';

// A corner cut into two steps, with the same 24 to 18 proportion as the logo.
const STEPPED = '[clip-path:polygon(0_0,calc(100%-32px)_0,calc(100%-32px)_12px,calc(100%-16px)_12px,calc(100%-16px)_24px,100%_24px,100%_100%,0_100%)]';

function Button({ children, dark }) {
  const ref = useRef(null);
  useMagnetic(ref);
  return (
    <button ref={ref} type="button" className="group cursor-pointer">
      <span
        className={`block px-8 pt-5 pb-4 text-base font-bold transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover:-translate-y-1 group-active:translate-y-0.5 ${STEPPED} ${
          dark ? 'bg-[#23256b] text-[#fff3dc]' : 'bg-[#fff3dc] text-[#23256b]'
        }`}
      >
        {children}
      </span>
    </button>
  );
}

export default function Kesar({ direction, heroRef }) {
  const root = useRef(null);
  const card = useRef(null);
  useTilt(card);
  const { product } = direction;

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const when = { trigger: root.current, start: 'top 45%' };
        gsap.from('.kesar-step', { yPercent: 100, duration: 1, stagger: 0.12, ease: 'stride', scrollTrigger: when });
        SplitText.create('.kesar-title span', {
          type: 'words',
          onSplit: (s) => gsap.from(s.words, { y: 90, autoAlpha: 0, duration: 0.9, stagger: 0.1, delay: 0.25, ease: 'stride', scrollTrigger: when }),
        });
        gsap.from('.kesar-ui', { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1, delay: 0.6, ease: 'stride', scrollTrigger: when });
        gsap.to('.kesar-move', { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.kesar-hero', start: 'top top', end: 'bottom top', scrub: 0.5 } });
        gsap.from('.kesar-card', { x: -120, rotation: -4, ease: 'none', scrollTrigger: { trigger: '.kesar-details', start: 'top 95%', end: 'top 25%', scrub: 0.6 } });
        gsap.from('.swatch', { y: (i) => 40 + i * 30, autoAlpha: 0, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '.kesar-details', start: 'top 80%', end: 'top 20%', scrub: 0.6 } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id={direction.id} className="bg-[#f9a11b] font-[Hanken_Grotesk_Variable] text-[#14153f]">
      <div ref={heroRef} className="kesar-hero relative h-svh overflow-hidden">
        {/* Three steps. The shoe stands on the middle one: `stand` in directions.js matches its top.
            On phones the lowest step comes to the front so the text always sits on one colour. */}
        <div className="absolute inset-0" aria-hidden="true">
          <div className="kesar-step absolute bottom-0 left-0 z-1 h-[31%] w-full bg-[#fff3dc] md:z-0 md:h-[18%]" />
          <div className="kesar-step absolute right-0 bottom-0 h-[42%] w-[74%] bg-[#b8452a] md:h-[36%] md:w-[52%]" />
          <div className="kesar-step absolute right-0 bottom-0 h-[53%] w-[7%] md:h-[54%] bg-[#23256b]" />
        </div>
        <div className="relative flex h-full flex-col justify-between px-6 pt-20 pb-8 md:px-12 md:pb-10">
          <div className="kesar-move">
            <Logo drawing={logo.horizontal} label="KADAM" className="kesar-ui w-36 md:w-44" />
            <h2 className="kesar-title mt-6 font-[Anek_Devanagari_Variable] font-extrabold text-[#23256b] [font-stretch:88%] md:mt-8">
              <span lang="hi" className="block text-[clamp(4.5rem,13vw,15rem)] leading-[1.05]">
                कदम बढ़ाओ
              </span>
              <span className="block text-[clamp(2rem,4.6vw,5rem)] leading-none">Step forward</span>
            </h2>
          </div>
          <div className="relative z-20 flex flex-col items-start gap-5">
            <p className="kesar-ui max-w-[17rem] text-lg font-medium md:mb-[4svh] md:max-w-xs">{direction.idea}</p>
            <div className="kesar-ui flex gap-3">
              <Button dark>Shop now</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="kesar-details grid gap-14 bg-[#fff3dc] px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <div className="kesar-card">
          <article ref={card} className="relative pt-16">
            <div className={`absolute inset-0 top-16 bg-[#b8452a] ${STEPPED}`} />
            <img data-float src="/products/kesar-side.webp" width="900" height="518" loading="lazy" alt="Indigo shoe with saffron panels" className="relative -mt-4 ml-[6%] w-[94%]" />
            <div className="relative flex items-end justify-between gap-4 px-6 pt-6 pb-7 text-[#fff3dc] md:px-8">
              <div>
                <h3 className="font-[Anek_Devanagari_Variable] text-3xl leading-tight font-bold md:text-4xl">
                  {product.name} <span lang="hi" className="text-[#ffc466]">{product.hindi}</span>
                </h3>
                <p>{product.line}</p>
              </div>
              <p className="font-[Anek_Devanagari_Variable] text-3xl leading-tight font-bold md:text-4xl">{rupees(product.price)}</p>
            </div>
          </article>
          <div className="mt-8">
            <Button dark>Add to cart</Button>
          </div>
        </div>
        <Specimen direction={direction} ring="#14153f22" displayClass="font-[Anek_Devanagari_Variable] font-extrabold [font-stretch:88%] text-[#23256b]" />
      </div>
    </section>
  );
}
