// One shoe in the shop. Every motion has its own layer, so they never fight:
//   li (Flip, when the filter changes) > card-drift (scroll) > card-rise (entrance)
//   card-shoe (entrance of the picture) > tilt (pointer) > picture and ripple
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { takeOff } from '../../app/cardFlight.js';
import { picture, pictureSet, rupees } from '../../data/catalogue.js';
import { useTilt } from '../../motion/usePointerMotion.js';
import { useLiveProduct } from '../../stores/live.js';

const SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw';
const PICTURE = 'absolute inset-0 size-full object-contain transition-opacity duration-300';

// Three letters fill the card; longer words get smaller. Vowel signs do not count.
const fit = (word) => 3 / Math.max(3, word.match(/[\u0904-\u0939]/g).length);

// The browser judges by where the card is at this moment, but it may still be rising into place (or
// drifting with the scroll). For the keyboard, bring its real place (the li, never moved) into view.
const showLink = (event) => {
  if (event.target.matches(':focus-visible')) event.target.closest('li').scrollIntoView({ block: 'nearest' });
};

export default function ProductCard({ product, hidden, ripple }) {
  // Today's price, line and stock from the server once they arrive (stores/live.js).
  const { slug, name, hindi, line, price, pose, surface, sizes } = useLiveProduct(product);
  const tilt = useRef(null);
  const box = useRef(null);
  const card = useRef(null);
  const [posed, setPosed] = useState(null); // only for the simple fade: null (never yet), true or false
  useTilt(tilt, 7);

  const enter = (event) => {
    if (event.pointerType !== 'mouse') return;
    if (ripple.current) ripple.current.show(box.current, rippleFiles(product, box.current), event);
    else setPosed(true);
  };
  const leave = () => {
    ripple.current?.hide();
    if (posed) setPosed(false);
  };

  return (
    <li data-flip-id={slug} className={`card relative ${hidden ? 'hidden' : ''}`}>
      {/* A GPU layer of its own: repainted at half pixels, its edge left faint lines behind. */}
      <div className="card-drift h-full overflow-clip will-change-transform">
        <article
          ref={card}
          data-cursor="View"
          className={`card-rise ${surface} group relative flex h-full flex-col justify-between gap-6 overflow-clip bg-surface p-6 pb-7 sm:aspect-3/4`}
          onPointerEnter={enter}
          onPointerMove={(event) => ripple.current?.move(event)}
          onPointerLeave={leave}
        >
          <header className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-title leading-none font-extrabold text-mark">
              {/* The link covers the whole card. */}
              <Link to={`/product/${slug}`} onClick={() => takeOff(slug, card.current, box.current)} onFocus={showLink} className="outline-none focus-visible:outline-none! after:absolute after:inset-0 after:z-10 focus-visible:after:outline-4 focus-visible:after:-outline-offset-8">
                {name}
              </Link>
            </h2>
            <p className="text-lead font-semibold tabular-nums">{rupees(price)}</p>
          </header>

          <div className="card-shoe">
            <div ref={tilt} className="relative">
              <span data-float lang="hi" aria-hidden="true" className="absolute inset-x-0 top-1/2 text-center font-display text-[34vw] leading-none font-extrabold whitespace-nowrap sm:text-[18vw] lg:text-[9vw]">
                <span className="block -translate-y-[85%] opacity-12" style={{ fontSize: `${fit(hindi)}em` }}>
                  {hindi}
                </span>
              </span>
              <div ref={box} data-picture-box className="relative aspect-4/3 [&[data-ripple]>img]:opacity-0 [&[data-ripple]>img]:duration-0">
                <img src={picture(slug)} srcSet={pictureSet(slug)} sizes={SIZES} alt={`${name} shoe, side view`} loading="lazy" className={`${PICTURE} ${posed ? 'opacity-0' : ''}`} />
                {posed !== null && <img src={picture(slug, pose)} srcSet={pictureSet(slug, pose)} sizes={SIZES} alt="" className={`${PICTURE} ${posed ? '' : 'opacity-0'}`} />}
              </div>
            </div>
          </div>

          <footer>
            <p className="min-h-[2lh] font-medium text-balance">{line}</p>
            <p className="sr-only">
              Sizes in stock, UK:{' '}
              {sizes
                .filter(({ stock }) => stock)
                .map(({ uk }) => uk)
                .join(', ')}
            </p>
            <p className="mt-3 flex gap-3 text-caption font-semibold tabular-nums" aria-hidden="true">
              <span>UK</span>
              {sizes.map(({ uk, stock }, i) => (
                // The sizes climb like a small staircase when you point at the card.
                <span
                  key={uk}
                  className={`transition-transform duration-300 ease-spring group-hover:[transform:translateY(calc(var(--i)*-2px))] motion-reduce:transition-none ${stock ? '' : 'font-normal line-through decoration-2'}`}
                  style={{ '--i': i, transitionDelay: `${i * 30}ms` }}
                >
                  {uk}
                </span>
              ))}
            </p>
          </footer>
        </article>
      </div>
    </li>
  );
}

// Small pictures for small cards, the large ones for sharp screens.
export function rippleFiles({ slug, pose }, box) {
  const small = box.offsetWidth * Math.min(window.devicePixelRatio, 2) <= 450;
  return ['side', pose].map((view) => picture(slug, view).replace('.webp', small ? '-450.webp' : '.webp'));
}
