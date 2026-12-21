// Demo revenue for each of the last 14 days, as a row of indigo steps standing on one baseline.
// One series, one axis: the orders of a day are in its tooltip and in the table, never on a second
// scale. Today is the clay step. Each column (wider than its bar) is the hover and focus target.
// Layers of a column, one motion each: column (hover target) > .ad-rise (entrance, scaleY) > bar.
import { useRef, useState } from 'react';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { rupees } from '../../data/catalogue.js';

const dayName = (day, style = 'short') => new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', style === 'short' ? { day: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' });

// A round top for the scale: ₹27,000 rather than ₹26,394.
function niceTop(max) {
  if (max <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(max));
  return Math.ceil(max / step) * step;
}

export default function DayChart({ days }) {
  const root = useRef(null);
  const [lit, setLit] = useState(null); // index of the column under the pointer or focus
  const top = niceTop(Math.max(...days.map((d) => d.revenue)));
  const last = days.length - 1;
  const empty = days.every((d) => d.orders === 0);

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.ad-rise', { scaleY: 0, duration: 0.6, ease: 'stride', stagger: 0.03, delay: 0.15, transformOrigin: 'bottom', clearProps: 'transform' });
      });
    },
    { scope: root },
  );

  const shown = lit === null ? null : days[lit];

  return (
    <figure ref={root} className="mt-6">
      <figcaption className="sr-only">Demo revenue for each of the last 14 days; the table below has the same numbers.</figcaption>
      <div className="relative grid grid-cols-[auto_1fr] gap-x-3">
        {/* The scale: three quiet lines, labels on the left. */}
        <div aria-hidden="true" className="relative h-56 w-14 text-caption text-soft tabular-nums sm:w-16">
          {[1, 0.5, 0].map((at) => (
            <span key={at} className="absolute right-0 block -translate-y-1/2 whitespace-nowrap" style={{ top: `${(1 - at) * 100}%` }}>
              {rupees(Math.round(top * at))}
            </span>
          ))}
        </div>
        <div className="relative h-56" onPointerLeave={() => setLit(null)}>
          {[1, 0.5].map((at) => (
            <span key={at} aria-hidden="true" className="absolute inset-x-0 block h-px bg-fg/10" style={{ top: `${(1 - at) * 100}%` }} />
          ))}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 block h-0.5 bg-fg" />
          <ol className="relative grid h-full grid-cols-14" aria-label="Revenue by day">
            {days.map((d, i) => (
              <li
                key={d.day}
                tabIndex={0}
                aria-label={`${dayName(d.day, 'long')}: ${rupees(d.revenue)}, ${d.orders} ${d.orders === 1 ? 'order' : 'orders'}`}
                onPointerEnter={() => setLit(i)}
                onFocus={() => setLit(i)}
                onBlur={() => setLit(null)}
                className="relative flex h-full cursor-default items-end justify-center outline-offset-2"
              >
                <span className="ad-rise flex h-full w-[min(60%,1.75rem)] items-end">
                  <span
                    className={`block w-full transition-opacity duration-150 ${i === last ? 'bg-clay' : 'bg-indigo'} ${lit !== null && lit !== i ? 'opacity-40' : ''}`}
                    style={{ height: `${(d.revenue / top) * 100}%`, minHeight: d.revenue ? 2 : 0 }}
                  />
                </span>
              </li>
            ))}
          </ol>
          {/* One tooltip, placed over the lit column. Values first, labels after. */}
          {shown && (
            <div
              aria-hidden="true"
              className="on-indigo pointer-events-none absolute bottom-full z-10 mb-2 bg-surface px-3 py-2 text-caption whitespace-nowrap text-fg"
              // Near an edge it opens inwards, so it never leaves the screen.
              style={{ left: `${((lit + 0.5) / days.length) * 100}%`, transform: `translateX(${lit < 3 ? -10 : lit > days.length - 4 ? -90 : -50}%)` }}
            >
              <p className="font-bold">{rupees(shown.revenue)}</p>
              <p className="text-soft">
                {shown.orders} {shown.orders === 1 ? 'order' : 'orders'} · {dayName(shown.day, 'long')}
              </p>
            </div>
          )}
        </div>
        <span />
        <ol aria-hidden="true" className="mt-2 grid grid-cols-14 text-center text-caption text-soft tabular-nums">
          {days.map((d, i) => (
            <li key={d.day} className={`${i % 2 && i !== last ? 'max-sm:invisible' : ''} ${i === last ? 'font-bold text-fg' : ''}`}>
              {i === last ? 'Today' : dayName(d.day)}
            </li>
          ))}
        </ol>
      </div>
      {empty && <p className="mt-4 text-caption text-soft">No orders in the last 14 days yet.</p>}

      <details className="mt-6 text-caption">
        <summary className="cursor-pointer font-bold underline underline-offset-4 hover:text-mark">See these numbers as a table</summary>
        <table className="mt-4 w-full max-w-lg text-left tabular-nums">
          <thead>
            <tr className="border-b-2 border-fg">
              <th className="py-2 font-semibold">Day</th>
              <th className="py-2 text-right font-semibold">Orders</th>
              <th className="py-2 text-right font-semibold">Revenue (demo)</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day} className="border-b border-fg/15">
                <td className="py-1.5">{dayName(d.day, 'long')}</td>
                <td className="py-1.5 text-right">{d.orders}</td>
                <td className="py-1.5 text-right">{rupees(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
