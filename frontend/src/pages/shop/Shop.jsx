// The shop. The columns of the grid start as a staircase and level out while you scroll. Choosing a type
// (/shop?type=chelsea) moves the remaining shoes to their new places (Flip) and rolls the last word of the title.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { Flip } from '../../motion/flip.js';
import { enterDelay, transition } from '../../motion/pageTransition.js';
import { prepareStage } from '../../three/canvas/stage.js';
import { createRipple } from '../../components/effects/pictureRipple.js';
import Logo from '../../components/brand/Logo.jsx';
import Footer from '../../components/layout/Footer.jsx';
import { PRODUCTS, TYPES } from '../../data/catalogue.js';
import { useLiveShop } from '../../stores/live.js';
import logo from '../../data/logo.json';
import ProductCard, { rippleFiles } from './ProductCard.jsx';

const ALL = 'All';
const FILTERS = [{ id: ALL, label: ALL, word: 'pair' }, ...TYPES].map(({ id, label, word }) => ({
  id,
  name: label,
  word,
  count: PRODUCTS.filter(({ type }) => id === ALL || type === id).length,
}));
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
const RISE = { 2: 0.09, 4: 0.046 }; // how much higher each next column starts, in screen widths, by number of columns
const isReduced = () => window.matchMedia(REDUCED).matches;

