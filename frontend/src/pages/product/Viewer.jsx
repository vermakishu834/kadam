// The 360° viewer on a product page. A drag turns the shoe and it keeps turning after the release
// (inertia). Buttons fly it to fixed views and zoom in or out; a small dial shows where it points.
// It only adds to the shoe: everything here lives in `stage.view`, which nothing else moves.
import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { Draggable } from '../../motion/drag.js';
import { stage } from '../../three/canvas/stage.js';
import { FACING } from './place.js';
import Hotspots, { SPOTS } from './Hotspots.jsx';

// Each view is a turn (around the shoe, 0 = outer side) and a tilt (up shows the top).
const VIEWS = [
  { name: 'Side', turn: 0, tilt: 0 },
  { name: 'Toe', turn: -1.2, tilt: 0.12 },
  { name: 'Heel', turn: 1.95, tilt: 0.12 },
  { name: 'Top', turn: -0.15, tilt: 1.1 },
  { name: 'Sole', turn: 0.25, tilt: -1.2 },
];
const ZOOMS = [1, 1.18, 1.35];
const PER_PIXEL = 0.009; // radians per pixel of drag: about 700 pixels for a full turn
const TILT = 1.25; // the furthest the shoe tilts, up or down
const LIFT = 0.6; // up and down is slower than sideways: a little tilt shows a lot
const KEY_TURN = Math.PI / 8;
const PANEL = { 'on-saffron': 'on-indigo', 'on-clay': 'on-indigo', 'on-indigo': 'on-night', 'on-night': 'on-saffron' };
const TAU = Math.PI * 2;

// The same angle, moved by whole turns so the shoe takes the short way there.
const nearest = (target, from) => target + TAU * Math.round((from - target) / TAU);
const degrees = (radians) => Math.round(((((radians * 180) / Math.PI) % 360) + 360) % 360);

