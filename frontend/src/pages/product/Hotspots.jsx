// Markers on the shoe of a product page. The 3D scene tells us on every frame where each point is on the
// screen and whether it faces us (stage.onPins), so the markers stay on the shoe while it turns and
// disappear behind it. A click opens a card about that part, lights the part up and turns the shoe
// so the part faces the visitor.
import { useEffect, useRef } from 'react';
import { gsap, useGSAP } from '../../motion/gsap.js';
import { stage } from '../../three/canvas/stage.js';

// point and normal (the way the surface faces) are in the shoe's own space: toe +x, top +y, outer side +z.
// turn and tilt: the view that shows the part best (see VIEWS in Viewer.jsx).
export const SPOTS = [
  { region: 'upper', name: 'Knitted upper', detail: 'One piece from heel to toe. It breathes and nothing rubs.', point: [0.58, -0.16, 0.18], normal: [0.5, 0.35, 0.8], turn: -0.5, tilt: 0.2 },
  { region: 'accents', name: 'Side panels', detail: 'Two firm strips that hold the middle of your foot.', point: [0.06, -0.18, 0.31], normal: [0, 0.1, 1], turn: 0, tilt: 0.05 },
  { region: 'laces', name: 'Flat laces', detail: 'Wide and thin: the pressure spreads, so you do not feel them.', point: [0.08, 0.14, 0.05], normal: [0, 1, 0.2], turn: -0.25, tilt: 0.95 },
  { region: 'heel', name: 'KADAM mark', detail: 'Our staircase, where every step begins.', point: [-0.83, 0.12, -0.04], normal: [-1, 0.1, 0], turn: 1.95, tilt: 0.12 },
  { region: 'midsole', name: 'Foam midsole', detail: 'Soft foam that takes the hard part of every landing.', point: [-0.4, -0.42, 0.26], normal: [0, -0.2, 1], turn: 0.15, tilt: -0.15 },
  { region: 'outsole', name: 'Rubber outsole', detail: 'Fine grooves for grip on wet roads and smooth stairs.', point: [0.45, -0.5, 0.15], normal: [0, -1, 0.1], turn: 0.25, tilt: -1.2 },
];

const GAP = 26; // between the marker and its card
const clamp = gsap.utils.clamp;

