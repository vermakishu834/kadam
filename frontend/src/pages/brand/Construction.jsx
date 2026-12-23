import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import logo from '../../data/logo.json';

const [, , WIDTH, HEIGHT] = logo.horizontal.viewBox.split(' ').map(Number);

// The top edge of the K's arm: three steps, each 24 across and 18 up.
const STAIRS = 'M28 36H52V18H76V0H100';
const LANDINGS = [[40, 36], [64, 18], [88, 0]];
const ANGLES = [
  [112, 18, 34, 76.5], // under the arm, 3 in 4
  [56, 38.4, 110, 114], // the leg, 7 in 5
];

// The captions change behind a mask, never with a fade: half-faded words cannot be read.
const BELOW = 'inset(-10% 0% 110% 0%)';
const SHOWN = 'inset(-10% 0% -10% 0%)';
const ABOVE = 'inset(110% 0% -10% 0%)';

const FACTS = [
  ['Three equal steps', 'The arm of the K climbs three times. Each step goes 24 across and 18 up.'],
  ['Two angles', 'One follows the stairs. The other is the leg pushing off the ground.'],
  ['The name climbs too', 'The opening inside each A is a small staircase.'],
];

export default function Construction() {
  const root = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const stage = root.current.querySelector('.stage');
        const facts = gsap.utils.toArray('.fact');
        const kWidth = () => stage.offsetWidth * (100 / WIDTH);
        // Start close to the K, then pull back until the whole name fits.
        const close = () => Math.min((window.innerHeight * 0.44) / (stage.offsetWidth * (HEIGHT / WIDTH)), (window.innerWidth * 0.7) / kWidth());

        // Hidden starts are set here and animated with to(): invalidateOnRefresh makes a staggered
        // from() forget them, and everything would show at once.
        const letters = gsap.utils.toArray('.lockup path').slice(1);
        gsap.set('.stairs', { drawSVG: '0%' });
        gsap.set('.angle', { drawSVG: '50% 50%' });
        gsap.set(letters, { y: 120, opacity: 0 });
        gsap.set(facts[0], { clipPath: SHOWN });
        gsap.set(facts.slice(1), { y: 50, clipPath: BELOW });

        const tl = gsap.timeline({
          defaults: { ease: 'none', duration: 1 },
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
        });

        tl.to('.stairs', { drawSVG: '100%' }, 0.1);
        // The block hops from step to step, landing as the line reaches it.
        LANDINGS.forEach(([x, y], i) => {
          const at = 0.15 + i * 0.35;
          tl.to('.hopper', { x, duration: 0.3 }, at)
            .to('.hopper', { y: y - 20, duration: 0.16, ease: 'power2.out' }, at)
            .to('.hopper', { y, duration: 0.14, ease: 'power2.in' }, at + 0.16);
        });
        tl.to('.angle', { drawSVG: '0% 100%', stagger: 0.35, duration: 0.6 }, 1.5)
          .to('.angle, .stairs, .hopper', { autoAlpha: 0, duration: 0.25 }, 2.7)
          .fromTo(
            stage,
            { scale: close, x: () => (stage.offsetWidth - kWidth() * close()) / 2 },
            { scale: 1, x: 0, ease: 'push' },
            2.8,
          )
          .to(letters, { y: 0, opacity: 1, stagger: 0.12, duration: 0.5, ease: 'stride' }, 3.2)
          .to({}, { duration: 0.5 });

        // One caption at a time, in the same place.
        tl.to(facts[0], { y: -50, clipPath: ABOVE, duration: 0.2, ease: 'exit' }, 1.3)
          .to(facts[1], { y: 0, clipPath: SHOWN, duration: 0.3, ease: 'stride' }, 1.55)
          .to(facts[1], { y: -50, clipPath: ABOVE, duration: 0.2, ease: 'exit' }, 2.7)
          .to(facts[2], { y: 0, clipPath: SHOWN, duration: 0.3, ease: 'stride' }, 3);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night relative h-[420svh] bg-midnight motion-reduce:h-auto">
      <h2 className="sr-only">How the logo is built</h2>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden px-gutter motion-reduce:static motion-reduce:h-auto motion-reduce:gap-16 motion-reduce:py-section">
        <div className="flex min-h-0 flex-1 items-center">
          <div className="stage w-full origin-left">
            <svg viewBox={logo.horizontal.viewBox} className="block w-full overflow-visible" fill="none" aria-hidden="true">
              <g className="lockup" fill="var(--color-rice)" fillRule="evenodd">
                {logo.horizontal.paths.map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
              <g className="motion-reduce:hidden" stroke="var(--color-saffron)">
                {ANGLES.map(([x1, y1, x2, y2]) => (
                  <line key={x1} className="angle" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="0.8" />
                ))}
                <path className="stairs" d={STAIRS} strokeWidth="2.4" />
              </g>
              {/* Its base sits on 0,0, so moving it to x, y puts it on that step. */}
              <g className="hopper motion-reduce:hidden" transform="translate(14 0)">
                <rect x="-6" y="-13.2" width="12" height="12" fill="var(--color-saffron)" />
              </g>
            </svg>
          </div>
        </div>
        <ul className="relative h-[34svh] shrink-0 motion-reduce:grid motion-reduce:h-auto motion-reduce:gap-10 motion-reduce:md:grid-cols-3">
          {FACTS.map(([title, text]) => (
            <li key={title} className="fact absolute inset-x-0 top-0 motion-reduce:static">
              <h3 className="font-display text-headline font-extrabold">{title}</h3>
              <p className="mt-3 max-w-md text-lead text-soft">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
