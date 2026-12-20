// Development page: compare the three design directions (step 0.6).
import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/anek-devanagari/wdth.css';
import '@fontsource-variable/hanken-grotesk/index.css';
import { useRef } from 'react';
import { DIRECTIONS } from './design/directions.js';
import Night from './design/Night.jsx';
import Daylight from './design/Daylight.jsx';
import Kesar from './design/Kesar.jsx';
import ShoeStage from './design/ShoeStage.jsx';

const SECTIONS = [Night, Daylight, Kesar];

export default function DesignLab() {
  const heroes = useRef([]);

  return (
    <main>
      <h1 className="sr-only">Three design directions for KADAM</h1>
      <nav aria-label="Design directions" className="fixed inset-x-0 top-0 z-30 flex justify-end gap-1 p-3">
        {DIRECTIONS.map((d, i) => (
          <a key={d.id} href={`#${d.id}`} className="rounded-full bg-[#0d0d0f]/85 px-4 py-2 text-sm font-semibold text-white transition-transform duration-200 hover:scale-105 active:scale-95">
            {i + 1}. {d.name}
          </a>
        ))}
      </nav>
      {SECTIONS.map((Section, i) => (
        <Section key={DIRECTIONS[i].id} direction={DIRECTIONS[i]} heroRef={(el) => el && (heroes.current[i] = el)} />
      ))}
      <ShoeStage heroes={heroes} />
    </main>
  );
}