export default function Viewer({ type, surface, section, colours }) {
  const root = useRef(null);
  const area = useRef(null);
  const panel = useRef(null);
  const [zoom, setZoom] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [spot, setSpot] = useState(null); // the open marker on the shoe

  // On tall screens the words above the shoe can reach lower than the drag area's top (long lines,
  // small phones). The drag area then starts under their buttons, so those stay tappable.
  // offsetTop ignores transforms, so the words leaving with the scroll change nothing.
  useLayoutEffect(() => {
    const el = area.current;
    const words = document.querySelector('[data-above-drag]');
    if (!el || !words) return undefined;
    const fit = () => {
      el.style.removeProperty('top');
      if (window.innerWidth > window.innerHeight) return;
      let bottom = words.offsetHeight;
      for (let node = words; node && getComputedStyle(node).position !== 'sticky'; node = node.offsetParent) bottom += node.offsetTop;
      el.style.top = `${Math.max(el.offsetTop, bottom + 8)}px`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(words);
    window.addEventListener('resize', fit);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  const { contextSafe } = useGSAP(
    () => {
      const view = stage.view;
      const reduced = window.matchMedia(REDUCED).matches;
      const fine = window.matchMedia('(pointer: fine)').matches;
      const follow = reduced ? 0 : 1;

      // Draggable moves this invisible element; its position becomes the turn and tilt of the shoe.
      const proxy = document.createElement('div');
      const sync = function () {
        view.turn = this.x * PER_PIXEL;
        view.tilt = this.y * PER_PIXEL * LIFT;
      };
      const [drag] = Draggable.create(proxy, {
        trigger: area.current,
        type: fine ? 'x,y' : 'x', // on a phone a vertical swipe must still scroll the page
        inertia: !reduced,
        cursor: 'inherit', // the round "Drag" label replaces the arrow
        activeCursor: 'inherit',
        bounds: { minX: -1e6, maxX: 1e6, minY: -TILT / PER_PIXEL / LIFT, maxY: TILT / PER_PIXEL / LIFT },
        onPress() {
          gsap.killTweensOf(view, 'turn,tilt');
          gsap.set(proxy, { x: view.turn / PER_PIXEL, y: view.tilt / PER_PIXEL / LIFT });
          this.update();
          gsap.to(stage, { follow: 0, duration: 0.3, overwrite: true });
          setChosen(null);
        },
        onDrag: sync,
        onThrowUpdate: sync,
        onRelease() {
          if (!this.isThrowing) gsap.to(stage, { follow, duration: 0.6, overwrite: true });
        },
        onThrowComplete: () => gsap.to(stage, { follow, duration: 0.6, overwrite: true }),
      });

      // The dial and the number: written straight into the page on every frame, never through React.
      const needle = panel.current.querySelector('.view-needle');
      const number = panel.current.querySelector('.view-number');
      let shown = null;
      const read = () => {
        const angle = degrees(stage.shoe.ry + stage.spin + view.turn);
        if (angle === shown) return;
        shown = angle;
        number.textContent = `${angle}°`;
        gsap.set(needle, { rotation: -angle });
        area.current.setAttribute('aria-valuenow', angle);
        area.current.setAttribute('aria-valuetext', `Turned ${angle} degrees from the side`);
      };
      gsap.ticker.add(read);

      gsap.matchMedia().add(FULL_MOTION, () => {
        // Entrance: the panel climbs in, then its buttons, one step after the other.
        gsap.from('.view-rise', { yPercent: 60, autoAlpha: 0, duration: 0.6, ease: 'stride', delay: 1.1 });
        gsap.from('.view-step', { y: 16, opacity: 0, duration: 0.5, stagger: 0.06, ease: 'stride', delay: 1.3 });
        gsap.from('.spot-pop', { scale: 0, duration: 0.6, stagger: 0.08, ease: 'spring', delay: 1.7 });
        gsap.to('.spot-layer', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: section.current, start: 'top top', end: () => `+=${window.innerHeight * 0.15}`, scrub: 0.3 } });
        // Scroll: once the camera flies in, the panel steps aside.
        gsap.to('.view-scroll', {
          yPercent: 70,
          autoAlpha: 0,
          ease: 'none',
          scrollTrigger: { trigger: section.current, start: 'top top', end: () => `+=${window.innerHeight * 0.3}`, scrub: 0.4 },
        });
      });
      // The close-up has its own framing: zoom goes back to normal there.
      ScrollTrigger.create({
        trigger: section.current,
        start: () => `top+=${window.innerHeight * 0.2} top`,
        onEnter: () => {
          gsap.to(view, { zoom: 1, duration: 0.6, ease: 'push', overwrite: 'auto' });
          setZoom(0);
          setSpot(null);
        },
      });

      return () => {
        gsap.ticker.remove(read);
        drag.kill();
      };
    },
    { scope: root },
  );

  const duration = () => (window.matchMedia(REDUCED).matches ? 0 : 1);

  // Turns the shoe to a view (turn 0 = the outer side), the short way round.
  const fly = contextSafe(({ turn, tilt }) => {
    const view = stage.view;
    gsap.to(view, { turn: nearest(turn - FACING, view.turn), tilt, duration: duration(), ease: 'push', overwrite: 'auto' });
  });

  const choose = (index) => {
    fly(VIEWS[index]);
    setChosen(index);
  };

  const openSpot = (index) => {
    setSpot(index);
    if (index === null) return;
    fly(SPOTS[type][index]);
    setChosen(null);
  };

  const zoomTo = contextSafe((level) => {
    gsap.to(stage.view, { zoom: ZOOMS[level], duration: duration() * 0.6, ease: 'push', overwrite: 'auto' });
    setZoom(level);
  });

  // Arrow keys do what a drag does.
  const key = contextSafe((event) => {
    const view = stage.view;
    const moves = { ArrowLeft: [-KEY_TURN, 0], ArrowRight: [KEY_TURN, 0], ArrowUp: [0, 0.3], ArrowDown: [0, -0.3] };
    if (event.key === 'Home') return choose(0);
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const tilt = gsap.utils.clamp(-TILT, TILT, view.tilt + move[1]);
    gsap.to(view, { turn: view.turn + move[0], tilt, duration: duration() * 0.5, ease: 'push', overwrite: 'auto' });
    setChosen(null);
  });

  return (
    <div ref={root} className="contents">
      {/* Where a drag turns the shoe. Above the 3D canvas (z-10) and the picture (z-20). */}
      <div
        ref={area}
        role="slider"
        tabIndex={0}
        aria-label="Turn the shoe. Drag, or use the arrow keys."
        aria-valuemin={0}
        aria-valuemax={359}
        data-cursor="Drag"
        onKeyDown={key}
        onDoubleClick={() => zoomTo(zoom ? 0 : ZOOMS.length - 1)}
        className="pointer-events-auto absolute inset-x-0 top-[34svh] bottom-[24svh] z-30 outline-none select-none focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-current landscape:top-[18svh] landscape:bottom-[10svh] landscape:left-[38vw]"
      />

      <Hotspots type={type} open={spot} onOpen={openSpot} colours={colours} />

      <div className="view-scroll absolute inset-x-0 bottom-[3svh] z-30 px-gutter landscape:right-auto landscape:bottom-[6svh] short:bottom-[3svh]">
        <div ref={panel} className={`view-rise pointer-events-auto ${PANEL[surface]} stepped inline-block bg-surface p-4 pr-10 [--notch:10px] short:p-3 short:pr-8`}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div role="group" aria-label="Views" className="relative flex">
              {VIEWS.map(({ name }, i) => (
                <button key={name} type="button" aria-pressed={chosen === i} onClick={() => choose(i)} className="view-step group relative px-2.5 py-2 text-caption font-semibold short:py-1">
                  {/* The hover moves the inside, the entrance moves the button. */}
                  <span className="block transition-transform duration-300 ease-spring group-hover:-translate-y-0.5">{name}</span>
                  <span className={`absolute inset-x-2.5 bottom-0 h-1 origin-left bg-accent transition-transform duration-500 ease-push ${chosen === i ? 'scale-x-100' : 'scale-x-0'}`} />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Zoom out" disabled={!zoom} onClick={() => zoomTo(zoom - 1)} className="view-step group grid size-9 place-items-center bg-fg/10 font-display text-title leading-none font-bold disabled:opacity-40 short:size-8">
                <span className="block transition-transform duration-300 ease-spring group-enabled:group-hover:scale-125">-</span>
              </button>
              <button type="button" aria-label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => zoomTo(zoom + 1)} className="view-step group grid size-9 place-items-center bg-fg/10 font-display text-title leading-none font-bold disabled:opacity-40 short:size-8">
                <span className="block transition-transform duration-300 ease-spring group-enabled:group-hover:scale-125">+</span>
              </button>
              {/* Where the toe points, seen from above. */}
              <span className="view-step ml-2 flex items-center gap-2" aria-hidden="true">
                <span className="relative block size-7 border-2 border-current">
                  <span className="view-needle absolute inset-0 block">
                    <span className="absolute top-1/2 left-1/2 block h-0.5 w-1/2 -translate-y-1/2 bg-accent" />
                  </span>
                </span>
                <span className="view-number w-[4ch] text-caption font-semibold tabular-nums">0°</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
