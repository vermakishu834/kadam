// The last part of a product page: the next shoe steps in. A click opens it the same way as a card in
// the shop, so the visitor can walk through the whole collection without going back.
import { useRef } from 'react';
import { Link } from 'react-router';
import { takeOff } from '../../app/cardFlight.js';
import { picture, pictureSet, sideHeight } from '../../data/catalogue.js';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { useTilt } from '../../motion/usePointerMotion.js';
import StairEdge from '../../components/motion/StairEdge.jsx';

export default function NextShoe({ product, from }) {
  const { slug, name, type, line, surface } = product;
  const root = useRef(null);
  const tilt = useRef(null);
  const box = useRef(null);
  useTilt(tilt, 6);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const scroll = (end) => ({ trigger: root.current, start: 'top 90%', end, scrub: 0.6 });
        // The shoe walks in from the left in two steps; the name comes to meet it.
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: scroll('top 15%') })
          .fromTo('.next-shoe', { xPercent: -110 }, { xPercent: 0, duration: 2 }, 0)
          .fromTo('.next-hop', { yPercent: 0 }, { yPercent: -22, duration: 0.5, repeat: 3, yoyo: true, ease: 'sine.out' }, 0)
          .fromTo('.next-hop', { rotation: -10 }, { rotation: 0, duration: 2 }, 0);
        gsap.from('.next-name', { xPercent: 40, ease: 'none', scrollTrigger: scroll('top 25%') });
      });
    },
    { scope: root },
  );

  return (
    <>
      <StairEdge from={from} to={surface} />
      <section ref={root} className={`${surface} relative -mt-px overflow-clip bg-surface`}>
        <Link
          to={`/product/${slug}`}
          onClick={() => takeOff(slug, root.current, box.current)}
          data-cursor="View"
          className="group block items-center gap-[4vw] px-gutter pt-12 pb-section outline-offset-[-8px] landscape:flex"
        >
          <span className="next-name block landscape:w-[42%]">
            <span className="block text-lead font-semibold">Next step</span>
            <span className="block font-display text-scene-display font-extrabold text-mark">{name}</span>
            <span className="block max-w-[19rem] text-lead font-medium">{line}</span>
          </span>
          <span className="next-shoe block landscape:flex-1">
            <span className="next-hop block">
              <span ref={tilt} className="block">
                <span ref={box} className="block aspect-4/3 transition-transform duration-500 ease-spring group-hover:-translate-y-3 motion-reduce:transition-none">
                  <img src={picture(slug)} srcSet={pictureSet(slug)} sizes="(orientation: landscape) 50vw, 100vw" width="900" height={sideHeight(type)} alt="" loading="lazy" className="size-full object-contain" />
                </span>
              </span>
            </span>
          </span>
        </Link>
      </section>
    </>
  );
}
