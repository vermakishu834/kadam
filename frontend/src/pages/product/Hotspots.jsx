// Markers on the shoe of a product page. The 3D scene tells us on every frame where each point is on the
// screen and whether it faces us (stage.onPins), so the markers stay on the shoe while it turns and
// disappear behind it. A click opens a card about that part, lights the part up and turns the shoe
// so the part faces the visitor.
import { useEffect, useRef } from 'react';
import { gsap, useGSAP } from '../../motion/gsap.js';
import { stage } from '../../three/canvas/stage.js';

// One list per shoe type. point and normal (the way the surface faces) are in the shoe's own space:
// toe +x, top +y, outer side +z. They were measured on the models (the vertex of the part that faces
// that way, nearest the part's middle). turn and tilt: the view that shows the part best (see VIEWS
// in Viewer.jsx). Every claim must stay true to the model: the loafer's heel measures 3.9 cm.
export const SPOTS = {
  sneaker: [
  { region: 'upper', name: 'Knitted upper', detail: 'One piece from heel to toe. It breathes and nothing rubs.', point: [0.58, -0.16, 0.18], normal: [0.5, 0.35, 0.8], turn: -0.5, tilt: 0.2 },
  { region: 'accents', name: 'Side panels', detail: 'Two firm strips that hold the middle of your foot.', point: [0.06, -0.18, 0.31], normal: [0, 0.1, 1], turn: 0, tilt: 0.05 },
  { region: 'laces', name: 'Flat laces', detail: 'Wide and thin: the pressure spreads, so you do not feel them.', point: [0.08, 0.14, 0.05], normal: [0, 1, 0.2], turn: -0.25, tilt: 0.95 },
  { region: 'heel', name: 'KADAM mark', detail: 'Our staircase, where every step begins.', point: [-0.83, 0.12, -0.04], normal: [-1, 0.1, 0], turn: 1.95, tilt: 0.12 },
  { region: 'midsole', name: 'Foam midsole', detail: 'Soft foam that takes the hard part of every landing.', point: [-0.4, -0.42, 0.26], normal: [0, -0.2, 1], turn: 0.15, tilt: -0.15 },
  { region: 'outsole', name: 'Rubber outsole', detail: 'Fine grooves for grip on wet roads and smooth stairs.', point: [0.45, -0.5, 0.15], normal: [0, -1, 0.1], turn: 0.25, tilt: -1.2 },
  ],
  chelsea: [
    { region: 'leather', name: 'Leather upper', detail: 'Smooth leather in one piece over the toe, with no seams to rub.', point: [0.75, -0.01, 0.06], normal: [0.36, 0.86, 0.36], turn: -0.5, tilt: 0.35 },
    { region: 'gore', name: 'Elastic sides', detail: 'Stretch panels on both sides: no laces, the boot just slips on.', point: [-0.41, 0.65, 0.19], normal: [0.42, 0, 0.91], turn: 0.3, tilt: 0.1 },
    { region: 'tabs', name: 'Pull tab', detail: 'A loop at the back. Hook a finger in and pull.', point: [-0.83, 1.14, -0.04], normal: [-0.96, -0.18, 0.19], turn: 1.95, tilt: 0.25 },
    { region: 'leather', name: 'KADAM mark', detail: 'Our staircase on the heel, in the colour of the tab.', point: [-0.89, 0.03, -0.06], normal: [-0.99, 0.09, 0.07], turn: 1.95, tilt: 0.1 },
    { region: 'sole', name: 'Lug sole', detail: 'A thick sole with deep, square lugs. It lifts you up and holds on wet stone.', point: [0.6, -0.31, 0.35], normal: [0.44, 0.32, 0.84], turn: -0.2, tilt: -0.05 },
    { region: 'tread', name: 'Tread', detail: 'Flower-shaped studs under the heel and the ball of the foot.', point: [0.53, -0.46, -0.02], normal: [-0.15, -0.99, 0.04], turn: 0.25, tilt: -1.2 },
  ],
  loafer: [
    { region: 'vamp', name: 'Moc toe', detail: 'The top is stitched around the toe like a moccasin.', point: [0.55, -0.11, 0], normal: [0.22, 0.98, 0], turn: -0.35, tilt: 0.8 },
    { region: 'strap', name: 'Penny strap', detail: 'The slot across the strap was made for a coin. Yours to fill.', point: [0.27, 0.02, 0.17], normal: [0.63, 0.62, 0.47], turn: -0.2, tilt: 0.45 },
    { region: 'quarters', name: 'Polished sides', detail: 'Glossy leather that takes a shine with one wipe.', point: [-0.73, 0.01, 0.23], normal: [0.52, 0.25, 0.82], turn: 0.35, tilt: 0.1 },
    { region: 'insole', name: 'KADAM mark', detail: 'Our staircase, stamped where your heel lands.', point: [-0.66, -0.17, 0.01], normal: [0.21, 0.98, 0], turn: 0.6, tilt: 1 },
    { region: 'heel', name: 'Block heel', detail: 'Just under 4 cm high, and wide enough to stand steady.', point: [-0.78, -0.42, 0.22], normal: [-0.22, 0.01, 0.98], turn: 0.6, tilt: 0.05 },
    { region: 'sole', name: 'Leather sole', detail: 'Thin and flexible, with grooves for grip.', point: [0.77, -0.44, -0.02], normal: [0.19, -0.98, 0], turn: 0.25, tilt: -1.2 },
  ],
};

