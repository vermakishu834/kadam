// Three colours of the shoe. Each colour is a full scene of its own. Picking one slides its colour in
// like stairs; the shoe hops, turns around, changes colour and lands on a new block.
// Every part has two wrappers: the class `colour-*` is moved by the scroll timeline (colours.js),
// the class `pick-*` by a click. So the two can never fight over the same element.
// On the pinned screen this section lies over the hero and the night story, so only the buttons take
// the pointer: everything else lets clicks through.
import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP, REDUCED } from '../../motion/gsap.js';
import { stage, useStage } from '../../three/canvas/stage.js';
import { picture } from '../../data/catalogue.js';
import { COLOURWAYS } from '../../data/colourways.js';

const COLOURS = [
  { id: 'kesar', name: 'Kesar', hindi: 'केसर', text: 'Indigo mesh with a saffron stride. Made for full daylight.', surface: 'on-saffron', block: 'bg-clay' },
  { id: 'raat', name: 'Raat', hindi: 'रात', text: 'Black from toe to heel, with bright red panels.', surface: 'on-clay', block: 'bg-rice' },
  { id: 'aero', name: 'Aero', hindi: 'आसमान', text: 'White mesh and sky blue panels. The quiet one.', surface: 'on-indigo', block: 'bg-saffron' },
];

