// The page of one shoe. It opens out of its card in the shop (app/cardFlight.js). A picture holds the
// place of the 3D shoe until that is ready; then the real one takes over with a full turn.
// Scrolling moves the camera close to the fabric while the description lights up word by word.
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, SplitText, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay, transition } from '../../motion/pageTransition.js';
import { CAMERA, centred, dressShoe, prepareStage, readyFor, stage, useStage } from '../../three/canvas/stage.js';
import Button from '../../components/ui/Button.jsx';
import Logo from '../../components/brand/Logo.jsx';
import Footer from '../../components/layout/Footer.jsx';
import { PRODUCTS, findProduct, picture, rupees, sideHeight } from '../../data/catalogue.js';
import { useLive, useLiveProduct } from '../../stores/live.js';
import logo from '../../data/logo.json';
import { MORNING, STAND } from '../../three/canvas/poses.js';
import NextShoe from './NextShoe.jsx';
import ArButton from './ArButton.jsx';
import Heart from './Heart.jsx';
import { FACING, PHONE, layoutNow, shoeBox } from './place.js';

// The viewer comes with the 3D shoe, so its drag code downloads only then.
const Viewer = lazy(() => import('./Viewer.jsx'));
// The size panel brings Motion with it, so it downloads when the visitor reaches for its button.
const loadPanel = () => import('./SizePanel.jsx');
const SizePanel = lazy(loadPanel);

const BLOCK = { 'on-saffron': 'bg-clay', 'on-clay': 'bg-rice', 'on-indigo': 'bg-saffron', 'on-night': 'bg-indigo' };
// Close to the fabric, while the description is read.
const CLOSE = {
  wide: { ...CAMERA, turn: 0.42, tilt: 0.2, distance: 3.5, x: 0.2 },
  phone: { ...CAMERA, turn: 0.42, tilt: 0.2, distance: 6, y: 0.17 },
};

export default function Product() {
  const { slug } = useParams();
  const product = findProduct(slug);
  return product ? <ProductPage key={slug} product={product} /> : <Unknown />;
}

function Unknown() {
  return (
    <main className="on-rice flex min-h-svh flex-col items-start justify-center gap-8 bg-surface px-gutter">
      <title>Shoe not found, KADAM</title>
      <h1 className="max-w-[12ch] font-display text-headline font-extrabold">We have no shoe with that name.</h1>
      <Button to="/shop">See all shoes</Button>
    </main>
  );
}

