import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { showStage, stage, useStage } from '../../three/canvas/stage.js';
import Button from '../../components/ui/Button.jsx';
import Sky from '../../components/effects/Sky.jsx';
import Logo from '../../components/brand/Logo.jsx';
import logo from '../../data/logo.json';
import HeroTitle from './HeroTitle.jsx';
import { addJump, addLanding, addWordChange, hideNextEndings } from './titleMotion.js';

// The direction the shoe faces on each stair, and how high it hops (in screen heights).
const TURNS = [-0.42, -0.12, 0.38];
const HOP = { wide: 0.2, phone: 0.13 };
const PHONE = '(max-aspect-ratio: 1/1)';

// One stair is --run wide and --rise tall. The shoe starts on the clay one.
const STAIRS = ['bg-rice', 'bg-clay', 'bg-indigo', 'bg-midnight'];

// Where the shoe stands at the start. `ground` is the top of the clay stair: --top in the section.
const START = { wide: { x: 0.205, ground: 0.64, scale: 1.12 }, phone: { x: 0.08, ground: 0.56, scale: 0.54 } };

// The sun stands behind the shoe. It sinks behind the stairs while the shoe climbs.
const SUN = { wide: { sunX: 0.7, sunY: 0.4, sunSize: 0.27 }, phone: { sunX: 0.6, sunY: 0.43, sunSize: 0.17 } };
const SUNSET = 0.36; // how far it sinks, in screen heights

