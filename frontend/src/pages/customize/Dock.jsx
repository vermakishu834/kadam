// The customizer's dock: which part, which colour, and what to do with the result.
// Parts and colours are radio groups, so arrow keys move through them and a screen reader says
// "Mesh upper, 1 of 9". The colours are previewed on the 3D shoe while a mouse points at them.
import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, useGSAP } from '../../motion/gsap.js';
import { rupees } from '../../data/catalogue.js';
import { SWATCHES } from '../../data/swatches.js';
import Button from '../../components/ui/Button.jsx';
import { useLiveProduct } from '../../stores/live.js';
import SaveDesign from './SaveDesign.jsx';

const mouse = (e) => e.pointerType === 'mouse';

export default function Dock({ product, parts, part, onPart, colours, onColour, onPreview, onLight, onStartOver, code, onBag, onReach, onResize }) {
  const { price } = useLiveProduct(product); // today's price from the server
  const root = useRef(null);
  const row = useRef(null);
  const marker = useRef(null);
  const [copied, setCopied] = useState(null); // null, 'done' or 'failed'
  const { id, label } = parts[part];
  const original = product.regionColours[id];
  const now = colours[id];
  const swatch = SWATCHES.find(({ hex }) => hex === now);
  const colourName = now === original ? 'as we made it' : (swatch?.name ?? 'as we made it');

  // The page keeps the shoe above the dock, so it needs the dock's height whenever it changes.
  useLayoutEffect(() => {
    const watch = new ResizeObserver(() => onResize(root.current.offsetHeight));
    watch.observe(root.current);
    return () => watch.disconnect();
  }, []);

  // One underline for all parts: it travels to the chosen one. The row scrolls on phones, so it
  // also brings the chosen part into view.
  const first = useRef(true);
  useGSAP(
    () => {
      const tab = row.current.querySelectorAll('[data-part]')[part];
      const to = { x: tab.offsetLeft, scaleX: tab.offsetWidth / 100 };
      if (first.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.set(marker.current, to);
      else gsap.to(marker.current, { ...to, duration: 0.35, ease: 'push', overwrite: true });
      first.current = false;
      const { scrollLeft, clientWidth } = row.current;
      if (tab.offsetLeft < scrollLeft || tab.offsetLeft + tab.offsetWidth > scrollLeft + clientWidth) row.current.scrollTo({ left: tab.offsetLeft - 24, behavior: 'smooth' });
    },
    { dependencies: [part], scope: root },
  );

  // The new label of "Copy link" rolls in from below.
  useGSAP(
    () => {
      if (copied) gsap.from('.cz-copied', { yPercent: 110, duration: 0.35, ease: 'stride' });
    },
    { dependencies: [copied], scope: root },
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
    gsap.delayedCall(2.4, () => root.current && setCopied(null));
  };

  return (
    <div ref={root} className="on-rice relative border-t border-fg/15 bg-surface px-gutter pt-3 pb-4 md:pt-4 md:pb-5 short:pt-1 short:pb-2">
      <div className="cz-dock-row flex flex-wrap items-end justify-between gap-x-10">
        <fieldset className="min-w-0 max-w-full">
          <legend className="sr-only">Part to colour</legend>
          <div ref={row} className="relative -mx-gutter flex gap-x-6 overflow-x-auto px-gutter [scrollbar-width:none] md:mx-0 md:px-0">
            {parts.map(({ id: partId, label: partLabel }, i) => (
              <label
                key={partId}
                data-part
                className="group relative flex shrink-0 cursor-pointer items-center gap-2 py-3 text-caption font-semibold md:text-body"
                onPointerEnter={(e) => mouse(e) && onLight(partId)}
                onPointerLeave={(e) => mouse(e) && onLight(null)}
              >
                <input type="radio" name="part" checked={i === part} onChange={() => onPart(i)} className="peer sr-only" />
                <span className="size-3.5 shrink-0 shadow-[inset_0_0_0_1px_rgb(20_21_63/0.25)] transition-colors duration-300" style={{ background: colours[partId] }} aria-hidden="true" />
                <span className={`whitespace-nowrap transition-colors duration-200 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-current ${i === part ? 'text-fg' : 'text-soft group-hover:text-fg'}`}>{partLabel}</span>
              </label>
            ))}
            <span ref={marker} className="pointer-events-none absolute bottom-1 left-0 h-[3px] w-[100px] origin-left bg-fg" aria-hidden="true" />
          </div>
        </fieldset>
        <p className="pb-3 text-caption font-semibold max-md:hidden" aria-hidden="true">
          {label}: <span className="text-mark">{colourName}</span>
        </p>
      </div>

      <div className="cz-dock-row mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 short:mt-0">
        <fieldset className="w-full sm:w-auto">
          <legend className="sr-only">Colour for the {label.toLowerCase()}</legend>
          <div className="grid grid-cols-9 gap-1.5 sm:flex sm:gap-1.5" onPointerLeave={(e) => mouse(e) && onPreview(null)}>
            {[{ id: 'made', name: 'As we made it', hex: original }, ...SWATCHES].map(({ id: swatchId, name, says, hex }) => {
              const chosen = swatchId === 'made' ? now === original : now === hex && now !== original;
              return (
                <label
                  key={swatchId}
                  className={`group relative block cursor-pointer ${swatchId === 'made' ? 'sm:mr-3' : ''}`}
                  onPointerEnter={(e) => mouse(e) && onPreview(hex)}
                >
                  <input type="radio" name="colour" checked={chosen} onChange={() => onColour(hex)} aria-label={says ? `${name}, ${says}` : name} className="peer sr-only" />
                  {/* Lift and ring for the chosen one; hover grows, press shrinks: all on this one layer, by CSS. */}
                  <span
                    className={`block aspect-square w-full shadow-[inset_0_0_0_1px_rgb(20_21_63/0.22)] transition-transform duration-200 ease-spring peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg group-active:scale-90 sm:size-9 short:sm:size-7 ${swatchId === 'made' ? 'stepped [--notch:6px]' : ''} ${chosen ? '-translate-y-1 outline-2 outline-offset-2 outline-fg' : 'group-hover:-translate-y-0.5 group-hover:scale-105'}`}
                    style={{ background: hex }}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 max-sm:w-full max-sm:justify-between xl:gap-x-4">
          <p className="font-display text-title font-extrabold tabular-nums">{rupees(price)}</p>
          <Button quiet onClick={onStartOver} disabled={!code}>
            Start over
          </Button>
          <Button quiet onClick={copy}>
            <span className="relative block overflow-hidden">
              <span key={copied ?? 'idle'} className={`block ${copied ? 'cz-copied' : ''}`}>
                {copied === 'done' ? 'Link copied' : copied === 'failed' ? 'Copy the address' : 'Copy link'}
              </span>
            </span>
          </Button>
          <SaveDesign slug={product.slug} code={code} />
          <Button onClick={onBag} onPointerEnter={onReach} onFocus={onReach} aria-haspopup="dialog">
            Add to bag
          </Button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {copied === 'done' ? 'Link copied.' : copied === 'failed' ? 'Could not copy. The address bar holds your link.' : ''}
      </p>
    </div>
  );
}
