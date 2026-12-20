// Development page: the whole catalogue with both pictures of every shoe. Open /lab/products
import { PRODUCTS, picture, pictureSet, rupees } from '../../data/catalogue.js';

const SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw';

export default function ProductLab() {
  return (
    <main className="grid sm:grid-cols-2 lg:grid-cols-4">
      <title>Catalogue, KADAM</title>
      {PRODUCTS.map(({ slug, name, hindi, line, price, use, pose, surface, regionColours, sizes }) => (
        <article key={slug} className={`${surface} group bg-surface p-6`}>
          <div className="relative aspect-4/3">
            {/* Point at a card to see its second picture. */}
            {['side', pose].map((view, i) => (
              <img
                key={view}
                src={picture(slug, view)}
                srcSet={pictureSet(slug, view)}
                sizes={SIZES}
                alt={i ? '' : `${name}. ${line}`}
                loading="lazy"
                className={`absolute inset-0 size-full object-contain transition duration-300 ease-stride ${i ? 'scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100' : 'group-hover:scale-90 group-hover:opacity-0'}`}
              />
            ))}
          </div>
          <h2 className="mt-4 font-display text-title font-extrabold text-mark">
            {name} <span lang="hi">{hindi}</span>
          </h2>
          <p>{line}</p>
          <p className="mt-2 text-caption">
            {rupees(price)}, {use}. {sizes.reduce((sum, { stock }) => sum + stock, 0)} pairs
          </p>
          <div className="mt-4 flex h-4" aria-hidden="true">
            {Object.entries(regionColours).map(([id, colour]) => (
              <span key={id} title={id} className="flex-1" style={{ background: colour }} />
            ))}
          </div>
        </article>
      ))}
    </main>
  );
}