function ProductPage({ product }) {
  const { slug, name, hindi, type, surface, regionColours } = product;
  // Today's price and line from the server (stores/live.js). The description is split into words for
  // its scroll animation, so it keeps the text the page opened with.
  const { line, price } = useLiveProduct(product);
  const [description] = useState(() => useLive.getState().bySlug?.[slug]?.description ?? product.description);
  const root = useRef(null);
  const photo = useRef(null);
  const ready = useStage(readyFor(type)); // this page's shoe type, not the one before
  const supported = useStage((s) => s.supported);
  const [flown] = useState(() => transition.flight === 'open'); // the picture is already in its place
  const [panel, setPanel] = useState(false);
  const [panelWanted, setPanelWanted] = useState(false);
  const next = PRODUCTS[(PRODUCTS.indexOf(product) + 1) % PRODUCTS.length];

  // Take over the 3D shoe. A layout effect, so that leaving is finished before the next page begins.
  useLayoutEffect(() => {
    dressShoe(regionColours, type);
    Object.assign(stage, { scrolled: 0, travel: 0, dust: 0.7, glow: 0.35, follow: window.matchMedia(REDUCED).matches ? 0 : 1, spin: 0, hop: 0 });
    Object.assign(stage.camera, CAMERA);
    Object.assign(stage.light, MORNING, { seek: 0 });
    Object.assign(stage.shoe, STAND[layoutNow()], { rx: 0, ry: 0, rz: 0, lift: 0 });
    Object.assign(stage.view, { turn: 0, tilt: 0, zoom: 1 });
    stage.panel = 0;
    stage.letters.on = 0;
    useStage.setState({ active: true });
    // Straight to this address: first the words and the picture, then the heavy 3D scene.
    const wait = setTimeout(prepareStage, useStage.getState().wanted ? 0 : 1200);
    return () => {
      clearTimeout(wait);
      useStage.setState({ active: false });
      dressShoe(null);
      Object.assign(stage, { spin: 0, hop: 0, follow: 1 });
      gsap.killTweensOf(stage.view);
      gsap.killTweensOf(stage, 'panel');
      stage.panel = 0;
      Object.assign(stage.view, { turn: 0, tilt: 0, zoom: 1 });
    };
  }, [regionColours, type]);

  // The shoe steps aside while the size panel is open.
  useGSAP(() => {
    gsap.to(stage, { panel: panel ? 1 : 0, duration: window.matchMedia(REDUCED).matches ? 0 : panel ? 0.8 : 0.5, ease: 'push', overwrite: true });
  }, [panel]);

  // Fetch the panel's code in a quiet moment, so the first tap does not wait for it.
  useLayoutEffect(() => {
    const later = setTimeout(() => (window.requestIdleCallback ?? setTimeout)(loadPanel), 4000);
    return () => clearTimeout(later);
  }, []);

  const reach = () => {
    loadPanel();
    setPanelWanted(true);
  };

  // The picture lies exactly where the 3D shoe stands.
  useLayoutEffect(() => {
    const place = () => {
      const { left, top, width, height } = shoeBox(type);
      Object.assign(photo.current.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [type]);

  // Scroll: from the whole shoe to its fabric.
  useGSAP(
    () => {
      const trigger = root.current;
      ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onToggle: ({ isActive }) => useStage.setState({ active: isActive }) });
      gsap.fromTo(stage, { scrolled: 0 }, { scrolled: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger, start: 'bottom bottom', end: 'bottom top', scrub: true } });

      gsap.matchMedia().add({ full: FULL_MOTION, phone: PHONE }, ({ conditions }) => {
        const layout = conditions.phone ? 'phone' : 'wide';
        Object.assign(stage.shoe, STAND[layout]);
        if (!conditions.full) return;

        const delay = enterDelay();
        gsap.from('.show-letter', { yPercent: 120, duration: 0.8, stagger: 0.05, delay });
        gsap.from('.show-text', { y: 30, opacity: 0, duration: 0.8, stagger: 0.07, delay: delay + 0.25 });
        // The giant word waits for its font, or it would jump when the font arrives.
        const giant = gsap.from('.show-giant', { xPercent: 14, autoAlpha: 0, duration: 1.2, delay, paused: true });
        document.fonts.load('800 1em "Anek"', hindi).then(() => giant.play());
        gsap.from('.show-block', { yPercent: 101, duration: 0.7, delay: flown ? 0.1 : delay });
        if (!flown) gsap.from(photo.current.firstElementChild, { xPercent: 40, opacity: 0, rotation: 10, duration: 0.9, delay: delay + 0.1 });

        const { words } = SplitText.create('.closer-words', { type: 'words', aria: 'none' });
        gsap.set(words, { opacity: 0.18 });
        gsap.set('.closer-text', { opacity: 0, y: 60 });
        const stand = { x: STAND[layout].x, ground: STAND[layout].ground, scale: STAND[layout].scale };
        const move = { ease: 'push', duration: 1, immediateRender: false };
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
          // Opacity keeps the name for screen readers; visibility takes the buttons out of the Tab order.
          .to('.show-words', { y: -90, opacity: 0, duration: 0.35 }, 0)
          .set('.show-price, [data-above-drag]', { visibility: 'hidden' }, 0.35)
          .to('.show-slide', { yPercent: 101, duration: 0.6, ease: 'push' }, 0.05)
          .to('.show-drift', { xPercent: -22, duration: 2.3 }, 0)
          // The shoe goes to the middle of the 3D world, and the camera flies up to it.
          .fromTo(stage.shoe, stand, { x: 0, ground: centred(1), scale: 1, ...move }, 0.05)
          // Without 3D the picture does the same, more simply.
          .to(photo.current.firstElementChild, { scale: supported ? 1 : 1.2, duration: 1, ease: 'push' }, 0.05)
          .fromTo(stage.camera, { ...CAMERA }, { ...CLOSE[layout], ...move }, 0.05)
          .fromTo(stage.camera, { turn: CLOSE[layout].turn }, { turn: CLOSE[layout].turn + 0.35, duration: 1.25, immediateRender: false }, 1.05)
          .to('.closer-text', { opacity: 1, y: 0, duration: 0.3, ease: 'stride' }, 0.75)
          .to(words, { opacity: 1, stagger: 0.05, duration: 0.1 }, 0.95)
          .set({}, {}, 2.3);
      });
    },
    { scope: root },
  );

  // The 3D shoe is ready: it takes the place of the picture and shows itself from all sides.
  useGSAP(
    () => {
      if (!ready) return;
      const show = () => gsap.set(photo.current, { autoAlpha: 0 });
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        gsap
          .timeline({ delay: (flown ? 0.25 : 1) + enterDelay() })
          .add(show, 0)
          .fromTo(stage.shoe, { ry: 0 }, { ry: FACING, duration: 1.6, ease: 'push' }, 0)
          .fromTo(stage, { spin: 0 }, { spin: -Math.PI * 2, duration: 1.6, ease: 'push' }, 0)
          .set(stage, { spin: 0 })
          .fromTo(stage, { hop: 0 }, { hop: 0.07, duration: 0.5, ease: 'power2.out' }, 0.3)
          .to(stage, { hop: 0, duration: 0.45, ease: 'power2.in' }, 0.85);
      });
      mm.add(REDUCED, () => {
        stage.shoe.ry = FACING;
        gsap.delayedCall(0.4, show);
      });
    },
    { dependencies: [ready] },
  );

  return (
    <>
      <title>{`${name}, KADAM`}</title>
      <main>
        <section ref={root} className={`${surface} relative h-[320svh] motion-reduce:h-auto`}>
          <div className="sticky -top-px h-[calc(100svh+2px)] overflow-hidden bg-surface">
            <div className="show-drift absolute inset-x-0 top-[25svh] flex justify-center landscape:top-[8svh] landscape:justify-end" aria-hidden="true">
              <span lang="hi" className="show-giant font-display text-[min(38vw,34svh)] leading-none font-extrabold whitespace-nowrap landscape:text-[min(29vw,62svh)]">
                {/* Decoration, so it is drawn by CSS: the contrast rules are for text that must be read. */}
                <span data-word={hindi} className="block opacity-10 before:content-[attr(data-word)]" />
              </span>
            </div>
            <div className="show-slide absolute top-[62svh] right-0 bottom-0 left-[8vw] landscape:top-[76svh] landscape:left-[42vw]">
              <div className={`show-block size-full ${BLOCK[surface]}`} />
            </div>
            {/* Above the 3D canvas (z-10), so it covers the first frames of the 3D shoe. It lets taps
                through to the buttons it may overlap on tall phones. */}
            <div ref={photo} className="pointer-events-none absolute z-20">
              <img data-shoe-picture src={picture(slug)} width="900" height={sideHeight(type)} alt={`${name} shoe, side view`} className="size-full object-contain" />
            </div>

            {/* z-10: the name block fades out while moving up over the header, and must not take its clicks. */}
            <header className="relative z-10 flex items-center justify-between px-gutter pt-8 md:pt-10 short:pt-4">
              <Link to="/" aria-label="KADAM, home" className="inline-block">
                <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
              </Link>
              <Button to="/shop" quiet data-bag-beside>
                All shoes
              </Button>
            </header>
            <div className="show-words relative px-gutter pt-[3svh] landscape:pt-[9svh] short:pt-[2svh]">
              <h1 className="overflow-hidden pb-[0.08em] font-display text-scene-display leading-[0.95] font-extrabold text-mark" aria-label={name}>
                {[...name].map((letter, i) => (
                  <span key={i} className="show-letter inline-block" aria-hidden="true">
                    {letter}
                  </span>
                ))}
              </h1>
              <p className="show-text max-w-[19rem] text-lead text-balance font-medium short:text-caption">{line}</p>
              <div className="show-text show-price mt-4 flex flex-wrap items-center gap-x-6 short:mt-1">
                <p className="font-display text-title font-extrabold">{rupees(price)}</p>
                <Heart slug={slug} />
              </div>
              <div data-above-drag className="show-text mt-6 flex flex-wrap items-center gap-x-8 gap-y-1 max-sm:gap-x-4 short:mt-2 short:gap-x-6">
                <Button onPointerEnter={reach} onFocus={reach} onClick={() => (reach(), setPanel(true))} aria-haspopup="dialog" className="max-sm:text-caption short:text-caption">
                  Choose your size
                </Button>
                <ArButton slug={slug} name={name} />
                <Button to={`/customize/${slug}`} quiet className="max-sm:text-caption short:text-caption">
                  Make it yours
                </Button>
              </div>
            </div>

            <div className="closer-text pointer-events-none absolute inset-x-0 bottom-[7svh] px-gutter landscape:top-0 landscape:right-auto landscape:bottom-0 motion-safe:landscape:flex landscape:w-[46vw] landscape:items-center motion-reduce:hidden">
              <p className="closer-words font-display text-title leading-snug font-bold text-balance landscape:text-[min(3vw,7.5svh)]">{description}</p>
            </div>
          </div>
          {/* A second pinned layer, in front of the 3D canvas (z-10): the viewer's markers, cards and buttons. */}
          <div className="pointer-events-none sticky -top-px z-20 -mt-[calc(100svh+2px)] h-[calc(100svh+2px)] overflow-hidden">
            {supported && ready && (
              <Suspense fallback={null}>
                <Viewer type={type} surface={surface} section={root} colours={regionColours} />
              </Suspense>
            )}
          </div>
          {/* With reduced motion nothing is pinned, so the description follows below. */}
          <p className="hidden bg-surface px-gutter py-section font-display text-headline font-extrabold text-balance motion-reduce:block">{description}</p>
        </section>
        {panelWanted && (
          <Suspense fallback={null}>
            <SizePanel open={panel} product={product} onClose={() => setPanel(false)} />
          </Suspense>
        )}
        <NextShoe product={next} from={surface} />
      </main>
      <Footer from={next.surface} />
    </>
  );
}
