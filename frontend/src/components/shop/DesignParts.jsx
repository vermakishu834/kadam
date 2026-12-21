// The parts a customer's design changed, each with its new colour: "Laces: Indigo".
// Used wherever a pair with a design is listed (bag, orders).
import { findProduct } from '../../data/catalogue.js';
import { partsOf, readDesign } from '../../data/design.js';
import { SWATCHES } from '../../data/swatches.js';

const swatchOf = (hex) => SWATCHES.find((s) => s.hex === hex);

export function changedParts(slug, design) {
  const product = findProduct(slug);
  if (!design || !product) return [];
  const colours = readDesign(product, design);
  return partsOf(product)
    .filter((_, i) => design[i] !== '.')
    .map((part) => ({ part, swatch: swatchOf(colours[part.id]) }));
}

export default function DesignParts({ slug, design, className = '' }) {
  const changed = changedParts(slug, design);
  if (!changed.length) return null;
  return (
    <div className={className}>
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
  );
}
