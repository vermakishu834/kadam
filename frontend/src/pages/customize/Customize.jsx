// The customizer (/customize/kesar). One live shoe is cut by a seam the visitor drags: the shoe as we
// made it on the left, theirs on the right. The seam cuts everything it crosses: the page colour, the
// logo, the names and the 3D shoe itself (two colourings in one shader, see regionMaterial.js).
// Scrolling turns the shoe once around while the seam stays where it is.
// The design lives in the address (?c=, see data/design.js), so the address is the share link.
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { CAMERA, dressShoe, prepareStage, readyFor, stage, useStage } from '../../three/canvas/stage.js';
import { MORNING } from '../../three/canvas/poses.js';
import { findProduct, picture, sideHeight } from '../../data/catalogue.js';
import { partsOf, readDesign, writeDesign } from '../../data/design.js';
import { fitPose, shoeBox } from '../product/place.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import logo from '../../data/logo.json';
import Dock from './Dock.jsx';

const loadPanel = () => import('../product/SizePanel.jsx');
const SizePanel = lazy(loadPanel);

const REST = -0.32; // the shoe turns a little towards the visitor when it rests
const EDGE = 0.04; // the seam stops this far from the sides of the screen
const STEP = { small: 0.02, big: 0.1 }; // arrow keys, with Shift
const clamp = (x) => Math.min(1 - EDGE, Math.max(EDGE, x));

export default function Customize() {
  const { slug = 'kesar' } = useParams();
  const product = findProduct(slug);
  return product ? <CustomizePage key={slug} product={product} /> : <Unknown />;
}

function Unknown() {
  return (
    <main className="on-rice flex min-h-svh flex-col items-start justify-center gap-8 bg-surface px-gutter">
      <title>Shoe not found, KADAM</title>
      <h1 className="max-w-[12ch] font-display text-headline font-extrabold">We have no shoe with that name to change.</h1>
      <Button to="/shop">See all shoes</Button>
    </main>
  );
}

// The words at the top of one side. The left side shows the shoe as made, the right side yours.
// `still`: a copy that is only measured, so it takes no part in the motion.
function Names({ title, line, hint, mark, still }) {
  const motion = (name) => (still ? '' : name);
  return (
    <div className={motion('cz-names')}>
      <p className="overflow-hidden pb-[0.06em] font-display text-scene-headline leading-none font-extrabold">
        <span className={`${motion('cz-name')} block ${mark ? 'text-mark' : 'text-fg'}`}>{title}</span>
      </p>
      <p className={`${motion('cz-line')} mt-2 max-w-[16rem] text-caption font-semibold text-balance md:text-body`}>
        {line}
        {/* Only true when scrolling does turn the shoe. */}
        {hint && <span className="motion-reduce:hidden"> {hint}</span>}
      </p>
    </div>
  );
}

