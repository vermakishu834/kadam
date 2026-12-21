// One pair in the bag: the shoe on its own colour, the facts beside it on rice.
// Layers, one motion each: li (Flip when a line above leaves) > .line-rise (entrance, and the wipe
// when it is removed) > .line-shoe (drifts with the scroll) > img (CSS zoom on hover).
import { Link } from 'react-router';
import { findProduct, picture, pictureSet, rupees, typeOf } from '../../data/catalogue.js';
import { partsOf, readDesign } from '../../data/design.js';
import { SWATCHES } from '../../data/swatches.js';
import { MOST } from '../../stores/cart.js';
import Amount from './Amount.jsx';

const swatchOf = (hex) => SWATCHES.find((s) => s.hex === hex);

export default function BagLine({ line, onQty, onRemove }) {
  const product = findProduct(line.slug);
  const { name, uk, qty, design, price, lineTotal, problem, stock } = line;
  const most = Math.min(MOST, Math.max(stock, 1));
  // The parts this design changed, with their new colour.
  const changed = design && product ? partsOf(product).filter((_, i) => design[i] !== '.').map((part) => ({ part, swatch: swatchOf(readDesign(product, design)[part.id]) })) : [];
  const what = `${name}, UK ${uk}${design ? ', your design' : ''}`;

  return (
    <li className="bag-line" data-flip-id={`${line.slug}|${uk}|${design ?? ''}`}>
      <div className="line-rise grid grid-cols-[6rem_1fr] gap-x-5 border-t-2 border-fg py-6 sm:grid-cols-[9rem_1fr] sm:gap-x-8">
        <Link to={product ? `/product/${line.slug}` : '/shop'} aria-label={`${name}: open the shoe`} className={`${product?.surface ?? 'on-night'} stepped group block aspect-square overflow-clip bg-surface [--notch:8px]`}>
          {product && (
            <div className="line-shoe flex size-full items-center will-change-transform">
              <img src={picture(line.slug)} srcSet={pictureSet(line.slug)} sizes="(min-width: 640px) 9rem, 6rem" alt="" className="w-full transition-transform duration-500 ease-stride group-hover:scale-105 motion-reduce:transition-none" />
            </div>
          )}
        </Link>

        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-title leading-tight font-bold">{name}</h2>
            <p className={`text-lead font-semibold ${problem ? 'text-soft' : ''}`}>
              {price === null ? '' : <Amount value={problem ? price * qty : lineTotal} format={rupees} />}
            </p>
          </div>
          <p className="mt-1 text-caption text-soft">
            {product ? typeOf(product).label : 'No longer sold'} · UK {uk}
            {qty > 1 && price !== null && <> · {rupees(price)} each</>}
          </p>

          {changed.length > 0 && (
            <div className="mt-3">
              <p className="text-caption font-bold">Your design</p>
              <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-caption">
                {changed.map(({ part, swatch }) => (
                  <li key={part.id} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-3.5 border border-fg/30" style={{ backgroundColor: swatch?.hex }} />
                    {part.label}: {swatch?.name ?? 'custom'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {problem && (
            <p className="mt-3 text-caption font-bold text-alert">
              {problem} Not counted in the total.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-stretch border-2 border-fg" role="group" aria-label={`Pairs of ${what}`}>
              <button type="button" onClick={() => onQty(line, qty - 1)} disabled={qty <= 1} aria-label={`One pair fewer of ${what}`} className="grid w-11 cursor-pointer place-items-center text-lead font-bold hover:text-mark disabled:cursor-not-allowed disabled:text-soft/50 [&_.press]:transition-transform [&_.press]:duration-150 active:[&_.press]:scale-85">
                <span className="press block">−</span>
              </button>
              <span className="grid min-w-10 place-items-center border-x-2 border-fg px-2 font-semibold" aria-live="polite">
                <Amount value={qty} />
                <span className="sr-only">{qty === 1 ? 'pair' : 'pairs'}</span>
              </span>
              <button type="button" onClick={() => onQty(line, qty + 1)} disabled={qty >= most || Boolean(problem && !stock)} aria-label={`One more pair of ${what}`} className="grid w-11 cursor-pointer place-items-center text-lead font-bold hover:text-mark disabled:cursor-not-allowed disabled:text-soft/50 [&_.press]:transition-transform [&_.press]:duration-150 active:[&_.press]:scale-85">
                <span className="press block">+</span>
              </button>
            </div>
            <button type="button" onClick={() => onRemove(line)} aria-label={`Remove ${what}`} className="cursor-pointer py-2 text-caption font-bold underline underline-offset-4 hover:text-mark">
              Remove
            </button>
            {!problem && qty === stock && stock <= MOST && <p className="text-caption text-soft">That is every pair we have in UK {uk}.</p>}
          </div>
        </div>
      </div>
    </li>
  );
}