const GAP = 26; // between the marker and its card
const clamp = gsap.utils.clamp;

export default function Hotspots({ type, open, onOpen, colours }) {
  const spots = SPOTS[type];
  const root = useRef(null);
  const card = useRef(null);
  const current = useRef(open);
  current.current = open;
  const opener = useRef(onOpen);
  opener.current = onOpen;

  // The chosen part lights up, the others get darker (ShoeModel.jsx).
  useEffect(() => {
    stage.highlight = spots[open]?.region ?? null;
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
    const seen = spots.map(() => null);
    stage.onPins = (project) => {
      project([0, 0, 0], middle);
      spots.forEach(({ point, normal }, i) => {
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
      // Close is after all the markers in the page. It is a Tab stop of its own only when no marker follows
      // the open one; otherwise Tab from the last marker would land on it and go round for ever.
      const close = card.current.querySelector('button');
      if (close) close.tabIndex = seen.slice(current.current + 1).some(Boolean) ? -1 : 0;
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

  const spot = spots[open];

  // The card is after all the markers in the page, so Tab is led by hand: marker > Close > next marker.
  const marker = (i) => root.current.querySelectorAll('.spot')[i];
  const nextMarker = () => [...root.current.querySelectorAll('.spot')].slice(open + 1).find((pin) => pin.style.visibility !== 'hidden');
  const toCard = (event, i) => {
    // Into the card: Tab from its own marker, or Shift+Tab from the marker after it.
    if (event.key !== 'Tab' || open === null) return;
    if (event.shiftKey ? nextMarker() !== marker(i) : open !== i) return;
    event.preventDefault();
    card.current.querySelector('button').focus();
  };
  const fromCard = (event) => {
    if (event.key !== 'Tab') return;
    const next = event.shiftKey ? marker(open) : nextMarker();
    if (!next) return; // past the last marker: on to the viewer's buttons
    event.preventDefault();
    next.focus();
  };

  return (
    <div ref={root} className="spot-layer pointer-events-none absolute inset-0 z-40">
      {spots.map(({ name }, i) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-expanded={open === i}
          aria-controls="spot-card"
          onClick={() => onOpen(open === i ? null : i)}
          onKeyDown={(event) => toCard(event, i)}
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
            <button type="button" onClick={() => (marker(open).focus(), onOpen(null))} onKeyDown={fromCard} className="spot-line mt-3 text-caption font-semibold underline decoration-2 underline-offset-4">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
