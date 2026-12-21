// Everything that stays while pages change: smooth scroll, the cursor and the page transition.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigation, useNavigationType, useOutlet } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, REDUCED } from '../motion/gsap.js';
import { transition } from '../motion/pageTransition.js';
import { jumpTo, lockScroll, startSmoothScroll, unlockScroll } from '../motion/scroll.js';
import { useStage } from '../three/canvas/stage.js';
import Cursor from '../components/cursor/Cursor.jsx';
import ServerWake from '../components/ui/ServerWake.jsx';
import BagChip from '../components/ui/BagChip.jsx';
import { warmUp as wakeServer } from '../lib/wake.js';
import Loader from '../components/loader/Loader.jsx';
import Logo from '../components/brand/Logo.jsx';
import logo from '../data/logo.json';
import { coverPage, finishClosing, finishOpening, openCard, planFlight, positionOfCard } from './cardFlight.js';

// Three.js is large, so it only downloads when a page asks for 3D.
const SceneCanvas = lazy(() => import('../three/canvas/SceneCanvas.jsx'));

// Left edge of each column. They overlap by 1px so no seam shows.
const COLUMNS = ['left-0', 'left-1/4', 'left-1/2', 'left-3/4'];
const isReduced = () => window.matchMedia(REDUCED).matches;

// While frozen, keeps showing the last thing it was given. Without this the old page would vanish
// the moment the address changes, before the curtain has covered it.
function Frozen({ frozen, children }) {
  const kept = useRef(children);
  if (!frozen) kept.current = children;
  return kept.current;
}