export default function Shop() {
  const live = useLiveShop(); // shoes an admin hid are left out (null until the server answers)
  const root = useRef(null);
  const grid = useRef(null);
  const ripple = useRef(null);
  const before = useRef(null); // where the cards were when the filter was clicked
  const [returning] = useState(() => transition.flight === 'close'); // back from a shoe: no entrance, the card must be there
  const stairs = useRef({ level: 0, columns: {} }); // level 0: a staircase, 1: all columns even
  const [query, setQuery] = useSearchParams();
  const filter = FILTERS.find(({ id }) => id === query.get('type')) ?? FILTERS[0];
  const index = FILTERS.indexOf(filter);
  // The last real filter: the tile that closes the row keeps its words while it fades out.
  const closing = useRef(filter);
  if (filter.name !== ALL) closing.current = filter;

  const choose = (id) => {
    ripple.current?.hide();
    if (!isReduced()) before.current = { cards: Flip.getState(grid.current.children), height: grid.current.offsetHeight };
    setQuery(id === ALL ? {} : { type: id }, { replace: true });
  };

  // Somebody who touches a card will probably open it: start loading the 3D shoe now.
  useEffect(() => {
    const cards = grid.current;
    cards.addEventListener('pointerover', prepareStage, { once: true });
    return () => cards.removeEventListener('pointerover', prepareStage);
  }, []);

  useEffect(() => {
    if (!window.matchMedia(`${FULL_MOTION} and (hover: hover)`).matches) return;
    const effect = (ripple.current = createRipple());
    const cards = grid.current;
    // Fetch the pictures as soon as the pointer comes near, so the first ripple is not late.
    const prepare = () => {
      const box = cards.querySelector('.card:not(.hidden) .card-shoe');
      PRODUCTS.flatMap((product) => rippleFiles(product, box)).forEach((url) => effect?.load(url).catch(() => {}));
    };
    cards.addEventListener('pointerenter', prepare, { once: true });
    return () => {
      cards.removeEventListener('pointerenter', prepare);
      ripple.current = null;
      effect?.destroy();
    };
  }, []);

  const countColumns = () => getComputedStyle(grid.current).gridTemplateColumns.split(' ').length;
  // Which column every card stands in: { raat: 0, kesar: 1, ... }. Hidden cards get 0.
  const findColumns = () => {
    const count = countColumns();
    let place = 0;
    return Object.fromEntries([...grid.current.children].map((card) => [card.dataset.flipId, card.offsetWidth ? place++ % count : 0]));
  };
  // Puts every card at the height of its column.
  const climb = () => {
    const { level, columns } = stairs.current;
    const step = (RISE[countColumns()] ?? 0) * window.innerWidth * (1 - level);
    for (const card of grid.current.children) gsap.set(card.firstElementChild, { y: -step * (columns[card.dataset.flipId] ?? 0) });
  };

  const { contextSafe } = useGSAP(
    () => {
      gsap.matchMedia().add({ full: FULL_MOTION, phone: '(max-width: 639px)', wide: '(min-width: 1024px)' }, ({ conditions }) => {
        if (!conditions.full) return;
        const delay = enterDelay();
        if (!returning) {
          gsap.from('.title-line > *', { yPercent: 115, duration: 1, stagger: 0.1, delay });
          gsap.from('.shop-ui > *', { y: 30, opacity: 0, duration: 0.8, stagger: 0.06, delay: delay + 0.35 });
        }
        // The two lines of the title part while you scroll.
        const part = (line, xPercent) => gsap.to(line, { xPercent, ease: 'none', scrollTrigger: { start: 0, end: () => window.innerHeight * 0.8, scrub: 0.5 } });
        part('.title-line:nth-child(2)', -7);
        part('.title-line:nth-child(3)', 9);

        const columns = (stairs.current.columns = findColumns());
        climb();
        gsap.fromTo(
          stairs.current,
          { level: 0 },
          { level: 1, ease: 'none', onUpdate: climb, scrollTrigger: { start: 0, endTrigger: grid.current, end: 'bottom bottom', scrub: 0.5, onRefresh: climb } },
        );

        gsap.utils.toArray('.card').forEach((card, i) => {
          const rise = card.querySelector('.card-rise');
          const shoe = card.querySelector('.card-shoe');
          // No `once` on a timeline's trigger: it can crash ScrollTrigger (see brand/Rules.jsx).
          if (!returning) gsap
            .timeline({ delay: i < 4 ? delay + 0.15 : 0, scrollTrigger: { trigger: card, start: 'top 96%' } })
            .from(rise, { yPercent: 101, duration: 0.9, ease: 'stride' }, (columns[card.dataset.flipId] ?? 0) * 0.1)
            .from(shoe, conditions.phone ? { opacity: 0, duration: 0.3 } : { x: -90, rotation: -14, opacity: 0, duration: 0.9 }, '<0.3');
          // On a phone there is no pointer, so the scroll moves the shoe: it steps in from the left.
          if (!conditions.phone) return;
          gsap.fromTo(shoe.firstElementChild, { xPercent: -26, rotation: -10 }, { xPercent: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 35%', scrub: 0.5 } });
        });
      });
    },
    { scope: root },
  );

  const rearrange = contextSafe(() => {
    const old = before.current;
    before.current = null;
    gsap.to(root.current.querySelector('.title-words'), { yPercent: (-100 * index) / FILTERS.length, duration: old ? 0.7 : 0, ease: 'push' });
    if (!old) return;
    ScrollTrigger.refresh(); // the page is now shorter or longer
    gsap.to(stairs.current.columns, { ...findColumns(), duration: 0.7, ease: 'push', overwrite: true, onUpdate: climb });
    // While the cards travel they are lifted out of the page, so the grid must keep its height itself.
    gsap.set(grid.current, { height: Math.max(old.height, grid.current.offsetHeight) });
    Flip.from(old.cards, {
      targets: grid.current.children,
      duration: 0.7,
      ease: 'push',
      absolute: true,
      onComplete: () => gsap.set(grid.current, { clearProps: 'height' }),
      onEnter: (cards) => gsap.fromTo(cards, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.6, delay: 0.15, stagger: 0.05, ease: 'stride' }),
      onLeave: (cards) => gsap.to(cards, { opacity: 0, scale: 0.7, duration: 0.35, ease: 'exit' }),
    });
  });
  // The new filter is on the page but the browser has not painted yet: start from the old places.
  useLayoutEffect(rearrange, [index]);

  return (
    <div ref={root}>
      <title>Shop, KADAM</title>
      <main className="on-rice overflow-clip bg-surface">
        <header className="px-gutter pt-8 pb-12 sm:pb-[12vw] md:pt-10 lg:pb-[calc(3*4.6vw)]">
          <Link to="/" aria-label="KADAM, home" className="inline-block">
            <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
          </Link>
          <div className="mt-10 gap-10 lg:flex lg:justify-between">
            <h1 className="font-display text-display leading-none font-extrabold">
              <span className="sr-only">Pick your pair</span>
              <span className="title-line block h-[1.15em] overflow-clip" aria-hidden="true">
                <span className="block">Pick your</span>
              </span>
              <span className="title-line -mt-[0.15em] block h-[1.2em] overflow-clip text-mark" aria-hidden="true">
                <span className="block">
                  <span className="title-words block">
                    {FILTERS.map(({ word }) => (
                      <span key={word} className="block h-[1.2em]">
                        {word}
                      </span>
                    ))}
                  </span>
                </span>
              </span>
            </h1>
            <div className="shop-ui max-lg:mt-6 lg:w-[34%] lg:pt-4">
              <p className="max-w-[24rem] text-lead font-medium">Sneakers, Chelsea boots and loafers. Sixteen pairs, each named after a piece of an Indian day.</p>
              <fieldset className="mt-6">
                <legend className="sr-only">Show</legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {FILTERS.map(({ id, name, count }) => (
                    <label key={id} className="group relative cursor-pointer py-2 text-lead font-semibold">
                      <input type="radio" name="type" checked={id === filter.id} onChange={() => choose(id)} className="peer sr-only" />
                      <span className="outline-offset-4 peer-focus-visible:outline-2">
                        {name} <sup className="text-caption font-medium text-soft">{count}</sup>
                      </span>
                      <span className="absolute inset-x-0 bottom-1 h-1 origin-left scale-x-0 bg-mark transition-transform duration-300 ease-push group-hover:scale-x-35 peer-checked:scale-x-100! motion-reduce:transition-none" aria-hidden="true" />
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="sr-only" role="status">
                {filter.count} shoes shown
              </p>
            </div>
          </div>
        </header>

        <ul ref={grid} className="relative grid sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS.map((product) => (
            <ProductCard key={product.slug} product={product} hidden={(filter.id !== ALL && product.type !== filter.id) || Boolean(live && !live[product.slug])} ripple={ripple} />
          ))}
          {/* Fills the rest of the row when a filter leaves it half empty. */}
          <li data-flip-id="rest" className={`${filter.name === ALL ? 'hidden' : ''} ${closing.current.count % 2 ? '' : 'sm:col-span-2'}`}>
            <div className="h-full">
              <button type="button" onClick={() => choose(ALL)} className="group flex size-full min-h-56 cursor-pointer bg-surface flex-col justify-end p-6 pb-7 text-left">
                <span className="font-display text-headline leading-none font-extrabold">That is all {NUMBERS[closing.current.count]}.</span>
                <span className="relative mt-5 self-start py-2 text-lead font-bold">
                  See all {NUMBERS[PRODUCTS.length]}
                  <span className="absolute inset-x-0 bottom-1 h-0.5 origin-left bg-mark transition-transform duration-300 ease-push group-hover:scale-x-50 motion-reduce:transition-none" />
                </span>
              </button>
            </div>
          </li>
        </ul>
      </main>
      <Footer />
    </div>
  );
}
