import { useRef } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { CAMERA, readyFor, stage, useStage } from '../../three/canvas/stage.js';
import Button from '../../components/ui/Button.jsx';
import Sky from '../../components/effects/Sky.jsx';
import Logo from '../../components/brand/Logo.jsx';
import logo from '../../data/logo.json';
import { DAYLIGHT, START, SUN, TURNS } from './climb.js';
import HeroTitle from './HeroTitle.jsx';
import { addLanding } from './titleMotion.js';

const PHONE = '(max-aspect-ratio: 1/1)';

// One stair is --run wide and --rise tall. The shoe starts on the clay one.
const STAIRS = ['bg-rice', 'bg-clay', 'bg-indigo', 'bg-midnight'];

// The entrance is here. What happens on scroll is in climb.js.
export default function Hero({ landing, sky }) {
  const root = useRef(null);
  const ready = useStage(readyFor('sneaker'));
  const supported = useStage((s) => s.supported);

  useGSAP(
    () => {
      const layout = window.matchMedia(PHONE).matches ? 'phone' : 'wide';
      Object.assign(sky.current, { evening: 0, hidden: false, ...SUN[layout] });
      Object.assign(stage.shoe, START[layout], { rx: 0.05, ry: TURNS[0], rz: 0, lift: 0 });
      Object.assign(stage.light, DAYLIGHT, { seek: 0 });
      stage.letters.on = 0;
      Object.assign(stage.camera, CAMERA);
      Object.assign(stage, { scrolled: 0, travel: 0, dust: 1, glow: 0.35 });

      gsap.matchMedia().add({ full: FULL_MOTION, phone: PHONE }, ({ conditions }) => {
        if (!conditions.full) return;
        // Turning the phone changes the layout.
        Object.assign(stage.shoe, conditions.phone ? START.phone : START.wide);
        Object.assign(sky.current, conditions.phone ? SUN.phone : SUN.wide);
        gsap.from(stage, { dust: 0, duration: 2, delay: 0.8 + enterDelay() });
        gsap.from(sky.current, { sunY: 1.3, duration: 1.6, delay: enterDelay() });
        gsap.from('.stair', { yPercent: 100, duration: 1.1, stagger: 0.1, delay: enterDelay() });
        gsap.from('.hero-ui', { y: 24, opacity: 0, duration: 0.9, stagger: 0.1, delay: 0.7 + enterDelay() });
      });
    },
    { scope: root },
  );

  // The shoe drops onto its stair as soon as it has loaded.
  useGSAP(
    () => {
      if (!ready) return;
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        if (window.scrollY > 40) return; // coming back to the middle of the page
        landing.current = gsap
          .timeline({ delay: enterDelay() })
          .fromTo(stage.shoe, { lift: 0.95, rz: 0.5, ry: -1.5 }, { lift: 0, duration: 0.75, ease: 'power2.in' }, 0)
          .to(stage.shoe, { rz: -0.1, ry: TURNS[0], duration: 0.75, ease: 'sine.inOut' }, 0)
          .to(stage.shoe, { lift: 0.05, duration: 0.16, ease: 'power2.out' }, 0.75)
          .to(stage.shoe, { lift: 0, duration: 0.16, ease: 'power2.in' }, 0.91)
          .to(stage.shoe, { rz: 0, duration: 0.3, ease: 'sine.out' }, 0.75);
        addLanding(landing.current, root.current, 0.73, 0.6);
      });
      mm.add(REDUCED, () => {
        stage.follow = 0;
        return () => (stage.follow = 1);
      });
    },
    { dependencies: [ready] },
  );

  return (
    <section
      ref={root}
      className="hero on-saffron relative h-full overflow-hidden bg-surface [--rise:18svh] [--run:45vw] [--start:48vw] [--top:64svh] portrait:[--rise:11svh] portrait:[--run:69vw] portrait:[--start:24vw] portrait:[--top:56svh]"
    >
      <Sky state={sky} />
      <div className="relative px-gutter pt-8 md:pt-10 short:pt-4">
        <Link to="/" aria-label="KADAM, home" className="relative inline-block">
          <Logo drawing={logo.horizontal} className="w-36 md:w-44" data-home-logo />
        </Link>
        <HeroTitle />
      </div>

      <div className="stairs pointer-events-none absolute inset-0" aria-hidden="true">
        {STAIRS.map((colour, i) => (
          // Each stair runs far below the screen, because the staircase moves down during the climb.
          <div key={colour} className={`stair absolute h-[200svh] w-[calc(var(--run)+1px)] ${colour}`} style={{ left: `calc(var(--start) + var(--run) * ${i - 1})`, top: `calc(var(--top) - var(--rise) * ${i - 1})` }} />
        ))}
        {/* The last stair goes on, so the climb never ends in empty space. */}
        <div className="stair absolute h-[200svh] w-[100vw] bg-midnight" style={{ left: 'calc(var(--start) + var(--run) * 3)', top: 'calc(var(--top) - var(--rise) * 2)' }} />
        <div className="stair absolute h-[200svh] w-[100vw] bg-rice" style={{ left: 'calc(var(--start) - var(--run) - 100vw + 1px)', top: 'calc(var(--top) + var(--rise))' }} />
      </div>

      {/* Paper-like film grain on the sky and the stairs. The shoe stays clean. */}
      <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />

      {!supported && <img src="/products/kesar-side.webp" width="900" height="518" alt="" className="absolute right-[6%] bottom-[35%] w-[44%] portrait:bottom-[43%] portrait:w-[86%]" />}

      <div className="hero-foot absolute bottom-0 left-0 z-20 px-gutter pb-8 landscape:bottom-[3svh] landscape:w-[48vw] landscape:pb-10 short:bottom-0 short:pb-3 portrait:w-full portrait:bg-rice portrait:pt-8">
        <p className="hero-ui max-w-md text-lead font-medium short:text-caption">Light on the foot, steady on the road. Scroll to take the first step.</p>
        <div className="hero-ui mt-7 flex items-center gap-8 short:mt-3 portrait:mt-5">
          <Button to="/shop">See the shoes</Button>
          <Button to="/brand" quiet>
            The brand
          </Button>
        </div>
      </div>
    </section>
  );
}
