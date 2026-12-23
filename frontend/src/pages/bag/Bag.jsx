// The bag. Every pair stands on its own colour, and the money lands on an indigo panel whose digits
// roll. Prices, stock and totals always come from the server (stores/cart.js); this page only shows
// them and sends changes.
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import { LazyMotion, domAnimation } from 'motion/react';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { Flip } from '../../motion/flip.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { glideTo } from '../../motion/scroll.js';
import { rupees } from '../../data/catalogue.js';
import { useAccount } from '../../stores/account.js';
import { lineKey, useCart } from '../../stores/cart.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import logo from '../../data/logo.json';
import BagLine from './BagLine.jsx';
import Amount from './Amount.jsx';

const MOST_PAIRS = 10; // per order; the server's rule (schemas/cart.js)
const pairsText = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`;
const isReduced = () => window.matchMedia(REDUCED).matches;

export default function Bag() {
  const root = useRef(null);
  const list = useRef(null);
  const { view, checked, error, skipped, removed, load, setQty, remove, undo, forgetSkipped } = useCart();
  const member = useAccount((s) => s.status === 'member');
  const loaded = view !== null;
  const lines = view?.items ?? [];
  const empty = loaded && lines.length === 0;
  const trouble = lines.some(({ available }) => !available);

  useEffect(() => {
    load();
  }, [load]);

  useGSAP(
    () => {
      if (!loaded) return;
      const delay = enterDelay();
      // The page is either empty or full: animate only the parts that are there.
      const parts = empty ? '.bag-empty > *' : '.line-rise, .bag-summary';
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        // Phones: the bar with the total waits at the bottom of the screen until the summary arrives.
        const bar = root.current.querySelector('.bag-bar');
        const hidden = conditions.reduced ? { autoAlpha: 0 } : { yPercent: 100, autoAlpha: 1 };
        const shown = conditions.reduced ? { autoAlpha: 1 } : { yPercent: 0, autoAlpha: 1 };
        if (bar) {
          gsap.set(bar, hidden);
          ScrollTrigger.create({
            trigger: '.bag-summary',
            start: 'top bottom',
            onToggle: ({ isActive, progress }) => gsap.to(bar, { ...(isActive || progress > 0 ? hidden : shown), duration: 0.3, ease: isActive ? 'exit' : 'stride', overwrite: true }),
          });
          if (ScrollTrigger.positionInViewport(root.current.querySelector('.bag-summary'), 'top') > 1) gsap.to(bar, { ...shown, duration: 0.5, ease: 'stride', delay: delay + 0.6 });
        }
        if (conditions.reduced) {
          gsap.fromTo(parts, { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        gsap.fromTo('.bag-title > * > *', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1, stagger: 0.1, delay });
        // The lines come up one after another, like steps being laid.
        if (empty) gsap.fromTo(parts, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, delay: delay + 0.2 });
        else {
          gsap.fromTo('.line-rise', { clipPath: 'inset(0 0 100% 0)', y: 30 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.7, stagger: 0.08, delay: delay + 0.2, clearProps: 'clipPath' });
          gsap.fromTo('.bag-summary', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.9, ease: 'push', delay: delay + 0.35, clearProps: 'clipPath' });
        }
        gsap.fromTo('.stair-wipe', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'push', delay: delay + 0.5 });
        // Scroll: each shoe drifts inside its colour, and the title's two words part.
        gsap.utils.toArray('.line-shoe').forEach((shoe) => {
          gsap.fromTo(shoe, { yPercent: 8 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: shoe.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
        });
        const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
        gsap.to('.bag-title > *:first-child', { xPercent: -5, ease: 'none', scrollTrigger: scrub });
        gsap.to('.bag-title > *:last-child', { xPercent: 6, ease: 'none', scrollTrigger: scrub });
      });
    },
    { scope: root, dependencies: [loaded, empty], revertOnUpdate: true },
  );

  // A removed line wipes away to the right, then the lines below slide up into its place (Flip).
  const { contextSafe } = useGSAP({ scope: root });
  const removeLine = contextSafe((line) => {
    const item = list.current?.querySelector(`[data-flip-id="${CSS.escape(lineKey(line))}"] .line-rise`);
    if (!item || isReduced()) return remove(line);
    gsap.to(item, {
      clipPath: 'inset(0 0 0 100%)',
      duration: 0.3,
      ease: 'exit',
      onComplete: () => {
        const moving = () => root.current.querySelectorAll('.bag-line, .bag-after');
        const state = Flip.getState(moving());
        flushSync(() => remove(line));
        Flip.from(state, { duration: 0.5, ease: 'push', targets: moving() });
      },
    });
  });

  const toSummary = () => {
    const box = root.current.querySelector('.bag-summary').getBoundingClientRect();
    glideTo(window.scrollY + box.top - (window.innerHeight - box.height) / 2, 0.8);
  };

  return (
    <div ref={root}>
      <title>Your bag, KADAM</title>
      <LazyMotion features={domAnimation} strict>
        <main className="on-rice overflow-clip bg-surface px-gutter pt-8 pb-16 md:pt-10">
          <Link to="/" aria-label="KADAM, home" className="inline-block">
            <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
          </Link>

          <header className="mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 md:mt-14">
            <h1 className="bag-title font-display text-headline leading-none font-extrabold">
              <span className="inline-block overflow-clip pb-[0.12em] align-bottom">
                <span className="block">Your</span>
              </span>{' '}
              <span className="inline-block overflow-clip pb-[0.12em] align-bottom text-mark">
                <span className="block">bag.</span>
              </span>
            </h1>
            {loaded && !empty && (
              <p className="pb-3 text-lead" aria-live="polite">
                {pairsText(view.pairs)}
              </p>
            )}
          </header>

          {skipped.length > 0 && (
            <div role="status" className="mt-8 max-w-2xl border-2 border-alert p-5 text-caption">
              <p className="font-bold text-alert">Some pairs from this browser could not join your account bag:</p>
              <ul className="mt-2 list-inside list-disc">
                {skipped.map(({ slug, uk, design, reason }) => (
                  <li key={`${slug}|${uk}|${design ?? ''}`}>{reason}</li>
                ))}
              </ul>
              <button type="button" onClick={forgetSkipped} className="mt-3 cursor-pointer font-bold underline underline-offset-4 hover:text-mark">
                Got it
              </button>
            </div>
          )}
          {error && (
            <div role="alert" className="mt-8 flex max-w-2xl flex-wrap items-center gap-x-6 gap-y-2 border-2 border-alert p-5 text-caption">
              <p className="font-bold text-alert">{error}</p>
              <button type="button" onClick={load} className="cursor-pointer font-bold underline underline-offset-4 hover:text-mark">
                Try again
              </button>
            </div>
          )}

          {removed.length > 0 && (
            <ul aria-live="polite" className="mt-8 flex flex-col gap-2">
              {removed.map((line) => (
                <li key={lineKey(line)} className="flex flex-wrap items-baseline gap-x-4 text-caption">
                  <span className="text-soft">
                    Removed {line.name}, UK {line.uk}.
                  </span>
                  <button type="button" onClick={() => undo(line)} className="cursor-pointer font-bold underline underline-offset-4 hover:text-mark">
                    Undo
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!loaded && (
            <div role="status" aria-busy="true" aria-label="Loading your bag" className="mt-12 grid gap-6 lg:w-2/3">
              {[0, 1].map((i) => (
                <div key={i} className="grid grid-cols-[6rem_1fr] gap-5 border-t-2 border-fg/20 pt-6 sm:grid-cols-[9rem_1fr]">
                  <div className="aspect-square bg-fg/8" />
                  <div className="grid content-start gap-3">
                    <div className="h-8 w-1/2 bg-fg/8" />
                    <div className="h-4 w-1/3 bg-fg/8" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {empty && (
            <div className="bag-empty mt-10 max-w-xl">
              <p className="text-lead">Nothing here yet. Pick a shoe, choose your size, and it waits here for you.</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <Button to="/shop">Find your pair</Button>
                <Button to="/customize" quiet>
                  Make your own
                </Button>
              </div>
              {!member && (
                <p className="mt-8 text-caption text-soft">
                  Saved something on another device?{' '}
                  <Link to="/login?next=/bag" className="font-bold text-fg underline underline-offset-4 hover:text-mark">
                    Log in
                  </Link>{' '}
                  to see it here.
                </p>
              )}
            </div>
          )}

          {loaded && !empty && (
            <div className="mt-10 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-10">
              <div className="lg:col-span-8">
                <ol ref={list} aria-label="Pairs in your bag" className="border-b-2 border-fg">
                  {lines.map((line) => (
                    <BagLine key={lineKey(line)} line={line} onQty={setQty} onRemove={removeLine} />
                  ))}
                </ol>
                {!checked && <p className="bag-after mt-4 text-caption text-soft">Prices shown from this browser. Today's prices and stock are checked again at checkout.</p>}

              </div>

              {/* Phones: the total waits at the bottom of the screen while you look at the lines (hidden from
                  screen readers: the summary below says the same). */}
              <div aria-hidden="true" className="bag-bar on-indigo invisible fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 bg-surface px-gutter py-3 lg:hidden">
                <p className="text-caption text-soft">
                  Subtotal, {pairsText(view.pairs)}
                  <span className="block font-display text-title leading-none font-bold text-fg">
                    <Amount value={view.subtotal} format={rupees} />
                  </span>
                </p>
                <button type="button" tabIndex={-1} onClick={toSummary} className="cursor-pointer py-2 text-caption font-bold underline underline-offset-4">
                  Check out
                </button>
              </div>

              <aside aria-label="Summary" className="bag-summary on-indigo stepped mt-10 bg-surface p-8 [--notch:20px] lg:sticky lg:top-8 lg:col-span-4 lg:mt-0">
                <p className="text-caption text-soft">Subtotal, {pairsText(view.pairs)}</p>
                <p className="mt-1 font-display text-headline leading-none font-extrabold" aria-live="polite">
                  <Amount value={view.subtotal} format={rupees} />
                </p>
                <dl className="mt-6 grid gap-2 border-t border-fg/20 pt-5 text-caption">
                  <div className="flex justify-between gap-4">
                    <dt className="text-soft">Delivery</dt>
                    <dd>Free in this demo</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-soft">Payment</dt>
                    <dd>None: nothing is charged</dd>
                  </div>
                </dl>
                {trouble && <p className="mt-5 text-caption font-bold">Pairs marked in red are not counted. Change or remove them to go on.</p>}
                {view.pairs > MOST_PAIRS && <p id="bag-limit" className="mt-5 text-caption font-bold">An order can hold at most {MOST_PAIRS} pairs.</p>}
                <div className="mt-8">
                  {member ? (
                    trouble ? (
                      <p className="text-caption">Your bag is saved in your account.</p>
                    ) : (
                      <>
                        <Button key={view.pairs > MOST_PAIRS ? 'over' : 'ok'} to={view.pairs > MOST_PAIRS ? undefined : '/checkout'} aria-describedby={view.pairs > MOST_PAIRS ? 'bag-limit' : undefined} disabled={view.pairs > MOST_PAIRS} className="w-full [&>span]:text-center">
                          Go to checkout
                        </Button>
                        <p className="mt-3 text-caption text-soft">Your bag is saved in your account.</p>
                      </>
                    )
                  ) : (
                    <>
                      <Button to="/login?next=/bag" className="w-full [&>span]:text-center">
                        Log in to check out
                      </Button>
                      <p className="mt-3 text-caption text-soft">Your bag comes with you when you log in.</p>
                    </>
                  )}
                </div>
              </aside>
            </div>
          )}

          {/* The stairs go on below the bag, down to the footer. */}
          <div aria-hidden="true" className="mt-16 -mr-gutter ml-auto h-20 w-1/2 md:h-28">
            <div className="size-full [clip-path:polygon(0_0,34%_0,34%_34%,67%_34%,67%_67%,100%_67%,100%_100%,0_100%)]">
              <div className="stair-wipe size-full bg-saffron" />
            </div>
          </div>
        </main>
      </LazyMotion>
      <Footer from="on-rice" />
    </div>
  );
}