// `still`: no 3D canvas behind this section, so every scene shows a picture of the shoe.
export default function Colours({ still = false }) {
  const root = useRef(null);
  const running = useRef(null);
  // The choice is kept while the visitor walks through the site.
  const [selected, setSelected] = useState(() => COLOURS.findIndex(({ id }) => COLOURWAYS[id] === useStage.getState().colourway));

  const { contextSafe } = useGSAP(
    () => {
      gsap.set('.colour-scene', { autoAlpha: (i) => (i === selected ? 1 : 0) });
    },
    { scope: root },
  );
  useEffect(() => () => Object.assign(stage, { spin: 0, hop: 0 }), []);

  const pick = contextSafe((next) => {
    if (next === selected) return;
    running.current?.progress(1); // a quick second click finishes the first change
    const scenes = gsap.utils.toArray('.colour-scene', root.current);
    const recolour = () => useStage.setState({ colourway: COLOURWAYS[COLOURS[next].id] });
    const forward = next > selected;
    const [incoming, outgoing] = [scenes[next], scenes[selected]];
    setSelected(next);

    gsap.set(scenes, { zIndex: 0 });
    gsap.set(incoming, { zIndex: 1 });
    if (window.matchMedia(REDUCED).matches) {
      recolour();
      running.current = gsap.timeline().fromTo(incoming, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: 'none' }).set(outgoing, { autoAlpha: 0 });
      return;
    }
    const part = (name) => incoming.querySelectorAll(name);
    running.current = gsap
      .timeline()
      .set(incoming, { autoAlpha: 1 })
      .fromTo([...part('.pick-row')].reverse(), { xPercent: forward ? 101 : -101 }, { xPercent: 0, duration: 0.5, stagger: 0.08, ease: 'push' }, 0)
      .fromTo(part('.pick-letter'), { yPercent: 120 }, { yPercent: 0, duration: 0.6, stagger: 0.05, ease: 'stride' }, 0.45)
      .fromTo(part('.pick-text'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, 0.6)
      .fromTo(part('.pick-giant'), { xPercent: forward ? 20 : -20, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.8 }, 0.45)
      .fromTo(part('.pick-block'), { yPercent: 101 }, { yPercent: 0, duration: 0.45, ease: 'stride' }, 0.45)
      .call(recolour, null, 0.22)
      .fromTo(stage, { spin: 0 }, { spin: forward ? Math.PI * 2 : -Math.PI * 2, duration: 1.05, ease: 'push' }, 0)
      .set(stage, { spin: 0 })
      .fromTo(stage, { hop: 0 }, { hop: 0.09, duration: 0.4, ease: 'power2.out' }, 0.12)
      .to(stage, { hop: 0, duration: 0.36, ease: 'power2.in' }, 0.56)
      .set(outgoing, { autoAlpha: 0 });
  });

  return (
    <section ref={root} className={`colours ${still ? 'relative h-svh overflow-hidden' : 'pointer-events-none absolute inset-0'}`} aria-labelledby="colours-title">
      <h2 id="colours-title" className="sr-only">
        Choose a colour
      </h2>
      {COLOURS.map(({ id, name, hindi, text, surface, block }) => (
        <div key={id} className={`colour-scene ${surface} absolute inset-0 overflow-hidden`}>
          {[0, 1, 2].map((row) => (
            <div key={row} className="colour-row absolute inset-x-0 h-[calc(33.4%+1px)]" style={{ top: `${row * 33.3}%` }}>
              <div className="pick-row size-full bg-surface" />
            </div>
          ))}
          <div className="pick-giant absolute inset-x-0 top-[25svh] flex justify-center landscape:top-[6svh] landscape:justify-end" aria-hidden="true">
            <span lang="hi" className="colour-giant font-display text-[min(38vw,34svh)] leading-none font-extrabold whitespace-nowrap text-fg landscape:text-[min(29vw,62svh)]">
              {/* Faded as one piece: see-through letters would show their joints. */}
              <span className="block opacity-10">{hindi}</span>
            </span>
          </div>
          <div className="colour-block absolute top-[62svh] right-0 bottom-0 left-[8vw] landscape:top-[76svh] landscape:left-[42vw]">
            <div className={`pick-block size-full ${block}`} />
          </div>
          {still && <img src={picture(id)} width="900" height="518" alt="" className="pick-text absolute bottom-[37svh] left-[12%] w-[80%] landscape:bottom-[23svh] landscape:left-[50vw] landscape:w-auto landscape:max-w-[46vw] landscape:h-[50svh]" />}
          <div className="colour-text relative px-gutter pt-[9svh] landscape:pt-[16svh] short:pt-[8svh]">
            <h3 className="overflow-hidden pb-[0.08em] font-display text-scene-display leading-[0.95] font-extrabold text-mark" aria-label={name}>
              {[...name].map((letter, i) => (
                <span key={i} className="pick-letter inline-block" aria-hidden="true">
                  {letter}
                </span>
              ))}
            </h3>
            <p className="pick-text max-w-[19rem] text-lead font-medium short:text-caption">{text}</p>
          </div>
        </div>
      ))}

      <fieldset className="colour-bar pointer-events-auto absolute inset-x-0 bottom-[5svh] z-10 mx-gutter landscape:right-auto landscape:bottom-[8svh] short:bottom-[4svh]">
        <legend className="sr-only">Colour of the shoe</legend>
        <div className="on-night stepped relative flex bg-surface px-3 pt-4 pb-3">
          {COLOURS.map(({ id, name }, i) => (
            <label key={id} className="group relative flex w-1/3 cursor-pointer flex-col items-center gap-2 px-2 pb-2 text-caption font-semibold landscape:w-24 short:gap-1">
              <input type="radio" name="colour" value={id} checked={selected === i} onChange={() => pick(i)} className="peer sr-only" />
              <span className="colour-swatch block outline-offset-4 peer-focus-visible:outline-2">
                {/* The two main colours of the shoe, split by a step. */}
                <span className="relative block h-12 w-16 outline outline-dusk/50 transition-transform duration-300 ease-spring group-hover:-translate-y-1 group-active:translate-y-0 short:h-8" style={{ background: COLOURWAYS[id].upper }}>
                  <span className="absolute inset-0 [clip-path:polygon(33%_100%,33%_67%,67%_67%,67%_33%,100%_33%,100%_100%)]" style={{ background: COLOURWAYS[id].accents }} />
                </span>
              </span>
              {name}
            </label>
          ))}
          <span className="absolute bottom-2 left-3 h-1 w-[calc((100%-1.5rem)/3)] transition-transform duration-500 ease-push" style={{ transform: `translateX(${selected * 100}%)` }} aria-hidden="true">
            <span className="mx-auto block h-full w-16 bg-accent" />
          </span>
        </div>
      </fieldset>
    </section>
  );
}
