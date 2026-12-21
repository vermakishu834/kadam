// The glass panel of a product page: choose a size and put the pair in the bag. It slides in from the
// right (from below on a narrow screen) while the 3D shoe steps aside (stage.panel, see Product.jsx).
// It is a real <dialog>: the browser keeps the keyboard inside it and Escape closes it.
// Motion, not GSAP, animates it, because React adds and removes it (AnimatePresence waits for the exit).
import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { EASE } from '../../motion/tokens.js';
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m, useScroll } from 'motion/react';
import { useBag, pairsIn } from '../../stores/bag.js';
import { useLiveProduct } from '../../stores/live.js';
import { rupees, typeOf } from '../../data/catalogue.js';
import Button from '../../components/ui/Button.jsx';

const { stride: STRIDE, exit: EXIT } = EASE;
const FEW = 3; // from this many pairs down we say how many are left

const list = { shown: { transition: { staggerChildren: 0.06, delayChildren: 0.18 } } };
const item = { hidden: { opacity: 0, y: 18 }, shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: STRIDE } } };

export default function SizePanel(props) {
  return (
    // reducedMotion="user": with reduced motion only the fades stay.
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>{props.open && <Sheet key="sheet" {...props} />}</AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}

// `design`: a code from the customizer (data/design.js). The pair goes into the bag with it.
function Sheet({ product: made, design = null, onClose }) {
  // Today's price and stock from the server (stores/live.js); `hidden`: an admin took it off sale.
  const product = useLiveProduct(made);
  const { slug, name, price, sizes, hidden } = product;
  const dialog = useRef(null);
  const scroller = useRef(null);
  const [uk, setUk] = useState(null);
  const [warn, setWarn] = useState(0); // counts the times "Add" was pressed without a size
  const [added, setAdded] = useState(false);
  const [glide, setGlide] = useState(0); // the first choice appears in place; later ones glide there
  const [flying, setFlying] = useState(0); // pairs still in the air: the count waits for them to land
  const sizeRow = useRef(null);
  const bagCount = useRef(null);
  const pairs = useBag((s) => pairsIn(s.items));
  const add = useBag((s) => s.add);
  const { scrollYProgress } = useScroll({ container: scroller });
  const [wide] = useState(() => window.matchMedia('(orientation: landscape)').matches);
  const away = wide ? { x: '100%' } : { y: '100%' };

  // Opened as a modal dialog: the rest of the page cannot be reached until it closes.
  useLayoutEffect(() => {
    const el = dialog.current;
    const before = document.activeElement;
    el.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      el.close();
      document.documentElement.style.overflow = '';
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const chosen = sizes.find((size) => size.uk === uk);
  const place = sizes.findIndex((size) => size.uk === uk);
  const submit = () => {
    if (hidden) return;
    if (!chosen) return setWarn((n) => n + 1);
    add(slug, uk, design);
    setAdded(true);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) fly(uk);
  };

  // The chosen size steps into the bag: a copy of its square leaps in an arc from the size row to the
  // bag count below, shrinking as it goes, and the count rolls on when it lands. Two layers make the
  // arc: the outer one travels sideways at an even pace, the inner one rises, then falls.
  // It is a child of the dialog itself (in the top layer, above the shade), placed in screen pixels.
  const fly = (size) => {
    const from = sizeRow.current?.querySelector(`input[value="${size}"]`)?.closest('label')?.getBoundingClientRect();
    if (!from) return;
    setFlying((n) => n + 1);
    requestAnimationFrame(() => {
      const to = bagCount.current?.getBoundingClientRect();
      const box = dialog.current;
      if (!to || !box) return setFlying((n) => n - 1);
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const outer = document.createElement('span');
      outer.setAttribute('aria-hidden', 'true');
      outer.className = 'pointer-events-none fixed z-10 block p-[3px]';
      Object.assign(outer.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
      const inner = document.createElement('span');
      inner.className = 'on-rice stepped grid size-full place-items-center bg-accent text-body font-bold text-on-accent tabular-nums [--notch:6px]';
      inner.textContent = size;
      outer.append(inner);
      box.append(outer);
      const time = 650;
      outer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: time, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' });
      const flight = inner.animate(
        [
          { transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { transform: `translateY(${Math.min(0, dy) - 56}px) scale(0.75)`, offset: 0.4, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
          { transform: `translateY(${dy}px) scale(0.3)`, opacity: 0.6 },
        ],
        { duration: time, fill: 'forwards' },
      );
      flight.onfinish = () => {
        outer.remove();
        setFlying((n) => n - 1);
      };
    });
  };
  const shownPairs = pairs - flying;
  const hint = hidden ? 'This shoe is not on sale right now.' : warn && !chosen ? 'Pick a size first.' : !chosen ? 'Pick a size to put this pair in your bag.' : chosen.stock <= FEW ? `Only ${chosen.stock} left in UK ${uk}.` : `UK ${uk} is in stock.`;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="panel-title"
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault(); // Escape: close with the animation instead of at once
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 backdrop:bg-transparent"
    >
      {/* A light shade over the page. Clicking it closes the panel. */}
      <m.div className="pointer-events-none absolute inset-0 bg-midnight/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />

      <m.div
        className="on-rice absolute inset-x-0 bottom-0 flex max-h-[64svh] flex-col border-t border-rice/70 bg-surface/75 text-fg backdrop-blur-2xl backdrop-saturate-150 landscape:inset-y-0 landscape:right-0 landscape:left-auto landscape:max-h-none landscape:w-[min(30rem,100vw)] landscape:border-t-0 landscape:border-l"
        initial={away}
        animate={{ x: 0, y: 0, transition: { duration: 0.6, ease: STRIDE } }}
        exit={{ ...away, transition: { duration: 0.35, ease: EXIT } }}
      >
        {/* How far the panel has been scrolled, when it is taller than the screen. */}
        <m.div className="h-1 origin-left bg-accent" style={{ scaleX: scrollYProgress }} aria-hidden="true" />

        <div ref={scroller} className="overflow-y-auto overscroll-contain px-6 pt-6 pb-8 sm:px-8 landscape:pt-10">
          <m.div variants={list} initial="hidden" animate="shown">
            <m.div variants={item} className="flex items-start justify-between gap-6">
              <div>
                <p className="text-caption font-semibold text-soft">Choose your size</p>
                {/* The dialog starts on its title, so the close button does not light up at once. */}
                <h2 id="panel-title" tabIndex={-1} autoFocus className="mt-1 font-display outline-none! text-headline leading-none font-extrabold text-mark">
                  {design ? `Your ${name}` : name}
                </h2>
                <p className="mt-2 font-display text-title font-bold">{rupees(price)}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="group -mt-1 -mr-2 grid size-11 place-items-center">
                <span className="block font-display text-headline leading-none transition-transform duration-300 ease-spring group-hover:rotate-90">×</span>
              </button>
            </m.div>

            <m.fieldset variants={item} className="mt-8">
              <legend className="flex w-full items-baseline justify-between gap-4 text-caption font-semibold">
                Size, UK
                <Link to="/size-guide" onClick={onClose} className="font-bold underline underline-offset-4 hover:text-mark">
                  Find your size
                </Link>
              </legend>
              {/* A shake says "pick one first". The key restarts it on every try. */}
              <m.div ref={sizeRow} key={warn} animate={warn ? { x: [0, -10, 9, -6, 4, 0] } : {}} transition={{ duration: 0.45 }} className="relative mt-3 grid grid-cols-7">
                {/* One mark for all sizes: it glides to the chosen one, a seventh of the row per size. */}
                <m.span className="absolute top-0 left-0 block aspect-square w-[calc(100%/7)] p-[3px]" initial={false} animate={{ x: `${Math.max(0, place) * 100}%`, opacity: chosen ? 1 : 0 }} transition={{ x: { duration: glide, ease: STRIDE }, opacity: { duration: 0.2 } }} aria-hidden="true">
                  <span className="stepped block size-full bg-accent [--notch:6px]" />
                </m.span>
                {sizes.map(({ uk: size, stock }) => (
                  <label key={size} className={`group relative grid aspect-square place-items-center text-body font-bold tabular-nums ${stock ? 'cursor-pointer' : 'cursor-not-allowed font-normal line-through decoration-2'}`}>
                    <input type="radio" name="size" value={size} disabled={!stock} checked={uk === size} onChange={() => (setGlide(uk === null ? 0 : 0.45), setUk(size), setAdded(false))} aria-describedby="size-hint" className="peer sr-only" />
                    <span className="absolute inset-[3px] bg-fg/8 transition-transform duration-300 ease-spring group-hover:-translate-y-0.5 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current" />
                    {/* The mark glides to the chosen size: Motion measures both places (a layout animation). */}
                    <span className={`relative ${uk === size ? 'text-on-accent' : ''}`}>{size}</span>
                    {!stock && <span className="sr-only">, sold out</span>}
                  </label>
                ))}
              </m.div>
              <p id="size-hint" aria-live="polite" className={`mt-3 min-h-[1lh] text-caption font-semibold ${warn && !chosen ? 'text-alert' : ''}`}>
                {hint}
              </p>
            </m.fieldset>

            <m.div variants={item} className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button onClick={submit}>
                <span className="relative block overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <m.span key={added ? 'added' : 'add'} className="block" initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '-110%' }} transition={{ duration: 0.35, ease: STRIDE }}>
                      {added ? 'Added to bag' : 'Add to bag'}
                    </m.span>
                  </AnimatePresence>
                </span>
              </Button>
              {/* Always in the layout, so the flying size has somewhere to land; shown once the bag has a pair. */}
              <p className={`flex items-baseline gap-1.5 text-caption font-semibold transition-opacity duration-300 ${pairs > 0 ? '' : 'invisible opacity-0'}`} aria-live="polite">
                Your bag:
                <span ref={bagCount} className="relative inline-block overflow-hidden tabular-nums">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <m.span key={shownPairs} className="inline-block" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.4, ease: STRIDE }}>
                      {shownPairs}
                    </m.span>
                  </AnimatePresence>
                </span>
                {shownPairs === 1 ? 'pair' : 'pairs'}
                {/* Closes the panel first: a dialog sits above the page curtain. */}
                <Link to="/bag" onClick={onClose} className="ml-2 underline underline-offset-4 hover:text-mark">
                  See your bag
                </Link>
              </p>
            </m.div>

            <m.dl variants={item} className="mt-10 grid gap-5 border-t border-fg/15 pt-6 text-caption">
              {Object.entries(typeOf(product).about).map(([term, text]) => (
                <div key={term} className="grid grid-cols-[6rem_1fr] gap-4">
                  <dt className="font-semibold">{term}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </m.dl>
            <m.p variants={item} className="mt-8 text-caption text-soft">
              Demo store: nothing is charged and no order is sent.
            </m.p>
          </m.div>
        </div>
      </m.div>
    </dialog>
  );
}