export default function Hotspots({ open, onOpen, colours }) {
  const root = useRef(null);
  const card = useRef(null);
  const current = useRef(open);
  current.current = open;
  const opener = useRef(onOpen);
  opener.current = onOpen;

  // The chosen part lights up, the others get darker (ShoeModel.jsx).
  useEffect(() => {
    stage.highlight = SPOTS[open]?.region ?? null;
    return () => (stage.highlight = null);
  }, [open]);

  useEffect(() => {
    const layer = root.current;
    const pins = [...layer.querySelectorAll('.spot')];
    const box = { width: 0, height: 0, cardWidth: 0, cardHeight: 0 };
    const measure = new ResizeObserver(() => {
      Object.assign(box, { width: layer.clientWidth, height: layer.clientHeight, cardWidth: card.current.offsetWidth, cardHeight: card.current.offsetHeight });
    });
    measure.observe(layer);
    measure.observe(card.current);

    const spot = { x: 0, y: 0, facing: 0 };
    const middle = { x: 0, y: 0 };
    const seen = SPOTS.map(() => null);
    stage.onPins = (project) => {
      project([0, 0, 0], middle);
      SPOTS.forEach(({ point, normal }, i) => {
        project(point, spot, normal);
        const pin = pins[i];
        // Fades out as the part turns away, and is gone (also for the keyboard) once it is behind.
        const shown = clamp(0, 1, (spot.facing - 0.05) * 4);
        if (seen[i] !== shown) {
          seen[i] = shown;
          pin.style.opacity = shown;
          pin.style.visibility = shown ? 'inherit' : 'hidden'; // inherit: the whole layer can still hide them
          if (!shown && current.current === i) opener.current(null);
        }
        pin.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        if (current.current !== i) return;
        // On a narrow screen the card waits on the block below the shoe, where it covers nothing.
        if (box.width <= box.height) {
          const y = Math.max(box.height * 0.625, box.height * 0.97 - 135 - box.cardHeight); // above the view buttons
          card.current.style.transform = `translate(16px, ${Math.round(y)}px)`;
          return;
        }
        // Otherwise it stands beside its marker, on the outer side, and always inside the screen.
        const right = spot.x >= middle.x;
        const left = right ? spot.x + GAP : spot.x - GAP - box.cardWidth;
        const x = clamp(16, box.width - box.cardWidth - 16, left);
        const y = clamp(16, box.height - box.cardHeight - 16, spot.y - box.cardHeight / 2);
        card.current.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      });
    };
    return () => {
      stage.onPins = null;
      measure.disconnect();
    };
  }, []);

  // Escape closes the card and puts the keyboard back on its marker.
  useEffect(() => {
    if (open === null) return;
    const close = (event) => {
      if (event.key !== 'Escape') return;
      opener.current(null);
      root.current.querySelectorAll('.spot')[open].focus();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  // The card unfolds from the side of its marker. The JS above moves the outer box, GSAP the inside.
  useGSAP(
    () => {
      if (open === null) return;
      gsap.fromTo('.spot-card', { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 0.45, ease: 'stride' });
      gsap.fromTo('.spot-line', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.06, delay: 0.1, ease: 'stride' });
    },
    { scope: root, dependencies: [open] },
  );

  const spot = SPOTS[open];

  return (
    <div ref={root} className="spot-layer pointer-events-none absolute inset-0 z-40">
      {SPOTS.map(({ name }, i) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-expanded={open === i}
          aria-controls="spot-card"
          onClick={() => onOpen(open === i ? null : i)}
          className="spot group pointer-events-auto invisible absolute top-0 left-0 -mt-5 -ml-5 grid size-10 place-items-center"
        >
          {/* Entrance on the outer span, breathing on the ring, hover on the dot: one motion each. */}
          <span className="spot-pop relative grid size-full place-items-center">
            <span className={`absolute inset-2 border-2 border-rice motion-safe:animate-[spot_2.4s_ease-out_infinite] ${open === i ? 'opacity-0' : ''}`} style={{ animationDelay: `${i * 0.4}s` }} />
            <span className={`block size-3.5 border-2 border-midnight transition-transform duration-300 ease-spring group-hover:scale-150 ${open === i ? 'scale-150 bg-saffron' : 'bg-rice'}`} />
          </span>
          {/* The name next to the marker, for a mouse or the keyboard. */}
          <span className="pointer-events-none absolute top-1/2 left-full -translate-y-1/2 bg-rice px-2 py-1 text-caption font-semibold whitespace-nowrap text-midnight opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            {name}
          </span>
        </button>
      ))}

      <div ref={card} id="spot-card" role="region" aria-live="polite" aria-label={spot ? spot.name : 'Part of the shoe'} className={`absolute top-0 left-0 w-60 drop-shadow-lift ${spot ? '' : 'invisible'}`}>
        {spot && (
          <div className="spot-card on-rice stepped pointer-events-auto bg-surface p-4 pr-6 [--notch:9px]">
            <p className="spot-line font-display text-title leading-tight font-bold">{spot.name}</p>
            <p className="spot-line mt-2 text-caption">{spot.detail}</p>
            <p className="spot-line mt-3 flex items-center gap-2 text-caption font-semibold">
              <span className="block size-5 outline-2 outline-midnight/20" style={{ background: colours[spot.region] }} aria-hidden="true" />
              The colour on this pair
            </p>
            <button type="button" onClick={() => onOpen(null)} className="spot-line mt-3 text-caption font-semibold underline decoration-2 underline-offset-4">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