export default function Hero() {
  const root = useRef(null);
  const landing = useRef(null);
  const sky = useRef({ evening: 0, ...SUN.wide });
  const ready = useStage((s) => s.ready);
  const supported = useStage((s) => s.supported);

  // Switch the 3D canvas on while this section is on screen.
  useEffect(() => {
    showStage(true);
    return () => showStage(false);
  }, []);

  useGSAP(
    () => {
      const layout = window.matchMedia(PHONE).matches ? 'phone' : 'wide';
      Object.assign(sky.current, { evening: 0, ...SUN[layout] });
      Object.assign(stage.shoe, START[layout], { rx: 0.05, ry: TURNS[0], rz: 0, lift: 0 });
      Object.assign(stage.light, { env: 0.8, key: 2.6, rim: 0, fill: 0.6 });
      Object.assign(stage, { scrolled: 0, travel: 0, dust: 1, glow: 0.35 });

      ScrollTrigger.create({ trigger: root.current, start: 'top bottom', end: 'bottom top', onToggle: (self) => showStage(self.isActive) });
      // The canvas is fixed, so once the section leaves, the shoe has to leave with it.
      gsap.fromTo(stage, { scrolled: 0 }, { scrolled: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: root.current, start: 'bottom bottom', end: 'bottom top', scrub: true } });

      gsap.matchMedia().add({ full: FULL_MOTION, phone: PHONE }, ({ conditions }) => {
        if (!conditions.full) return;
        const sun = conditions.phone ? SUN.phone : SUN.wide;
        Object.assign(stage.shoe, conditions.phone ? START.phone : START.wide);
        Object.assign(sky.current, sun);
        gsap.from(stage, { dust: 0, duration: 2, delay: 0.8 + enterDelay() });
        gsap.from(sky.current, { sunY: 1.3, duration: 1.6, delay: enterDelay() });

        gsap.from('.stair', { yPercent: 100, duration: 1.1, stagger: 0.1, delay: enterDelay() });
        gsap.from('.hero-ui', { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.1, delay: 0.7 + enterDelay() });

        // The climb. The staircase slides past while the shoe hops, so it looks like the shoe travels.
        const climb = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
            invalidateOnRefresh: true,
            // Scrolling before the shoe has landed finishes the landing first.
            onUpdate: () => landing.current?.progress(1),
          },
        });
        const [first, second] = gsap.utils.toArray('.stair');
        const hop = conditions.phone ? HOP.phone : HOP.wide;
        hideNextEndings(root.current);
        const run = () => second.offsetLeft - first.offsetLeft;
        const rise = () => first.offsetTop - second.offsetTop;
        // fromTo everywhere: the start of each move is fixed, whatever the shoe was doing before.
        const move = (from, to, duration, ease, at) => climb.fromTo(stage.shoe, from, { ...to, duration, ease, immediateRender: false }, at);

        climb.to('.hero-foot', conditions.phone ? { yPercent: 100, duration: 0.3 } : { autoAlpha: 0, y: -30, duration: 0.2 }, 0);
        TURNS.slice(1).forEach((turn, i) => {
          const at = 0.12 + i * 1.1;
          climb.to('.stairs', { x: () => -run() * (i + 1), y: () => rise() * (i + 1), duration: 0.8, ease: 'push' }, at);
          move({ lift: 0 }, { lift: hop }, 0.4, 'power2.out', at);
          move({ lift: hop }, { lift: 0 }, 0.4, 'power2.in', at + 0.4);
          // Toe up while rising, toe down just before landing, flat on the ground.
          move({ rz: 0 }, { rz: 0.34 }, 0.28, 'sine.out', at);
          move({ rz: 0.34 }, { rz: -0.12 }, 0.36, 'sine.inOut', at + 0.28);
          move({ rz: -0.12 }, { rz: 0 }, 0.16, 'sine.out', at + 0.64);
          move({ ry: TURNS[i] }, { ry: turn }, 0.8, 'push', at);
          addJump(climb, root.current, at, 0.8);
          addWordChange(climb, root.current, i, at + 0.1, 0.7);
        });
        // Evening: the sky deepens and the light on the shoe turns low and warm.
        climb
          .fromTo(sky.current, { evening: 0, sunY: sun.sunY }, { evening: 1, sunY: sun.sunY + SUNSET, duration: 2.1, immediateRender: false }, 0)
          .fromTo(stage.light, { env: 0.8, key: 2.6, rim: 0 }, { env: 0.55, key: 1.9, rim: 5, duration: 2.1, immediateRender: false }, 0)
          .fromTo(stage, { travel: 0, glow: 0.35 }, { travel: 2, glow: 0.9, duration: 2.1, immediateRender: false }, 0)
          .to({}, { duration: 0.15 });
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
      className="on-saffron relative h-[300svh] bg-surface [--rise:18svh] [--run:45vw] [--start:48vw] [--top:64svh] motion-reduce:h-svh portrait:[--rise:11svh] portrait:[--run:69vw] portrait:[--start:24vw] portrait:[--top:56svh]"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <Sky state={sky} />
        <div className="relative px-gutter pt-8 md:pt-10 short:pt-4">
          <Link to="/" aria-label="KADAM, home" className="relative inline-block">
            <Logo drawing={logo.horizontal} className="w-36 md:w-44" data-home-logo />
          </Link>
          <HeroTitle />
        </div>

        <div className="stairs absolute inset-0" aria-hidden="true">
          {STAIRS.map((colour, i) => (
            // Each stair runs far below the screen, because the staircase moves down during the climb.
            <div key={colour} className={`stair absolute h-[200svh] w-[calc(var(--run)+1px)] ${colour}`} style={{ left: `calc(var(--start) + var(--run) * ${i - 1})`, top: `calc(var(--top) - var(--rise) * ${i - 1})` }} />
          ))}
          {/* The last stair goes on, so the climb never ends in empty space. */}
          <div className="stair absolute h-[200svh] w-[100vw] bg-midnight" style={{ left: 'calc(var(--start) + var(--run) * 3)', top: 'calc(var(--top) - var(--rise) * 2)' }} />
          <div className="stair absolute h-[200svh] w-[100vw] bg-rice" style={{ left: 'calc(var(--start) - var(--run) - 100vw + 1px)', top: 'calc(var(--top) + var(--rise))' }} />
        </div>

        {/* Paper-like film grain on the sky and the stairs. The shoe stays clean. */}
        <div className="grain absolute inset-0" aria-hidden="true" />

        {!supported && <img src="/products/kesar.webp" width="900" height="518" alt="" className="absolute right-[6%] bottom-[35%] w-[44%] portrait:bottom-[43%] portrait:w-[86%]" />}

        <div className="hero-foot absolute bottom-0 left-0 z-20 px-gutter pb-8 landscape:bottom-[3svh] landscape:w-[48vw] landscape:pb-10 short:bottom-0 short:pb-3 portrait:w-full portrait:bg-rice portrait:pt-8">
          <p className="hero-ui max-w-md text-lead font-medium short:text-caption">Light on the foot, steady on the road. Scroll to take the first step.</p>
          <div className="hero-ui mt-7 short:mt-3 portrait:mt-5">
            <Button to="/brand">Meet the brand</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
