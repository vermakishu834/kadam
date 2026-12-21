// The size guide. A saffron measuring tape: slide or type the foot's length and the step mark
// springs to the UK size it fits. Below, on rice: the chart (the matching row lit), how to measure,
// and the fit of each shoe type.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { SIZES, RULER, sizeFor } from '../../data/sizes.js';
import { TYPES } from '../../data/catalogue.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import StairEdge from '../../components/motion/StairEdge.jsx';
import logo from '../../data/logo.json';

const SPAN = RULER.to - RULER.from;
const MM = Array.from({ length: SPAN * 10 + 1 }, (_, i) => i); // one tick per millimetre
const at = (cm) => (cm - RULER.from) / SPAN; // place on the ruler, 0 to 1
const MARK = 'M0 18V12H8V6H16V0H24V18Z'; // the logo's step

const MEASURE = [
  ['Stand on paper', 'In the evening, when feet are largest, stand on a sheet of paper against a wall, wearing the socks you would wear.'],
  ['Mark the longest toe', 'Keep your heel to the wall and mark the tip of your longest toe. It is not always the big toe.'],
  ['Measure, both feet', 'Measure from the wall to the mark in centimetres. Use the longer foot.'],
];

export default function SizeGuide() {
  const root = useRef(null);
  const track = useRef(null);
  const [cm, setCm] = useState(26);
  const [typed, setTyped] = useState('26.0');
  const size = sizeFor(cm);
  const index = size ? SIZES.indexOf(size) : -1;

  // The mark springs to the size's place on the tape; the chart's light slides to its row.
  const place = useCallback(
    (animate = true) => {
      const box = track.current;
      if (!box) return;
      const mark = box.querySelector('.size-mark');
      const glow = root.current.querySelector('.chart-glow');
      const rows = root.current.querySelectorAll('.chart-row');
      const quiet = !animate || window.matchMedia(REDUCED).matches;
      // The mark stands on top of the size's step: centred over it, just above its height.
      const step = size && box.querySelectorAll('.size-step')[index];
      const x = step ? at(size.foot) * box.offsetWidth - step.offsetWidth / 2 - mark.getBoundingClientRect().width / 2 : 0;
      const y = step ? -(step.offsetHeight + 6) : 0;
      gsap.to(mark, { x, y, autoAlpha: size ? 1 : 0, duration: quiet ? 0 : 0.6, ease: 'spring', overwrite: 'auto' });
      if (glow && rows.length) {
        const row = rows[Math.max(0, index)];
        gsap.to(glow, { y: row.offsetTop, height: row.offsetHeight, autoAlpha: size ? 1 : 0, duration: quiet ? 0 : 0.5, ease: 'push', overwrite: 'auto' });
      }
    },
    [size, index],
  );

  useEffect(() => {
    place();
  }, [place]);
  useEffect(() => {
    const again = () => place(false);
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [place]);

  useGSAP(
    () => {
      const delay = enterDelay();
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.fromTo('.sg-rise', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        gsap.fromTo('.sg-title > * > *', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1, stagger: 0.1, delay });
        gsap.fromTo('.sg-rise', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, delay: delay + 0.3 });
        // The scale draws itself from left to right, millimetre by millimetre.
        gsap.fromTo('.tick', { scaleY: 0 }, { scaleY: 1, transformOrigin: 'top', duration: 0.4, ease: 'stride', stagger: { each: 0.006 }, delay: delay + 0.2 });
        gsap.fromTo('.size-step', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'stride', stagger: 0.07, delay: delay + 0.6, clearProps: 'clipPath' });
        // Scroll: the long tape under the opening runs past, and the chart rows step in.
        gsap.fromTo('.tape-run', { xPercent: 0 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.tape-run', start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
        gsap.fromTo('.chart-row', { x: 24, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'stride', scrollTrigger: { trigger: '.chart', start: 'top 80%' } });
        gsap.utils.toArray('.measure-step').forEach((step, i) => {
          gsap.fromTo(step, { clipPath: 'inset(0 0 100% 0)', y: 30 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.7, ease: 'stride', delay: i * 0.08, clearProps: 'clipPath', scrollTrigger: { trigger: '.measure', start: 'top 80%' } });
        });
      });
      place(false);
    },
    { scope: root },
  );

  const slide = (value) => {
    setCm(value);
    setTyped(value.toFixed(1));
  };
  const type = (text) => {
    setTyped(text);
    const value = Number(text.replace(',', '.'));
    if (value >= 15 && value <= 40) setCm(Math.round(value * 10) / 10); // ignore half-typed numbers (the "2" of 25.4)
  };

  const answer = size
    ? { big: `UK ${size.uk}`, small: `EU ${size.eu} · US ${size.us}` }
    : cm < SIZES[0].foot
      ? { big: 'Below UK 5', small: `Our smallest size, UK 5, fits a foot up to ${SIZES[0].foot} cm.` }
      : { big: 'Above UK 11', small: `Our largest size, UK 11, fits a foot up to ${SIZES.at(-1).foot} cm.` };

  return (
    <div ref={root}>
      <title>Size guide, KADAM</title>
      <main>
        <section className="on-saffron overflow-clip bg-surface px-gutter pt-8 pb-14 md:pt-10">
          <Link to="/" aria-label="KADAM, home" className="inline-block">
            <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
          </Link>

          <h1 className="sg-title mt-10 font-display text-display leading-[0.9] font-extrabold md:mt-12">
            <span className="inline-block overflow-clip pb-[0.08em] align-bottom">
              <span className="block">Find your</span>
            </span>{' '}
            <span className="inline-block overflow-clip pb-[0.08em] align-bottom">
              <span className="block">step.</span>
            </span>
          </h1>
          <p className="sg-rise mt-6 max-w-xl text-lead">Measure your foot, slide to its length, and the tape finds your size. India uses UK sizes; EU and US are beside them.</p>

          {/* The tape. Ticks, size steps and the mark sit inside the same box as the slider's track,
              inset by half the thumb, so every centimetre lines up with the thumb. */}
          <div className="mt-12">
            <div className="relative h-40 select-none">
              <div ref={track} className="absolute inset-x-3 inset-y-0">
                {MM.map((i) => {
                  const cmMark = i % 10 === 0;
                  const half = i % 5 === 0;
                  return (
                    <span key={i} aria-hidden="true" className={`tick absolute top-0 w-px bg-fg ${cmMark ? 'h-8' : half ? 'h-5' : 'h-3'}`} style={{ left: `${(i / (SPAN * 10)) * 100}%` }}>
                      {cmMark && <span className="absolute top-9 left-1/2 -translate-x-1/2 text-caption font-semibold tabular-nums">{RULER.from + i / 10}</span>}
                    </span>
                  );
                })}
                {/* The sizes stand on the tape as steps, each a little higher than the one before. */}
                {SIZES.map((s, i) => (
                  <span key={s.uk} aria-hidden="true" className="absolute bottom-0 -translate-x-full" style={{ left: `${at(s.foot) * 100}%` }}>
                    <span className={`size-step block w-6 border-2 border-fg sm:w-9 ${s === size ? 'bg-fg' : ''}`} style={{ height: `${1.25 + i * 0.4}rem` }} />
                    <span className={`absolute -bottom-6 right-0 text-caption whitespace-nowrap ${s === size ? 'font-bold' : ''}`}>{s.uk}</span>
                  </span>
                ))}
                <svg viewBox="0 0 24 18" aria-hidden="true" className="size-mark pointer-events-none invisible absolute bottom-0 left-0 w-6 fill-fg">
                  <path d={MARK} />
                </svg>
              </div>
              <label htmlFor="foot-range" className="sr-only">
                Foot length in centimetres
              </label>
              <input
                id="foot-range"
                type="range"
                min={RULER.from}
                max={RULER.to}
                step={0.1}
                value={Math.min(RULER.to, Math.max(RULER.from, cm))}
                onChange={(e) => slide(Number(e.target.value))}
                aria-valuetext={`${cm.toFixed(1)} centimetres, ${size ? `UK ${size.uk}` : answer.big}`}
                className="absolute inset-x-0 top-0 h-full w-full cursor-ew-resize appearance-none bg-transparent [&::-moz-range-thumb]:h-40 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:cursor-ew-resize [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[linear-gradient(to_bottom,var(--color-midnight)_0_2.1rem,transparent_2.1rem_3.5rem,var(--color-midnight)_3.5rem)] [&::-moz-range-thumb]:bg-[length:2px_100%] [&::-moz-range-thumb]:bg-center [&::-moz-range-thumb]:bg-no-repeat [&::-webkit-slider-thumb]:h-40 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:cursor-ew-resize [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-[linear-gradient(to_bottom,var(--color-midnight)_0_2.1rem,transparent_2.1rem_3.5rem,var(--color-midnight)_3.5rem)] [&::-webkit-slider-thumb]:bg-[length:2px_100%] [&::-webkit-slider-thumb]:bg-center [&::-webkit-slider-thumb]:bg-no-repeat"
              />
            </div>
          </div>

          <div className="sg-rise mt-12 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <div aria-live="polite">
              <p className="font-display text-headline leading-none font-extrabold">{answer.big}</p>
              <p className="mt-2 text-lead">{answer.small}</p>
            </div>
            <label className="flex items-center gap-3 text-caption font-bold">
              Foot length
              <span className="flex items-center border-2 border-fg">
                <input type="text" inputMode="decimal" value={typed} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(cm.toFixed(1))} className="h-12 w-20 bg-transparent px-3 text-right text-body font-semibold tabular-nums" />
                <span className="px-3 text-body font-normal">cm</span>
              </span>
            </label>
          </div>

          {/* A long tape that runs past as the page scrolls. */}
          <div aria-hidden="true" className="-mx-gutter mt-14 overflow-clip">
            <div className="tape-run h-6 w-[140%] bg-[repeating-linear-gradient(90deg,var(--color-midnight)_0_1px,transparent_1px_12px)] opacity-60 will-change-transform [mask-image:linear-gradient(to_bottom,black_50%,transparent)]" />
          </div>
        </section>

        <StairEdge from="on-saffron" to="on-rice" />

        <section className="on-rice bg-surface px-gutter pt-8 pb-20">
          <div className="grid gap-16 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="font-display text-title font-bold">The chart</h2>
              <p className="mt-2 text-caption text-soft">Foot length is the longest foot each size fits. Between two sizes, take the larger.</p>
              <div className="chart relative mt-6">
                <div aria-hidden="true" className="chart-glow invisible absolute inset-x-0 top-0 border-2 border-mark bg-mark/10" />
                <table className="relative w-full text-left tabular-nums">
                  <thead className="text-caption text-soft">
                    <tr className="border-b-2 border-fg">
                      <th scope="col" className="py-3 font-semibold">UK and India</th>
                      <th scope="col" className="py-3 font-semibold">EU</th>
                      <th scope="col" className="py-3 font-semibold">US</th>
                      <th scope="col" className="py-3 text-right font-semibold">Foot, cm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SIZES.map((s) => (
                      <tr key={s.uk} className={`chart-row border-b border-fg/20 [&>*]:align-baseline ${s === size ? 'font-bold' : ''}`} aria-current={s === size ? 'true' : undefined}>
                        <th scope="row" className="py-3 pl-3 font-display text-lead">
                          {s.uk}
                        </th>
                        <td className="py-3">{s.eu}</td>
                        <td className="py-3">{s.us}</td>
                        <td className="py-3 pr-3 text-right">{s.foot.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="measure lg:col-span-6">
              <h2 className="font-display text-title font-bold">How to measure</h2>
              <ol className="mt-6 grid gap-4">
                {MEASURE.map(([title, text], i) => (
                  <li key={title} className="measure-step border-t-2 border-fg pt-4" style={{ marginLeft: `${i * 1.5}rem` }}>
                    <p className="font-display text-lead font-bold">
                      <span className="text-mark tabular-nums">{i + 1}.</span> {title}
                    </p>
                    <p className="mt-1 max-w-md text-body text-pretty">{text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <h2 className="mt-20 font-display text-title font-bold">How each shoe fits</h2>
          <ul className="mt-6 grid gap-8 md:grid-cols-3">
            {TYPES.map((t) => (
              <li key={t.id} className="border-t-2 border-fg pt-4">
                <p className="font-display text-lead font-bold">{t.label}</p>
                <p className="mt-1 text-body text-pretty">{t.about.Fit}</p>
                <Link to={`/shop?type=${t.id}`} className="mt-3 inline-block text-caption font-bold underline underline-offset-4 hover:text-mark">
                  See the {t.word}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-16">
            <Button to="/shop">Find your pair</Button>
          </div>
        </section>
      </main>
      <Footer from="on-rice" />
    </div>
  );
}