export default function Shell() {
  const location = useLocation();
  const navigation = useNavigation();
  const type = useNavigationType();
  const outlet = useOutlet();
  const has3D = useStage((s) => s.supported && s.wanted);

  // The page on screen. It stays here until the curtain has covered it, then the new one replaces it.
  const [shown, setShown] = useState({ path: location.pathname, key: location.key });
  const [covered, setCovered] = useState(false);
  // The intro plays only when the visit starts on the home page. Meanwhile the page is not mounted,
  // so its own entrance begins exactly when the loader opens.
  const [intro, setIntro] = useState(location.pathname === '/' ? 'loading' : 'done');
  const curtain = useRef(null);
  const ghost = useRef(null);
  const flight = useRef(null); // set while a shoe travels between its card and its page
  const page = useRef(null);
  const positions = useRef(new Map());
  const first = useRef(true);

  // While the next page downloads, navigation.location is where we are heading.
  const leaving = (navigation.location ?? location).pathname !== shown.path;

  useEffect(startSmoothScroll, []);
  useEffect(() => {
    // Text changes size when the real font arrives, so measure scroll positions again.
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }, []);

  // 1 Cover the old page, and 3 open on the new one.
  useGSAP(
    (_, contextSafe) => {
      const columns = curtain.current.children;
      const mark = curtain.current.querySelector('svg');
      if (first.current) {
        first.current = false;
        return;
      }
      if (leaving) {
        lockScroll();
        const done = contextSafe(() => setCovered(true));
        if (isReduced()) {
          gsap.to(page.current, { opacity: 0, duration: 0.2, overwrite: true, onComplete: done });
          return;
        }
        flight.current = planFlight(shown.path, (navigation.location ?? location).pathname);
        transition.flight = flight.current?.kind ?? null;
        if (flight.current) {
          (flight.current.kind === 'open' ? openCard : coverPage)(ghost.current, flight.current, done);
          return;
        }
        gsap.set(curtain.current, { autoAlpha: 1 });
        // Steps climb from left to right, like the K.
        gsap.to('[data-column]', { yPercent: 0, duration: 0.5, stagger: 0.07, ease: 'push', overwrite: true });
        gsap.fromTo(mark, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.35, delay: 0.4, ease: 'steps(4)', overwrite: true, onComplete: done });
        return;
      }

      ScrollTrigger.refresh();
      // Back and forward return to where the visitor was; a new visit starts at the top.
      // Set after the refresh, because measuring can move the page.
      const closing = flight.current?.kind === 'close';
      jumpTo((type === 'POP' && positions.current.get(shown.key)) || (closing && positionOfCard(flight.current)) || 0);
      if (type !== 'POP' && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
      transition.covered = false;
      unlockScroll();
      if (isReduced()) {
        gsap.to(page.current, { opacity: 1, duration: 0.3, overwrite: true, clearProps: 'opacity' });
        return;
      }
      if (flight.current) {
        if (closing) finishClosing(ghost.current, flight.current);
        else finishOpening(ghost.current);
        flight.current = null;
        requestAnimationFrame(() => (transition.flight = null)); // the new page has read it by now
        return;
      }
      gsap.to(mark, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.25, ease: 'steps(4)', overwrite: true });
      gsap.to('[data-column]', {
        yPercent: -101,
        duration: 0.6,
        stagger: 0.07,
        delay: 0.1,
        ease: 'push',
        overwrite: true,
        onComplete: () => {
          gsap.set(columns, { clearProps: 'all' });
          gsap.set('[data-column]', { yPercent: 101 });
          gsap.set(curtain.current, { autoAlpha: 0 });
        },
      });
    },
    { dependencies: [leaving], scope: curtain },
  );

  // 2 Behind the curtain: swap the page. Scroll first, because the new page measures itself.
  useEffect(() => {
    if (!covered) return;
    if (!leaving) {
      setCovered(false); // the visitor went back before the curtain closed
      return;
    }
    if (location.pathname === shown.path) return; // still downloading
    positions.current.set(shown.key, window.scrollY);
    jumpTo(0);
    transition.covered = true;
    setShown({ path: location.pathname, key: location.key });
    setCovered(false);
    // Keyboard and screen reader users start at the top of the new page.
    page.current.focus({ preventScroll: true });
  }, [covered, leaving, location, shown]);

  // A filter changes the address but not the page: keep the new key, so Back finds its scroll position.
  useEffect(() => {
    if (location.pathname === shown.path && location.key !== shown.key) setShown({ path: location.pathname, key: location.key });
  }, [location, shown]);

  // Knock on the free server once, so it is awake by the time a page needs it (lib/wake.js).
  useEffect(() => {
    wakeServer();
  }, []);

  return (
    <>
      <div ref={page} tabIndex={-1} className="outline-none">
        {intro !== 'loading' && (
          <Frozen key={shown.path} frozen={location.pathname !== shown.path}>
            {outlet}
          </Frozen>
        )}
      </div>
      {has3D && (
        <Suspense fallback={null}>
          <SceneCanvas />
        </Suspense>
      )}
      <div ref={curtain} className="on-indigo pointer-events-none invisible fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
        {COLUMNS.map((left) => (
          <div key={left} data-column className={`absolute inset-y-0 w-[calc(25%+1px)] bg-surface ${left}`} />
        ))}
        <div className="absolute inset-0 grid place-items-center">
          <Logo drawing={logo.symbol} className="size-24 text-mark md:size-32" />
        </div>
      </div>
      {/* Grows out of a card, or shrinks into it: see cardFlight.js. It takes the clicks meanwhile. */}
      <div ref={ghost} className="invisible fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
        <div />
        <div className="absolute top-0 left-0 origin-top-left">
          <img alt="" className="side absolute inset-0 size-full object-contain" />
          <img alt="" className="pose absolute inset-0 size-full object-contain" />
        </div>
      </div>
      {intro !== 'done' && (
        <Loader
          open={intro === 'opening'}
          onFull={() => {
            transition.covered = true;
            setIntro('opening');
          }}
          onDone={() => setIntro('done')}
        />
      )}
      <BagChip path={shown.path} hidden={intro !== 'done'} />
      <ServerWake />
      <Cursor />
    </>
  );
}