function CustomizePage({ product }) {
  const { slug, name, type, regionColours, surface } = product;
  const parts = partsOf(product);
  const [query, setQuery] = useSearchParams();
  const [colours, setColours] = useState(() => readDesign(product, query.get('c')));
  const [part, setPart] = useState(0);
  const [panel, setPanel] = useState(false);
  const [panelWanted, setPanelWanted] = useState(false);
  const ready = useStage(readyFor(type));
  const supported = useStage((s) => s.supported);
  const code = writeDesign(product, colours);

  const root = useRef(null);
  const field = useRef(null); // the left side's colour, cut off at the seam
  const fieldInner = useRef(null); // its content, held still while the field moves
  const rail = useRef(null); // the line and its handle
  const handle = useRef(null);
  const area = useRef(null); // where the shoe stands, above the dock
  const names = useRef(null);
  const dock = useRef(null);
  const photo = useRef(null);
  const seam = useRef({ x: 0.5 });

  // Everything the seam cuts moves with transforms only: no layout, no repaint of the page.
  const paint = () => {
    const { x } = seam.current;
    stage.seam = x;
    field.current.style.transform = `translateX(${(x - 1) * 100}%)`;
    fieldInner.current.style.transform = `translateX(${(1 - x) * 100}%)`;
    rail.current.style.transform = `translateX(${(x - 1) * 100}%)`;
    handle.current.setAttribute('aria-valuenow', Math.round(x * 100));
  };

  // The shoe as large as fits between the names and the dock; its picture lies on the same spot.
  const place = () => {
    // On wide screens the words sit at the sides, so the shoe may rise beside the small lines and
    // only stays below the big names. On narrow screens the words span the width.
    const wide = window.innerWidth > window.innerHeight;
    const top = (wide ? names.current.querySelector('p') : names.current).getBoundingClientRect().bottom + 12;
    const bottom = window.innerHeight - dock.current.offsetHeight - 28;
    const width = document.documentElement.clientWidth * (wide ? 0.7 : 0.92);
    const pose = fitPose(type, { top, bottom, width });
    Object.assign(stage.shoe, pose);
    const box = shoeBox(type, pose);
    Object.assign(photo.current.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  };

  // Take over the 3D shoe. A layout effect, so that leaving is finished before the next page begins.
  useLayoutEffect(() => {
    stage.yours = colours;
    dressShoe(regionColours, type);
    Object.assign(stage, { scrolled: 0, travel: 0, dust: 0.45, glow: 0.3, follow: 0.4, spin: 0, hop: 0, panel: 0 });
    Object.assign(stage.camera, CAMERA);
    Object.assign(stage.light, MORNING, { seek: 0 });
    Object.assign(stage.shoe, { rx: 0, ry: REST, rz: 0, lift: 0 });
    Object.assign(stage.view, { turn: 0, tilt: 0, zoom: 1 });
    stage.letters.on = 0;
    stage.highlight = null;
    paint();
    place();
    window.addEventListener('resize', place);
    useStage.setState({ active: true });
    const wait = setTimeout(prepareStage, useStage.getState().wanted ? 0 : 500);
    return () => {
      clearTimeout(wait);
      window.removeEventListener('resize', place);
      useStage.setState({ active: false });
      gsap.killTweensOf([seam.current, stage, stage.shoe]);
      Object.assign(stage, { seam: null, yours: null, highlight: null, spin: 0, follow: 1, panel: 0 });
      stage.shoe.ry = 0;
      dressShoe(null);
    };
  }, []);

  // The design is the address: Copy link copies it, Back and Forward keep it.
  useLayoutEffect(() => {
    stage.yours = colours;
    if (code !== query.get('c')) setQuery(code ? { c: code } : {}, { replace: true, preventScrollReset: true });
  }, [colours]);

  // The shoe steps aside while the size panel is open.
  useGSAP(() => {
    gsap.to(stage, { panel: panel ? 1 : 0, duration: window.matchMedia(REDUCED).matches ? 0 : panel ? 0.8 : 0.5, ease: 'push', overwrite: true });
  }, [panel]);

  // Drag anywhere above the dock to move the seam; a click without dragging picks the part under it.
  const press = useRef(null);
  const hover = useRef({ frame: 0, part: null });
  const light = (id) => {
    if (stage.highlight !== id) stage.highlight = id;
  };
  const partAt = (e) => {
    const i = stage.pick?.(e.clientX, e.clientY);
    return i === null || i === undefined ? null : i;
  };
  const moveSeamTo = (clientX) => {
    gsap.killTweensOf(seam.current);
    seam.current.x = clamp(clientX / document.documentElement.clientWidth);
    paint();
  };
  const onPointerDown = (e) => {
    if (e.button !== 0 || press.current) return; // one finger at a time
    const onHandle = Boolean(e.target.closest('[data-handle]'));
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: onHandle };
    if (onHandle) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const p = press.current;
    if (p && p.id === e.pointerId) {
      const dx = e.clientX - p.x;
      if (!p.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - p.y)) {
        p.dragging = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        light(null);
      }
      if (p.dragging) moveSeamTo(e.clientX);
      return;
    }
    // A mouse pointing at the shoe lights up the part it would pick. Once per frame at most.
    if (e.pointerType !== 'mouse' || !ready) return;
    cancelAnimationFrame(hover.current.frame);
    const { clientX, clientY } = e;
    hover.current.frame = requestAnimationFrame(() => {
      const i = partAt({ clientX, clientY });
      hover.current.part = i;
      light(i === null ? null : parts[i].id);
    });
  };
  const onPointerUp = (e) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    if (p.dragging || !ready) return;
    const i = partAt(e);
    if (i === null) return;
    setPart(i);
    // A finger has no hover: a short flash shows which part was picked.
    if (e.pointerType !== 'mouse') {
      light(parts[i].id);
      gsap.delayedCall(0.6, () => light(null));
    }
  };
  const onPointerLeave = () => {
    cancelAnimationFrame(hover.current.frame);
    if (!press.current) light(null);
  };
  // The handle is a slider for the keyboard. Keys move it at once: no animation for repeated keys.
  const onKeyDown = (e) => {
    const step = e.shiftKey ? STEP.big : STEP.small;
    const to = { ArrowLeft: seam.current.x - step, ArrowRight: seam.current.x + step, ArrowDown: seam.current.x - step, ArrowUp: seam.current.x + step, Home: 0, End: 1, PageDown: seam.current.x - STEP.big, PageUp: seam.current.x + STEP.big }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    gsap.killTweensOf(seam.current);
    seam.current.x = clamp(to);
    paint();
  };

  // Entrance and scroll.
  useGSAP(
    () => {
      const trigger = root.current;
      ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onToggle: ({ isActive }) => useStage.setState({ active: isActive }) });
      gsap.fromTo(stage, { scrolled: 0 }, { scrolled: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger, start: 'bottom bottom', end: 'bottom top', scrub: true } });

      gsap.matchMedia().add(FULL_MOTION, () => {
        const delay = enterDelay();
        // The seam starts at the right edge, so the whole page is the shoe as made, then opens your half.
        seam.current.x = 1 - EDGE;
        paint();
        gsap
          .timeline({ delay })
          .from('.cz-name', { yPercent: 110, duration: 0.8, ease: 'stride', stagger: 0.12 }, 0)
          .from('.cz-line', { y: 20, opacity: 0, duration: 0.6, ease: 'stride', stagger: 0.12 }, 0.2)
          .from(dock.current, { yPercent: 100, duration: 0.7, ease: 'stride' }, 0.1)
          // A left-over transform would make the row, not the dock, hold the "Saved." card: clear it.
          .from('.cz-dock-row', { y: 24, opacity: 0, duration: 0.5, ease: 'stride', stagger: 0.06, clearProps: 'transform' }, 0.35)
          .from(photo.current.firstElementChild, { xPercent: 12, opacity: 0, duration: 0.9, ease: 'stride' }, 0.1)
          .to(seam.current, { x: 0.5, duration: 1.2, ease: 'push', onUpdate: paint }, 0.45)
          .from('.cz-pop', { scale: 0.6, opacity: 0, duration: 0.5, ease: 'spring' }, 1.3);

        // Scrolling turns the shoe once around; the names drift up a little slower than the page.
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
          .fromTo(stage.shoe, { ry: REST }, { ry: REST + Math.PI * 2, duration: 1, immediateRender: false }, 0)
          .fromTo('.cz-names', { y: 0 }, { y: -36, duration: 1, immediateRender: false }, 0);
      });
    },
    { scope: root },
  );

  // The 3D shoe is ready: it replaces its picture, turns towards the visitor, and its parts light
  // up one after another, so the visitor sees what can be changed.
  useGSAP(
    () => {
      if (!ready) return;
      const show = () => gsap.set(photo.current, { autoAlpha: 0 });
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        const tour = gsap.timeline({ delay: 0.3 + enterDelay() }).add(show, 0).fromTo(stage, { spin: -REST }, { spin: 0, duration: 1, ease: 'push' }, 0);
        parts.forEach(({ id }, i) => tour.call(() => !press.current && light(id), null, 0.9 + i * 0.16));
        tour.call(() => light(null), null, 0.9 + parts.length * 0.16);
      });
      mm.add(REDUCED, () => gsap.delayedCall(0.3, show));
    },
    { dependencies: [ready] },
  );

  const choose = (hex) => setColours((now) => ({ ...now, [parts[part].id]: hex }));
  const startOver = () => setColours({ ...regionColours });
  const reach = () => {
    loadPanel();
    setPanelWanted(true);
  };

  return (
    <>
      <title>{`Make your own ${name}, KADAM`}</title>
      <main>
        <section ref={root} className="on-rice relative h-[260svh] motion-reduce:h-auto">
          {/* First pinned layer, behind the 3D canvas: the two sides of the page. */}
          <div className="sticky -top-px h-[calc(100svh+2px)] overflow-hidden bg-surface" aria-hidden="true">
            {/* The rice side also has its logo, so the seam recolours the logo as it passes. */}
            <div className="px-gutter pt-8 md:pt-10 short:pt-4">
              <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
            </div>
            <div className="absolute top-0 right-0 px-gutter pt-[calc(5.5rem+3svh)] text-right md:pt-[calc(6.5rem+3svh)] short:pt-16 [&_p]:ml-auto">
              <Names title="Yours" line="Drag the line to compare." hint={supported ? 'Scroll to turn it.' : null} mark />
            </div>
            <div ref={field} className={`${surface} absolute inset-0 overflow-hidden bg-surface will-change-transform`}>
              <div ref={fieldInner} className="absolute inset-0 will-change-transform">
                <div className="px-gutter pt-8 md:pt-10 short:pt-4">
                  <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
                </div>
                <div className="absolute top-0 left-0 px-gutter pt-[calc(5.5rem+3svh)] md:pt-[calc(6.5rem+3svh)] short:pt-16">
                  <Names title={name} line="As we made it." />
                </div>
              </div>
            </div>
          </div>

          {/* Second pinned layer, in front of the canvas: seam, picture, dock. */}
          <div className="pointer-events-none sticky -top-px z-20 -mt-[calc(100svh+2px)] flex h-[calc(100svh+2px)] flex-col overflow-hidden">
            <h1 className="sr-only">Make your own {name}</h1>
            <Link to="/" aria-label="KADAM, home" className="pointer-events-auto z-10 absolute top-8 left-gutter h-10 w-36 md:top-10 md:w-44 short:top-4" />
            <div ref={names} className="invisible px-gutter pt-[calc(5.5rem+3svh)] md:pt-[calc(6.5rem+3svh)] short:pt-16" aria-hidden="true">
              <Names title="Yours" line="Drag the line to compare." hint="Scroll to turn it." still />
            </div>
            <div
              ref={area}
              className="pointer-events-auto absolute inset-x-0 top-0 touch-pan-y select-none"
              style={{ bottom: 'var(--dock, 0px)' }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (press.current = null)}
              onPointerLeave={onPointerLeave}
            >
              <div ref={photo} className="pointer-events-none absolute">
                <img src={picture(slug)} width="900" height={sideHeight(type)} alt={`${name}, side view`} className="size-full object-contain" />
              </div>
              {!supported && <p className="absolute inset-x-0 bottom-4 px-gutter text-center text-caption font-semibold">This browser cannot draw the 3D shoe. Your colours still go into the link and the bag.</p>}
              <div ref={rail} className="pointer-events-none absolute inset-0 will-change-transform">
                <div className="absolute inset-y-0 right-0 w-[3px] translate-x-1/2 bg-midnight" />
                <div
                  ref={handle}
                  data-handle
                  data-cursor="Drag"
                  role="slider"
                  tabIndex={0}
                  aria-label="Compare the shoe as made (left) with yours (right)"
                  aria-valuemin={Math.round(EDGE * 100)}
                  aria-valuemax={Math.round((1 - EDGE) * 100)}
                  aria-valuenow={50}
                  aria-valuetext="Seam position"
                  onKeyDown={onKeyDown}
                  className="group pointer-events-auto absolute top-1/2 right-0 size-14 translate-x-1/2 -translate-y-1/2 cursor-grab touch-none outline-offset-4 focus-visible:outline-3 focus-visible:outline-current active:cursor-grabbing"
                >
                  {/* Three layers, one motion each: position (Tailwind), entrance (GSAP), hover and press (CSS). */}
                  <span className="cz-pop block size-full">
                    <span className="stepped grid size-full place-items-center bg-midnight text-rice transition-transform duration-300 ease-spring [--notch:8px] group-hover:scale-105 group-active:scale-95 group-active:duration-150">
                      <svg viewBox="0 0 24 12" className="w-7" aria-hidden="true">
                        <path d="M0 6 6 0v4h4v4H6v4zM24 6l-6-6v4h-4v4h4v4z" fill="currentColor" />
                      </svg>
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div ref={dock} className="pointer-events-auto mt-auto">
              <Dock
                product={product}
                parts={parts}
                part={part}
                onPart={setPart}
                colours={colours}
                onColour={choose}
                onPreview={(hex) => (stage.yours = hex ? { ...colours, [parts[part].id]: hex } : colours)}
                onLight={light}
                onStartOver={startOver}
                code={code}
                onBag={() => (reach(), setPanel(true))}
                onReach={reach}
                onResize={(height) => {
                  area.current.style.setProperty('--dock', `${height}px`);
                  place();
                }}
              />
            </div>
          </div>
        </section>
        {panelWanted && (
          <Suspense fallback={null}>
            <SizePanel open={panel} product={product} design={code} onClose={() => setPanel(false)} />
          </Suspense>
        )}
      </main>
      <Footer from="on-rice" />
    </>
  );
}
