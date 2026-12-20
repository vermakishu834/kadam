import { useRef, useState } from 'react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import Button from '../../components/ui/Button.jsx';
import RevealText from '../../components/motion/RevealText.jsx';

// The real files, so what you see here is exactly what you download.
const FILES = import.meta.glob('../../assets/brand/*.svg', { query: '?url&no-inline', import: 'default', eager: true });
const fileFor = (version, ink) => FILES[`../../assets/brand/kadam-${version}-${ink}.svg`];

const VERSIONS = [
  ['horizontal', 'Horizontal', 'w-[78%]'],
  ['stacked', 'Stacked', 'w-[42%]'],
  ['symbol', 'Symbol', 'w-[26%]'],
  ['wordmark', 'Wordmark', 'w-[66%]'],
];
// Each surface with the logo colours that belong on it.
const SURFACES = [
  ['Saffron', 'midnight', 'bg-saffron'],
  ['Rice', 'color', 'bg-rice'],
  ['Clay', 'rice', 'bg-clay'],
  ['Indigo', 'color-on-dark', 'bg-indigo'],
  ['Night', 'color-on-dark', 'bg-night'],
];

function Panel({ version, surface }) {
  const [file, , size] = VERSIONS[version];
  const [, ink, background] = SURFACES[surface];
  return (
    <div className={`absolute inset-0 grid place-items-center ${background}`}>
      <img src={fileFor(file, ink)} alt="" className={size} />
    </div>
  );
}

export default function Versions() {
  const root = useRef(null);
  const [now, setNow] = useState({ version: 0, surface: 3 });
  const [before, setBefore] = useState(now);
  const change = (next) => {
    setBefore(now);
    setNow({ ...now, ...next });
  };
  const [file, name] = VERSIONS[now.version];
  const [surfaceName, ink] = SURFACES[now.surface];

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.frame', { yPercent: 14, scale: 0.9, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 70%', end: 'top 10%', scrub: 0.5 } });
      });
    },
    { scope: root },
  );

  // The new panel climbs over the old one, with its logo following a moment later.
  useGSAP(
    () => {
      if (before === now) return;
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        gsap.fromTo('.next', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'push' });
        gsap.from('.next img', { yPercent: 60, duration: 0.8, delay: 0.1 });
      });
      mm.add(REDUCED, () => {
        gsap.from('.next', { autoAlpha: 0, duration: 0.3 });
      });
    },
    { dependencies: [now], scope: root, revertOnUpdate: true },
  );

  return (
    <section ref={root} className="on-rice overflow-hidden bg-surface px-gutter py-section">
      <RevealText className="max-w-[16ch] font-display text-headline font-extrabold">Pick a version and a surface</RevealText>
      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_15rem] lg:gap-14">
        <div className="frame relative aspect-4/3 md:aspect-2/1">
          {/* A thin darker shape behind draws the outline around the rice version. */}
          <div className="stepped absolute inset-0 bg-midnight/25 p-px [--notch:32px]">
            <div className="stepped relative h-full overflow-hidden [--notch:32px]">
              <Panel {...before} />
              <div key={`${now.version}-${now.surface}`} className="next absolute inset-0" role="img" aria-label={`${name} logo on ${surfaceName.toLowerCase()}`}>
                <Panel {...now} />
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-8 lg:justify-between">
          <div role="group" aria-label="Version" className="flex flex-wrap gap-x-6 gap-y-2 lg:flex-col lg:items-start">
            {VERSIONS.map(([id, label], i) => (
              <button
                key={id}
                type="button"
                aria-pressed={i === now.version}
                onClick={() => i !== now.version && change({ version: i })}
                className={`group relative cursor-pointer py-2 font-semibold ${i === now.version ? '' : 'text-soft'}`}
              >
                {label}
                <span className={`absolute inset-x-0 bottom-1 h-0.5 origin-left bg-mark transition-transform duration-300 ease-push ${i === now.version ? '' : 'scale-x-0 group-hover:scale-x-50'}`} />
              </button>
            ))}
          </div>
          <div role="group" aria-label="Surface" className="flex gap-2.5">
            {SURFACES.map(([label, , background], i) => (
              <button key={label} type="button" aria-label={label} aria-pressed={i === now.surface} onClick={() => i !== now.surface && change({ surface: i })} className="group size-11 cursor-pointer lg:size-10">
                <span className={`stepped block size-full bg-midnight p-0.5 transition-transform duration-300 ease-spring [--notch:7px] ${i === now.surface ? '-translate-y-2' : 'group-hover:-translate-y-1'}`}>
                  <span className={`stepped block size-full [--notch:7px] ${background}`} />
                </span>
              </button>
            ))}
          </div>
          <Button href={fileFor(file, ink)} download={`kadam-${file}-${ink}.svg`} className="self-start">
            Download SVG
          </Button>
        </div>
      </div>
    </section>
  );
}
