// Labels that point at parts of the shoe. The 3D scene tells us on every frame where the points are
// on the screen (stage.onPins), so the lines stay attached while the camera moves.
import { useEffect, useRef, useState } from 'react';
import { stage } from '../../three/canvas/stage.js';
import { SHOTS, framing } from './shots.js';

// One plain object per label. `shown` goes from 0 to 1 in the scroll timeline (story.js).
export const callouts = SHOTS.flatMap((shot) => shot.callouts.map((callout) => ({ ...callout, shot, shown: 0 })));

const GAP = 8; // between the line and the text, in pixels
const DETAIL_WIDTH = 176; // w-44 below
const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const part = (value, from, to) => clamp((value - from) / (to - from), 0, 1); // 0 to 1 inside a range

export default function Callouts() {
  const root = useRef(null);
  const [open, setOpen] = useState(-1);

  // The part of the shoe you point at lights up, the rest gets darker (ShoeModel.jsx).
  useEffect(() => {
    stage.highlight = callouts[open]?.region ?? null;
    return () => (stage.highlight = null);
  }, [open]);

  useEffect(() => {
    const layer = root.current; // kept, because the observer can still fire once after the page is gone
    const items = [...layer.querySelectorAll('.callout')].map((el) => ({
      el,
      label: el.querySelector('button'),
      line: el.querySelector('path'),
      pin: el.querySelector('rect'),
      detail: el.querySelector('button > :last-child'),
      width: 0,
    }));
    // Measured only when something changes size: reading sizes on every frame would be slow.
    let screen = { width: 0, height: 0, gutter: 0, layout: 'wide' };
    const measure = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = layer;
      screen = { width, height, gutter: clamp(width * 0.04, 24, 64), layout: width <= height ? 'phone' : 'wide' };
      items.forEach((item) => (item.width = item.label.offsetWidth));
    });
    measure.observe(layer);
    items.forEach(({ label }) => measure.observe(label));

    const spot = { x: 0, y: 0 };
    stage.onPins = (project) => {
      callouts.forEach(({ shown, point, label, shot }, i) => {
        const item = items[i];
        const visible = shown > 0.001;
        if (item.visible !== visible) {
          item.visible = visible;
          item.el.style.visibility = visible ? 'visible' : 'hidden';
          if (!visible) setOpen((now) => (now === i ? -1 : now));
        }
        if (!visible) return;

        project(point, spot);
        const { x: shiftX, y: shiftY } = framing(shot, screen.layout);
        const [right, down] = label[screen.layout];
        // Labels keep their distance from the middle of the shoe, measured in screen heights.
        const left = clamp((0.5 + shiftX) * screen.width + right * screen.height, screen.gutter, screen.width - screen.gutter - item.width);
        const y = (0.5 - shiftY + down) * screen.height;
        // Two steps, like our logo, then along the bottom of the label.
        const towards = left + item.width / 2 > spot.x;
        const [near, far] = towards ? [left - GAP, left + item.width] : [left + item.width + GAP, left];
        const middle = (towards ? Math.min : Math.max)((spot.x + near) / 2, near); // never through the text
        item.line.setAttribute('d', `M${spot.x} ${spot.y}V${(spot.y + y) / 2}H${middle}V${y}H${far}`);
        item.line.style.strokeDashoffset = 1 - part(shown, 0.1, 0.75);
        const size = 11 * part(shown, 0, 0.25);
        item.pin.setAttribute('width', size);
        item.pin.setAttribute('height', size);
        item.pin.setAttribute('x', spot.x - size / 2);
        item.pin.setAttribute('y', spot.y - size / 2);
        item.label.style.transform = `translate(${left}px, ${y}px) translateY(-100%)`;
        // The name is uncovered along the line. Then the cover is gone: the detail text is wider.
        const uncovered = part(shown, 0.5, 1);
        const covered = `${(1 - uncovered) * 100}%`;
        item.label.style.clipPath = uncovered === 1 ? 'none' : `inset(0 ${towards ? covered : 0} 0 ${towards ? 0 : covered})`;
        // Near the right edge of the screen the detail text moves left to fit.
        const shift = Math.round(Math.min(0, screen.width - screen.gutter - DETAIL_WIDTH - left));
        if (item.shift !== shift) item.detail.style.left = `${(item.shift = shift)}px`;
      });
    };
    return () => {
      stage.onPins = null;
      measure.disconnect();
    };
  }, []);

  return (
    // A second pinned layer in front of the 3D canvas. The first one is behind it.
    <div ref={root} className="on-night pointer-events-none sticky top-0 z-20 -mt-[100svh] h-svh overflow-hidden">
      {callouts.map(({ name, detail }, i) => (
        <div key={name} className="callout invisible absolute inset-0">
          <svg className="absolute inset-0 size-full" aria-hidden="true">
            <path className="fill-none stroke-accent" strokeWidth="2" pathLength="1" strokeDasharray="1" />
            <rect className="fill-accent" />
          </svg>
          <button
            type="button"
            className="group pointer-events-auto absolute top-0 left-0 cursor-pointer pt-5 pb-1.5 text-left whitespace-nowrap"
            aria-describedby={`callout-${i}`}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(i)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(-1)}
            onFocus={() => setOpen(i)}
            onBlur={() => setOpen(-1)}
            onClick={() => setOpen(i)}
          >
            <span className="font-semibold">{name}</span>
            <span
              id={`callout-${i}`}
              className={`absolute top-full left-0 w-44 pt-2 text-caption whitespace-normal text-soft transition-[clip-path,translate] duration-300 ease-stride ${open === i ? '[clip-path:inset(0)]' : '-translate-y-2 [clip-path:inset(0_0_100%)]'}`}
            >
              {detail}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
