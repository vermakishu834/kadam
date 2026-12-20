// The home page. The hero, the night story, the colours and the letter stairs share one pinned
// screen and one scroll timeline, so the shoe travels through all of them without a cut, and nothing can fight over its position.
import { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { glideTo } from '../../motion/scroll.js';
import { showStage, stage, useStage } from '../../three/canvas/stage.js';
import Footer from '../../components/layout/Footer.jsx';
import { PRODUCTS, picture } from '../../data/catalogue.js';
import Callouts from './Callouts.jsx';
import Colours from './Colours.jsx';
import Hero from './Hero.jsx';
import Letters from './Letters.jsx';
import Numbers from './Numbers.jsx';
import Story from './Story.jsx';
import StoryStills from './StoryStills.jsx';
import { CLIMB, SUN, addClimb } from './climb.js';
import { COLOURS, addColours } from './colours.js';
import { LETTERS_LENGTH, addLetters } from './letters.js';
import { STORY, addStory, readingTime } from './story.js';

const PHONE = '(max-aspect-ratio: 1/1)';
const SCREENS_PER_UNIT = 0.7; // how far to scroll for one unit of the timeline

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches);
  useEffect(() => {
    const query = window.matchMedia(REDUCED);
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

export default function Home() {
  const scenes = useRef(null);
  const landing = useRef(null);
  const scroll = useRef(null); // the ScrollTrigger of the pinned screen
  const sky = useRef({ evening: 0, hidden: false, ...SUN.wide });
  const reduced = useReducedMotion();
  const supported = useStage((s) => s.supported);
  const colourway = useStage((s) => s.colourway);
  const cinema = supported && !reduced; // otherwise the story is shown as pictures
  const length = cinema ? CLIMB + STORY + COLOURS + LETTERS_LENGTH : CLIMB;

  // Switch the 3D canvas on while the pinned screen is visible.
  // A layout effect, so that leaving is finished before the next page begins.
  useLayoutEffect(() => {
    showStage(true);
    return () => showStage(false);
  }, []);

  useGSAP(
    () => {
      const root = scenes.current;
      ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (self) => showStage(self.isActive) });
      // The canvas is fixed, so once the pinned screen leaves, the shoe has to leave with it.
      gsap.fromTo(stage, { scrolled: 0 }, { scrolled: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: root, start: 'bottom bottom', end: 'bottom top', scrub: true } });

      gsap.matchMedia().add({ full: FULL_MOTION, phone: PHONE }, ({ conditions }) => {
        if (!conditions.full) return;
        const options = { layout: conditions.phone ? 'phone' : 'wide', sky: sky.current };
        const timeline = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
            invalidateOnRefresh: true,
            // Scrolling before the shoe has landed finishes the landing first.
            onUpdate: () => landing.current?.progress(1),
          },
        });
        scroll.current = timeline.scrollTrigger;
        addClimb(timeline, root, options);
        if (cinema) {
          const camera = addStory(timeline, root, CLIMB, options);
          addColours(timeline, root, CLIMB + STORY, { ...options, camera });
          addLetters(timeline, root, CLIMB + STORY + COLOURS, options);
        }
        timeline.set({}, {}, length); // the same length as the page, so nothing drifts
      });
    },
    { scope: scenes, dependencies: [cinema], revertOnUpdate: true },
  );

  const goToShot = (index) => {
    const { start, end } = scroll.current;
    glideTo(start + ((CLIMB + readingTime(index)) / length) * (end - start));
  };

  return (
    <>
      <title>KADAM, step forward</title>
      <main>
        <div ref={scenes} className="relative motion-reduce:h-auto!" style={{ height: `${100 + length * SCREENS_PER_UNIT * 100}svh` }}>
          {/* 1px over both edges: the browser can place it half a pixel off, and the page would show. */}
          <div className="sticky -top-px h-[calc(100svh+2px)] overflow-hidden">
            <Hero landing={landing} sky={sky} />
            {cinema && <Story onStep={goToShot} />}
            {cinema && <Colours />}
            {cinema && <Letters />}
          </div>
          {cinema && <Callouts />}
        </div>
        {!cinema && <StoryStills />}
        {!cinema && <Colours still />}
        {!cinema && <Letters still />}
        <Numbers />
      </main>
      {/* The shoe in the colour the visitor chose walks on into the footer. */}
      <Footer shoe={picture(PRODUCTS.find(({ regionColours }) => regionColours === colourway).slug)} />
    </>
  );
}
