// The lookbook: one day in four moments, from the first chai to the last train.
// Wide screens: the day travels sideways while you scroll (one pinned section, one scrubbed tween), and
// a mouse can drag it. Each look climbs onto the one before it with a three-step edge.
// Phones, short screens and reduced motion: the four looks stand one below the other.
import { Fragment, useRef } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { glideTo, jumpTo } from '../../motion/scroll.js';
import { useTilt } from '../../motion/usePointerMotion.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import StairEdge from '../../components/motion/StairEdge.jsx';
import { findProduct, picture, pictureSet, rupees } from '../../data/catalogue.js';
import { LOOKS, lookPicture, lookSet } from '../../data/looks.js';
import sizes from '../../data/lookPictures.json';
import logo from '../../data/logo.json';
import { useLiveShop } from '../../stores/live.js';

// Keep in step with the `travel` variant in index.css.
const TRAVEL = `${FULL_MOTION} and (min-width: 768px) and (min-height: 560px)`;
const HOURS = { subah: 'morning', dopahar: 'afternoon', shaam: 'evening', raat: 'night' };

function Look({ look, first }) {
  const live = useLiveShop(); // today's prices, once the server answers
  const tilt = useRef(null);
  useTilt(tilt, 4);
  const shoe = findProduct(look.shoe);
  const [width, height] = sizes[look.id];

  return (
    <article
      data-look={look.id}
      aria-labelledby={`look-${look.id}`}
      className={`look ${look.surface} relative flex flex-col overflow-clip bg-surface px-gutter pt-16 pb-20 travel:block travel:h-full travel:w-screen travel:shrink-0 travel:p-0`}
    >
      {/* The giant word lies behind the pair. It drifts slower than the page, so it looks further away. */}
      <div className="look-word relative -mb-[14vw] travel:absolute travel:top-[6svh] travel:left-[calc(9vw+var(--spacing-gutter))] travel:mb-0" aria-hidden="true">
        <span className="block overflow-clip">
          <span lang="hi" className="look-rise-word block font-display text-[34vw] leading-[1.1] font-extrabold whitespace-nowrap text-mark travel:text-[min(28vw,44svh)]">
            {look.hindi}
          </span>
        </span>
      </div>

      {/* Layers, one motion each: drift (scroll) > wipe (entrance) > tilt (pointer) > float (pointer) > picture (hover zoom). */}
      <div className="look-drift relative z-10 md:mx-auto md:w-[min(64vw,52rem)] travel:absolute travel:top-[13svh] travel:right-[9vw] travel:flex travel:h-[64svh] travel:w-[56vw] travel:items-center travel:justify-center">
        <div className="look-wipe w-full">
          <div ref={tilt}>
            <div data-float>
              <div className="group overflow-clip">
                <img
                  src={lookPicture(look.id)}
                  srcSet={lookSet(look.id)}
                  sizes="(min-width: 768px) 56vw, 100vw"
                  width={width}
                  height={height}
                  alt={look.alt}
                  draggable={false}
                  fetchPriority={first ? 'high' : 'low'}
                  className="mx-auto h-auto w-full transition-transform duration-700 ease-stride group-hover:scale-[1.04] travel:max-h-[64svh] travel:w-auto motion-reduce:transition-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="look-text relative z-20 mt-8 max-w-[34rem] travel:absolute travel:bottom-[7svh] travel:left-[calc(9vw+var(--spacing-gutter))] travel:mt-0 travel:w-[32vw] travel:max-w-none">
        <p className="look-rise text-caption font-semibold tabular-nums">
          <time>{look.time}</time>
        </p>
        <h2 id={`look-${look.id}`} className="look-rise mt-1 font-display text-headline leading-none font-extrabold travel:text-[min(6vw,10svh)]">
          {look.name}
        </h2>
        <p className="look-rise mt-3 text-lead font-semibold text-balance">{look.line}</p>
        <p className="look-rise mt-2 text-body text-pretty text-soft">{look.text}</p>
        <div className="look-rise mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button to={`/product/${shoe.slug}`} data-cursor="View">
            {shoe.name}, {rupees(live?.[shoe.slug]?.price ?? shoe.price)}
          </Button>
          <Button quiet to={`/customize/${shoe.slug}`}>
            Make it yours
          </Button>
        </div>
      </div>

      <div className="look-rise relative z-20 mt-12 travel:absolute travel:right-[12vw] travel:bottom-[6svh] travel:mt-0">
        <h3 className="text-caption font-semibold">Also for the {HOURS[look.id]}</h3>
        <ul className="mt-3 flex gap-6">
          {look.with.map((slug) => {
            const other = findProduct(slug);
            return (
              <li key={slug}>
                <Link to={`/product/${slug}`} data-cursor="View" className="group block w-32 md:w-36">
                  <span className="flex h-16 items-end overflow-clip md:h-20">
                    <img
                      src={picture(slug)}
                      srcSet={pictureSet(slug)}
                      sizes="9rem"
                      alt=""
                      draggable={false}
                      loading="lazy"
                      className="max-h-full w-full object-contain object-bottom transition-transform duration-500 ease-spring group-hover:-translate-y-1.5 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="mt-2 block text-body font-bold underline-offset-4 group-hover:underline">{other.name}</span>
                  <span className="block text-caption text-soft tabular-nums">{rupees(live?.[other.slug]?.price ?? other.price)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}

export default function Lookbook() {
  const root = useRef(null);
  const pinned = useRef(null);
  const track = useRef(null);
  const rail = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add({ full: FULL_MOTION, travel: TRAVEL }, ({ conditions }) => {
        if (!conditions.full) return;
        const delay = enterDelay();
        const q = gsap.utils.selector(root);

        // Entrance: the title rises out of its masks.
        gsap.set(q('.lb-line > *'), { yPercent: 110, y: 0 });
        gsap.to(q('.lb-line > *'), { yPercent: 0, duration: 1, stagger: 0.1, delay, ease: 'stride' });
        gsap.from(q('.lb-intro'), { y: 24, opacity: 0, duration: 0.8, stagger: 0.06, delay: delay + 0.35 });

        const looks = q('.look');
        const width = () => document.documentElement.clientWidth;
        const buttons = [...rail.current.querySelectorAll('button')];
        const fill = rail.current.querySelector('.lb-fill');
        // Where the page must be for each look to fill the screen: the intro first, then the four looks.
        const stops = ({ start, end }) => [0, ...looks.map((look) => Math.min(look.offsetLeft, end - start))].map((x) => start + x);
        const nearest = (trigger, y) => stops(trigger).reduce((best, stop) => (Math.abs(stop - y) < Math.abs(best - y) ? stop : best));
        const showHour = (self) => {
          gsap.set(fill, { scaleX: self.progress });
          const here = stops(self).indexOf(nearest(self, self.scroll())) - 1; // -1: the intro
          buttons.forEach((button, i) => (i === here ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current')));
        };
        let travel = null;
        if (conditions.travel) {
          // The whole day moves left by exactly as much as you scroll: dragging can then move 1:1.
          const distance = () => track.current.scrollWidth - width();
          travel = gsap.to(track.current, {
            x: () => -distance(),
            ease: 'none',
            scrollTrigger: {
              trigger: pinned.current,
              pin: true,
              start: 'top top',
              end: () => `+=${distance()}`,
              scrub: 0.5,
              invalidateOnRefresh: true,
              onUpdate: (self) => showHour(self),
            },
          });
        }

        // Every look arrives the same way: the picture wipes open in the direction you walk, the giant
        // word rises, the words follow.
        looks.forEach((look, i) => {
          const at = (start) => (travel ? { trigger: look, containerAnimation: travel, start: `left ${start}` } : { trigger: look, start: `top ${start}` });
          const wipe = look.querySelector('.look-wipe');
          const word = look.querySelector('.look-rise-word');
          const rise = look.querySelectorAll('.look-rise');
          gsap.set(wipe, { clipPath: 'inset(0% 100% 0% 0%)' });
          gsap.set(word, { yPercent: 100, y: 0 });
          gsap.set(rise, { y: 30, opacity: 0 });
          // The first look is already on screen when the day travels: a trigger at the very top would not fire.
          const shown = i === 0 && travel;
          // No `once` on a timeline's trigger: it can crash ScrollTrigger (see brand/Rules.jsx).
          gsap
            .timeline(shown ? { delay: delay + 0.25 } : { scrollTrigger: at('80%') })
            .to(wipe, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'push' }, 0)
            .to(word, { yPercent: 0, duration: 1, ease: 'stride' }, 0.1)
            .to(rise, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: 'stride' }, 0.3);

          // Scroll: the word is far away and drifts against the travel, the pair is near and runs ahead.
          const drift = look.querySelector('.look-drift');
          const wordDrift = look.querySelector('.look-word');
          if (travel) {
            const pass = { trigger: look, containerAnimation: travel, start: 'left right', end: 'right left', scrub: true };
            gsap.fromTo(wordDrift, { x: () => -0.16 * width() }, { x: () => 0.16 * width(), ease: 'none', scrollTrigger: pass });
            gsap.fromTo(drift, { x: () => 0.07 * width() }, { x: () => -0.07 * width(), ease: 'none', scrollTrigger: pass });
          } else {
            const pass = { trigger: look, start: 'top bottom', end: 'bottom top', scrub: true };
            gsap.fromTo(wordDrift, { xPercent: 6 }, { xPercent: -10, ease: 'none', scrollTrigger: pass });
            gsap.fromTo(drift, { y: 50 }, { y: -50, ease: 'none', scrollTrigger: pass });
          }
        });

        if (!travel) return;
        const trigger = travel.scrollTrigger;
        showHour(trigger);
        const go = (e) => glideTo(stops(trigger)[buttons.indexOf(e.currentTarget) + 1], 1.2);
        buttons.forEach((button) => button.addEventListener('click', go));

        // Drag with a mouse: the day follows the pointer 1:1, a flick carries on, and it rests on a look.
        const el = track.current;
        let drag = null;
        let dragged = false;
        const down = (e) => {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          dragged = false;
          drag = { x: e.clientX, from: trigger.scroll(), last: e.clientX, time: e.timeStamp, speed: 0, id: e.pointerId };
        };
        const move = (e) => {
          if (!drag) return;
          const dx = e.clientX - drag.x;
          if (!dragged) {
            if (Math.abs(dx) < 6) return;
            dragged = true;
            el.setPointerCapture(drag.id);
            el.dataset.dragging = '';
          }
          drag.speed = (e.clientX - drag.last) / Math.max(1, e.timeStamp - drag.time);
          drag.last = e.clientX;
          drag.time = e.timeStamp;
          jumpTo(gsap.utils.clamp(trigger.start, trigger.end, drag.from - dx));
        };
        const up = () => {
          if (!drag) return;
          const { speed } = drag;
          drag = null;
          delete el.dataset.dragging;
          // A flick carries on a little (speed in px per ms, capped), never further than the next look.
          if (dragged) glideTo(nearest(trigger, trigger.scroll() - gsap.utils.clamp(-2.5, 2.5, speed) * 260), 0.9);
        };
        // A drag that ends on a link must not open it.
        const click = (e) => {
          if (!dragged) return;
          e.preventDefault();
          e.stopPropagation();
          dragged = false;
        };
        // Tab into a look that is off screen: bring it in.
        const focus = (e) => {
          const look = e.target.closest('.look');
          const box = look?.getBoundingClientRect();
          if (box && (box.left < -1 || box.right > width() + 1)) jumpTo(stops(trigger)[looks.indexOf(look) + 1]);
        };
        el.addEventListener('pointerdown', down);
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('click', click, true);
        el.addEventListener('focusin', focus);
        return () => {
          buttons.forEach((button) => button.removeEventListener('click', go));
          el.removeEventListener('pointerdown', down);
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up);
          el.removeEventListener('pointercancel', up);
          el.removeEventListener('click', click, true);
          el.removeEventListener('focusin', focus);
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root}>
      <title>Lookbook, KADAM</title>
      <main>
        <section ref={pinned} aria-label="A day in four looks" className="relative travel:h-svh travel:overflow-clip">
          <div ref={track} data-cursor="Drag" className="relative travel:flex travel:h-full travel:w-max data-dragging:select-none">
            <header className="lb-head on-rice relative flex flex-col bg-surface px-gutter pt-8 pb-16 md:pt-10 travel:h-full travel:w-[50vw] travel:shrink-0 travel:pb-[9svh]">
              <Link to="/" aria-label="KADAM, home" className="self-start" data-cursor="">
                <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
              </Link>
              <h1 className="mt-16 font-display text-display leading-none font-extrabold travel:mt-auto travel:text-[min(6.6vw,14svh)]">
                <span className="lb-line block overflow-clip pb-[0.06em]">
                  <span className="block">One day,</span>
                </span>
                <span className="lb-line -mt-[0.06em] block overflow-clip pb-[0.06em] text-mark">
                  <span className="block">four steps.</span>
                </span>
              </h1>
              <p className="lb-intro mt-6 max-w-[26rem] text-lead font-medium text-pretty">
                From the first chai to the last train. Every picture here is rendered from our own 3D shoes.
              </p>
              <p className="lb-intro mt-4 text-caption font-semibold text-soft">
                Scroll to walk through the day<span className="hidden pointer-fine:travel:inline">, or drag it</span>.
              </p>
            </header>
            {LOOKS.map((look, i) => (
              <Fragment key={look.id}>
                {/* Where the looks stand one below the other, each colour climbs in as stairs. */}
                <div className="travel:hidden">
                  <StairEdge from={i ? LOOKS[i - 1].surface : 'on-rice'} to={look.surface} />
                </div>
                <Look look={look} first={i === 0} />
              </Fragment>
            ))}
          </div>

          {/* The hours of the day: where you are, and a way to jump. Only where the day travels sideways. */}
          <nav ref={rail} data-bag-beside aria-label="Hours of the day" className="on-rice absolute top-8 right-gutter z-30 hidden bg-surface px-5 pt-3 pb-2 drop-shadow-lift travel:block md:top-10">
            <ul className="flex gap-5">
              {LOOKS.map(({ id, name, time }) => (
                <li key={id}>
                  <button type="button" className="group cursor-pointer text-left">
                    <span className="block text-body font-bold group-aria-[current=step]:text-mark">{name}</span>
                    <span className="block text-caption text-soft tabular-nums">{time}</span>
                  </button>
                </li>
              ))}
            </ul>
            <span className="mt-2 block h-0.5 bg-fg/15" aria-hidden="true">
              <span className="lb-fill block h-full origin-left scale-x-0 bg-mark" />
            </span>
          </nav>
        </section>
      </main>
      <Footer from="on-night" />
    </div>
  );
}
