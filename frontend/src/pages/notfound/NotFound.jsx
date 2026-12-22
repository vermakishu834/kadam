// Every unknown address ends here. One stair is missing: the logo's step mark walks up, misses it,
// falls and climbs back. Put the stair back (a real button) and the mark reaches the top.
// Scroll: within the first 140px the headline's two words step apart and the ground tape runs.
// Easing and durations are the motion tokens; only the sideways part of a hop is linear ('none').
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import logo from '../../data/logo.json';

const STAIRS = [1, 2, 3, 4, 5]; // heights, in units of --u
const GAP = 2; // the missing one
const WAIT = 1; // the stair the mark waits on, just before the gap
const MARK = 'M0 18V12H8V6H16V0H24V18Z'; // the logo's step
const HOP = 0.3; // seconds in the air

export default function NotFound() {
  const root = useRef(null);
  const at = useRef(WAIT); // the stair the mark is heading for
  const walk = useRef(null); // its running timeline
  const [fixed, setFixed] = useState(false);

  // Where the mark stands on stair i: x along the track, y up from the ground.
  const spot = useCallback((i, onGround = false) => {
    const stair = root.current.querySelectorAll('.nf-stair')[i];
    const walker = root.current.querySelector('.nf-walker');
    return { x: stair.offsetLeft + (stair.offsetWidth - walker.offsetWidth) / 2, y: onGround ? 0 : -stair.offsetHeight };
  }, []);

  const stand = useCallback(() => {
    walk.current?.kill();
    walk.current = null;
    const { x, y } = spot(at.current);
    gsap.set('.nf-walker', { x, autoAlpha: 1 });
    gsap.set('.nf-lift', { y });
    gsap.set('.nf-body', { scaleY: 1, rotation: 0 });
  }, [spot]);

  // Adds one hop to a timeline. x and y live on two elements, so the path is an arc.
  // Only `to` tweens: a new walk can start from wherever the mark is.
  const hop = useCallback(
    (timeline, i, from, onGround = false) => {
      const walker = root.current.querySelector('.nf-walker');
      const to = spot(i, onGround);
      const peak = Math.min(from, to.y) - walker.offsetWidth * 0.7;
      // Sideways speed is constant in a real jump, so x takes no ease. Up slows down, down speeds up.
      timeline
        .to('.nf-walker', { x: to.x, duration: HOP, ease: 'none' })
        .to('.nf-lift', { y: peak, duration: HOP / 2, ease: 'stride' }, '<')
        .to('.nf-lift', { y: to.y, duration: HOP / 2, ease: 'exit' }, `<${HOP / 2}`)
        .to('.nf-body', { scaleY: 0.78, duration: 0.15, ease: 'stride' })
        .to('.nf-body', { scaleY: 1, duration: 0.3, ease: 'spring' });
      return to.y;
    },
    [spot],
  );

  const { contextSafe } = useGSAP(
    () => {
      const delay = enterDelay();
      const media = gsap.matchMedia();
      media.add({ full: FULL_MOTION, reduced: REDUCED, mouse: '(hover: hover) and (pointer: fine)' }, ({ conditions }) => {
        if (conditions.reduced) {
          stand();
          gsap.fromTo('.nf-rise', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        gsap.fromTo('.nf-word > span', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1, stagger: 0.1, delay });
        gsap.fromTo('.nf-rise', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, delay: delay + 0.3 });
        gsap.fromTo('.nf-climb', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, stagger: 0.06, delay: delay + 0.15, clearProps: 'clipPath' });

        // The scene: land on the first stair, climb one, miss the next, climb back.
        // If reduced motion was switched after the stair was put back, the mark just stays on top.
        if (at.current !== WAIT) stand();
        if (at.current === WAIT) {
          const first = spot(0);
          gsap.set('.nf-walker', { x: first.x, autoAlpha: 0 });
          gsap.set('.nf-lift', { y: first.y - 120 });
          gsap.set('.nf-body', { scaleY: 1, rotation: 0, transformOrigin: '50% 100%' });
          const scene = gsap.timeline({ delay: delay + 0.6 });
          walk.current = scene;
          scene.to('.nf-walker', { autoAlpha: 1, duration: 0.15 }).to('.nf-lift', { y: first.y, duration: 0.3, ease: 'exit' }, '<');
          let y = hop(scene, WAIT, first.y);
          scene.to({}, { duration: 0.3 }); // looks ahead
          y = hop(scene, GAP, y, true);
          scene
            .to('.nf-body', { rotation: -22, duration: 0.15, ease: 'stride' })
            .to('.nf-body', { rotation: 14, duration: 0.15, ease: 'push' })
            .to('.nf-body', { rotation: 0, duration: 0.3, ease: 'spring' })
            .to({}, { duration: 0.3 });
          hop(scene, WAIT, y);
        }

        // Scroll: the words step apart and the ground runs, all inside the first 140px, while
        // the headline is still on screen. Smaller on phones.
        const wide = window.matchMedia('(min-width: 768px)').matches;
        const scrub = () => ({ trigger: '.nf-scene', start: 'top top', end: '+=140', scrub: 0.3 });
        gsap.fromTo('.nf-word-a', { yPercent: 0 }, { yPercent: wide ? -16 : -18, ease: 'none', scrollTrigger: scrub() });
        gsap.fromTo('.nf-word-b', { yPercent: 0 }, { yPercent: wide ? 20 : 22, ease: 'none', scrollTrigger: scrub() });
        gsap.fromTo('.nf-tape', { xPercent: 0 }, { xPercent: wide ? -14 : -10, ease: 'none', scrollTrigger: scrub() });

        if (!conditions.mouse) return; // no pointer effects on touch screens
        // A stair gives way under the pointer and springs back, like the seams between sections.
        const press = (event) => {
          const step = event.currentTarget.querySelector('.nf-press');
          if (gsap.isTweening(step)) return;
          gsap.timeline().to(step, { scaleY: 0.93, duration: 0.15, ease: 'stride' }).to(step, { scaleY: 1, duration: 0.6, ease: 'spring' });
        };
        const solid = gsap.utils.toArray('.nf-stair', root.current).filter((s) => s.querySelector('.nf-press'));
        solid.forEach((s) => s.addEventListener('pointerenter', press));
        return () => solid.forEach((s) => s.removeEventListener('pointerenter', press));
      });
    },
    { scope: root },
  );

  // A resize never cuts a walk short: it finishes, then the mark is measured into place again.
  useEffect(() => {
    const again = () => {
      if (walk.current && walk.current.progress() < 1) walk.current.eventCallback('onComplete', stand);
      else stand();
    };
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [stand]);

  const toggle = contextSafe(() => {
    const next = !fixed;
    setFixed(next);
    const quiet = window.matchMedia(REDUCED).matches;
    const full = { clipPath: 'inset(0% 0 0 0)' };
    const none = { clipPath: 'inset(100% 0 0 0)' };
    if (quiet) {
      at.current = next ? STAIRS.length - 1 : WAIT;
      gsap.set('.nf-fill', next ? full : none);
      gsap.fromTo(['.nf-fill', '.nf-walker'], { opacity: 0 }, { opacity: 1, duration: 0.15 });
      stand();
      return;
    }
    walk.current?.kill();
    gsap.set('.nf-body', { rotation: 0, scaleY: 1 });
    gsap.to('.nf-walker', { autoAlpha: 1, duration: 0.15 });
    gsap.to('.nf-fill', { ...(next ? full : none), duration: 0.3, ease: next ? 'spring' : 'exit', delay: next ? 0 : 0.15, overwrite: true });
    const timeline = gsap.timeline({ delay: next ? 0.15 : 0 });
    walk.current = timeline;
    let y = Number(gsap.getProperty(root.current.querySelector('.nf-lift'), 'y'));
    if (next) {
      for (let i = GAP; i < STAIRS.length; i++) y = hop(timeline, i, y);
      at.current = STAIRS.length - 1;
    } else {
      hop(timeline, WAIT, y); // one long leap back over the gap
      at.current = WAIT;
    }
  });

  // Mouse only: the missing stair peeks up a little before you click.
  const peek = contextSafe((event, on) => {
    if (fixed || event.pointerType !== 'mouse' || window.matchMedia(REDUCED).matches) return;
    gsap.to('.nf-fill', { clipPath: `inset(${on ? 82 : 100}% 0 0 0)`, duration: 0.15, overwrite: true });
  });

  return (
    <div ref={root}>
      <title>Not found, KADAM</title>
      <meta name="robots" content="noindex" />
      <main>
        {/* One screen: the words take what they need, the staircase takes the rest. On a phone held
            sideways they stand side by side. */}
        <section className="nf-scene on-saffron flex min-h-svh flex-col overflow-clip bg-surface px-gutter pt-6 pb-4 md:pt-8 short:grid short:grid-cols-2 short:gap-x-8 short:pt-4">
          <div>
            <Link to="/" aria-label="KADAM, home" className="inline-block">
              <Logo drawing={logo.horizontal} className="w-32 md:w-44 short:w-28" />
            </Link>

            <h1 className="mt-[clamp(1rem,5svh,3rem)] font-display text-[length:min(var(--text-display),16.5vw,24svh)] leading-[0.9] font-extrabold short:text-[length:17svh]">
              <span className="nf-word nf-word-a inline-block overflow-clip pb-[0.08em] align-bottom">
                <span className="block">Wrong</span>
              </span>{' '}
              <span className="nf-word nf-word-b inline-block overflow-clip pb-[0.08em] align-bottom">
                <span className="block">step.</span>
              </span>
            </h1>
            <p className="nf-rise mt-[clamp(1rem,3.5svh,2rem)] max-w-xl text-lead">This address leads nowhere. Take another step.</p>
            <div className="nf-rise mt-[clamp(0.5rem,2.5svh,1.5rem)] flex flex-wrap items-center gap-x-8 gap-y-2">
              <Button to="/shop">Go to the shop</Button>
              <Button to="/" quiet>
                Back home
              </Button>
            </div>
          </div>

          {/* The staircase. Each stair: place (layout) > entrance > press > colour.
              The mark: walker (x) > lift (y) > body (squash and wobble). */}
          <div className="flex flex-1 flex-col justify-end pt-12">
            <div className="relative mb-11 max-h-96 min-h-24 flex-1 border-b-2 border-fg">
              <div className="absolute inset-0 flex items-end">
                {STAIRS.map((height, i) => (
                  <div key={height} className="nf-stair relative flex-1" style={{ height: `${(height / STAIRS.length) * 100}%` }}>
                    {i === GAP ? (
                      <>
                        <div aria-hidden="true" className="size-full border-2 border-b-0 border-dashed border-fg">
                          <div className="nf-fill size-full bg-fg" style={{ clipPath: 'inset(100% 0 0 0)' }} />
                        </div>
                        {/* Covers the whole slot, with its words under the ground line. */}
                        <button
                          type="button"
                          onClick={toggle}
                          onPointerEnter={(e) => peek(e, true)}
                          onPointerLeave={(e) => peek(e, false)}
                          className="nf-rise absolute inset-x-0 top-0 -bottom-11 flex cursor-pointer items-end justify-center pb-3 text-caption font-bold whitespace-nowrap"
                        >
                          <span className="underline underline-offset-4">{fixed ? 'Take it out' : 'Put it back'}</span>
                        </button>
                      </>
                    ) : (
                      <div aria-hidden="true" className="nf-climb size-full">
                        <div className="nf-press size-full origin-bottom bg-fg" />
                      </div>
                    )}
                  </div>
                ))}
                <div aria-hidden="true" className="nf-walker pointer-events-none invisible absolute bottom-0 left-0 w-10 md:w-16 short:w-10">
                  <div className="nf-lift">
                    <svg viewBox="-1 -1 26 20" className="nf-body block w-full origin-bottom fill-rice stroke-midnight" strokeWidth="1.5">
                      <path d={MARK} />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
            <p role="status" className="sr-only">
              {fixed ? 'The missing step is back.' : ''}
            </p>
            <div aria-hidden="true" className="-mx-gutter mt-2 overflow-clip short:mx-0">
              <div className="nf-tape h-4 w-[140%] bg-[repeating-linear-gradient(90deg,var(--color-midnight)_0_1px,transparent_1px_12px)] opacity-50 [mask-image:linear-gradient(to_bottom,black_50%,transparent)] will-change-transform" />
            </div>
          </div>
        </section>
      </main>
      <Footer from="on-saffron" />
    </div>
  );
}
