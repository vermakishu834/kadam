// The seam between two sections. The next colour grows out of the ground as a staircase while the
// page scrolls. With `shoe` (a picture), a shoe climbs the stairs at the same time.
//   from, to   the surfaces above and below, for example "on-rice" and "on-indigo"
// Everything rests in its final place in the CSS, so with reduced motion the stairs simply stand there.
import { useRef } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';

const STEPS = [1, 2, 3, 4, 5]; // phones leave out the last two
const HOP = 1; // one hop, in timeline units
const REST = 0.35; // how long the shoe stands on a stair
const PRESS = 0.06; // how much a stair gives way, as a part of its height

export default function StairEdge({ from, to, shoe }) {
  const root = useRef(null);

  useGSAP(
    (_, contextSafe) => {
      gsap.matchMedia().add({ full: FULL_MOTION, wide: '(min-width: 768px)' }, ({ conditions }) => {
        if (!conditions.full) return;
        const el = root.current;
        const stairs = gsap.utils.toArray('.edge-stair', el).filter((stair) => stair.offsetWidth);
        if (!stairs.length) return; // not laid out yet (the page is still behind the curtain)
        const presses = stairs.map((stair) => stair.firstElementChild);
        const last = stairs.length - 1;
        const timeline = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top 80%', end: 'clamp(bottom 75%)', scrub: 0.6, invalidateOnRefresh: true },
        });
        const move = (target, start, end, duration, ease, at) => timeline.fromTo(target, start, { ...end, duration, ease, immediateRender: at === 0 }, at);

        // Every stair is up just before the shoe needs it.
        gsap.set(stairs, { yPercent: 101 });
        stairs.forEach((stair, i) => timeline.to(stair, { yPercent: 0, duration: 0.8, ease: 'stride' }, Math.max(0, i * (HOP + REST) - 0.25)));

        const [walker, hopper] = [el.querySelector('.edge-shoe'), el.querySelector('.edge-hop')];
        if (walker) {
          // Its resting place is the top stair, so stair i is (last - i) steps back and down.
          const place = (i) => ({ xPercent: -100 * (last - i), y: () => (last - i) * stairs[0].offsetHeight });
          stairs.forEach((_, i) => {
            const at = i * (HOP + REST);
            const height = i ? -52 : -70; // in parts of the shoe's height
            move(walker, i ? place(i - 1) : { xPercent: -100 * (last + 1.1), y: place(0).y }, place(i), HOP, 'sine.inOut', at);
            move(hopper, { yPercent: 0 }, { yPercent: height }, HOP / 2, 'power2.out', at);
            move(hopper, { yPercent: height }, { yPercent: 0 }, HOP / 2, 'power2.in', at + HOP / 2);
            move(hopper, { rotation: 0 }, { rotation: -14 }, HOP * 0.35, 'sine.out', at);
            move(hopper, { rotation: -14 }, { rotation: 0 }, HOP * 0.65, 'sine.inOut', at + HOP * 0.35);
          });
        }

        // A stair gives way under the pointer and springs back, and the shoe on the top one goes with it.
        const press = contextSafe((event) => {
          const i = stairs.indexOf(event.target.closest('.edge-stair'));
          if (i < 0 || gsap.isTweening(presses[i])) return;
          gsap.timeline().to(presses[i], { scaleY: 1 - PRESS, duration: 0.12, ease: 'power2.out' }).to(presses[i], { scaleY: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
          if (i !== last || !walker || timeline.progress() < 1) return;
          const picture = hopper.firstElementChild;
          gsap
            .timeline()
            .to(picture, { y: stairs[last].offsetHeight * PRESS, duration: 0.12, ease: 'power2.out' })
            .to(picture, { y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
        });
        el.addEventListener('pointerover', press);
        return () => el.removeEventListener('pointerover', press);
      });
    },
    { scope: root },
  );

  // It overlaps both neighbours by 1px, or a hairline shows where the sections meet.
  // --rise is the height of one stair, --count how many there are.
  return (
    <div ref={root} className={`${from} relative -my-px overflow-clip bg-surface [--count:3] [--rise:13vw] md:[--count:5] md:[--rise:4.6vw]`} aria-hidden="true">
      {/* Room above the stairs for the shoe and its hop. */}
      <div className={shoe ? 'h-[calc(var(--rise)*var(--count)+32vw)] md:h-[calc(var(--rise)*var(--count)+18vw)]' : 'h-[calc(var(--rise)*var(--count))]'} />
      <div className={`${to} absolute inset-x-0 bottom-0 flex items-end`}>
        {STEPS.map((step) => (
          <div key={step} className={`edge-stair -mr-px flex-1 ${step > 3 ? 'max-md:hidden' : ''}`} style={{ height: `calc(var(--rise) * ${step})` }}>
            <div className="size-full origin-bottom bg-surface" />
          </div>
        ))}
      </div>
      {shoe && (
        <div className="edge-shoe pointer-events-none absolute right-0 bottom-[calc(var(--rise)*var(--count))] w-[calc(100%/var(--count))]">
          <div className="edge-hop mx-auto w-[84%] origin-bottom">
            <img src={shoe} width="900" height="518" alt="" loading="lazy" className="-mb-px block h-auto w-full" />
          </div>
        </div>
      )}
    </div>
  );
}
