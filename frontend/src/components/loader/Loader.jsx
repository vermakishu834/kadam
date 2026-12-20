// The intro on the home page. A staircase of saffron climbs the screen as the 3D shoe downloads.
// At 100% the saffron has become the sky of the hero, and the logo walks to its corner.
//
// The screen is drawn twice, night version below and day version on top. The staircase is only the
// clip-path of the top one, so the logo and the number change colour exactly along its edge.
import { useEffect, useRef } from 'react';
import { gsap, useGSAP, REDUCED } from '../../motion/gsap.js';
import { transition } from '../../motion/pageTransition.js';
import { showStage, stage, useStage } from '../../three/canvas/stage.js';
import AnimatedLogo from '../brand/AnimatedLogo.jsx';
import Logo from '../brand/Logo.jsx';
import logo from '../../data/logo.json';

const SEEN = 'kadam-intro';
const PATIENCE = 7; // seconds. After that the page opens anyway and the shoe follows when it can.
const { clamp } = gsap.utils;

function seenBefore() {
  try {
    return sessionStorage.getItem(SEEN) === '1';
  } catch {
    return false; // storage can be blocked
  }
}

// How much is really loaded, from 0 to 1.
function loaded() {
  const { ready, supported } = useStage.getState();
  return ready || !supported ? 1 : 0.06 + stage.loaded * 0.88;
}

// A staircase that rises from the right, as tall as the progress. Coordinates in percent.
function stairs(progress, columns) {
  if (progress >= 1) return 'none';
  const lag = 0.55; // how far the first column is behind the last
  const points = ['0% 100%'];
  for (let i = 0; i < columns; i++) {
    const wait = lag * (1 - i / (columns - 1));
    const top = 100 - 100 * clamp(0, 1, progress * (1 + lag) - wait);
    points.push(`${(i / columns) * 100}% ${top}%`, `${((i + 1) / columns) * 100}% ${top}%`);
  }
  return `polygon(${points.join(',')},100% 100%)`;
}

function Screen({ short, className }) {
  const size = 'w-[min(72vw,34rem,80svh)]';
  return (
    <>
      {/* Also written in index.html, so it is on screen before any script has run. Change both. */}
      <p data-tagline className="absolute top-0 left-0 px-gutter pt-8 font-display text-scene-headline font-extrabold md:pt-10">
        One step
        <br />
        becomes momentum.
      </p>
      <div className="absolute inset-0 grid place-items-center">
        {short ? <Logo drawing={logo.horizontal} className={`${size} ${className}`} data-intro-logo /> : <AnimatedLogo className={`${size} ${className}`} />}
      </div>
      <p className="absolute bottom-[3svh] left-0 overflow-hidden px-gutter font-display text-scene-display font-extrabold tabular-nums">
        <span data-count className="inline-block">
          0
        </span>
      </p>
    </>
  );
}

// open: the page is in place behind the loader. onFull: put it there. onDone: remove the loader.
export default function Loader({ open, onFull, onDone }) {
  const root = useRef(null);
  const short = useRef(seenBefore()).current; // the logo only draws itself on the first visit
  const day = useRef(null);

  useEffect(() => {
    showStage(true); // start downloading the 3D scene
    const still = window.matchMedia(REDUCED).matches;
    const columns = window.innerWidth < 768 ? 5 : 8;
    const shortest = short ? 0.6 : 1.7; // seconds
    const counters = root.current.querySelectorAll('[data-count]');
    const started = performance.now(); // real time, so a slow device never waits longer
    let progress = 0;

    const tick = (_, ms) => {
      const dt = Math.min(ms, 250) / 1000;
      const time = (performance.now() - started) / 1000;
      const real = time > PATIENCE ? 1 : loaded();
      const target = Math.min(real, time / shortest);
      progress += (target - progress) * (1 - Math.exp(-dt * 9));
      if (target >= 1 && progress > 0.985) progress = 1;
      if (!still) day.current.style.clipPath = stairs(progress, columns);
      for (const counter of counters) counter.textContent = Math.round(progress * 100);
      if (progress === 1) {
        gsap.ticker.remove(tick);
        onFull();
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  // The page is there: hand over to it.
  useGSAP(
    () => {
      if (!open) return;
      transition.covered = false;
      try {
        sessionStorage.setItem(SEEN, '1');
      } catch {
        // not important: the next visit plays the full intro again
      }
      if (window.matchMedia(REDUCED).matches) {
        gsap.to(root.current, { autoAlpha: 0, duration: 0.4, onComplete: onDone });
        return;
      }

      const mark = day.current.querySelector('svg');
      const home = document.querySelector('[data-home-logo]');
      const tl = gsap.timeline({ onComplete: onDone });
      tl.set('[data-night]', { autoAlpha: 0 }, 0)
        .to(day.current.querySelector('[data-count]'), { yPercent: 130, duration: 0.5, ease: 'exit' }, 0)
        .to(day.current.querySelector('[data-tagline]'), { yPercent: -110, duration: 0.4, ease: 'exit' }, 0)
        .to('[data-sky]', { opacity: 0, duration: 0.5, ease: 'none' }, 0.1);
      if (!home) return;
      // Flip by hand: measure both logos, then move and shrink one onto the other.
      const from = mark.getBoundingClientRect();
      const to = home.getBoundingClientRect();
      gsap.set(home, { visibility: 'hidden' });
      tl.to(mark, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, transformOrigin: '0 0', duration: 0.95, ease: 'push' }, 0.05)
        .set(home, { clearProps: 'visibility' });
    },
    { dependencies: [open], scope: root },
  );

  return (
    <div ref={root} className={`fixed inset-0 z-60 overflow-hidden ${open ? 'pointer-events-none' : ''}`}>
      <p role="status" className="sr-only">
        {open ? 'Loaded' : 'Loading KADAM'}
      </p>
      <div aria-hidden="true">
        <div data-night className="on-indigo absolute inset-0 bg-surface motion-reduce:hidden">
          <Screen short={short} className="[&_path:first-of-type]:text-mark [&_[data-symbol]]:text-mark" />
        </div>
        <div ref={day} className="on-saffron absolute inset-0 [clip-path:inset(100%_0_0_0)] motion-reduce:[clip-path:none]">
          <div data-sky className="absolute inset-0 bg-surface" />
          <Screen short={short} className="" />
        </div>
      </div>
    </div>
  );
}
