// /admin/products: the sixteen shoes as one ruled ledger. Each row: picture on its own surface,
// name, type, price, stock (sold-out sizes counted), and "Hidden" when it is out of the shop.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, ScrollTrigger } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { TYPES, picture, rupees } from '../../data/catalogue.js';
import AdminFrame from './AdminFrame.jsx';
import { useAdmin } from './useAdmin.js';

const FILTERS = [['', 'All'], ...TYPES.map(({ id, label }) => [id, label])];
const ONE = { sneaker: 'Sneaker', chelsea: 'Chelsea boot', loafer: 'Loafer' };

export default function Products() {
  const access = useAdmin();
  const [params, setParams] = useSearchParams();
  const type = params.get('type') ?? '';
  const [q, setQ] = useState('');
  const [all, setAll] = useState(null);
  const [error, setError] = useState('');
  const root = useRef(null);

  useEffect(() => {
    if (access === 'admin') api('/admin/products').then(({ products }) => setAll(products), (err) => setError(err.message));
  }, [access]);

  // Filtering 16 rows happens here, at once, with no request per letter typed.
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase();
    return (all ?? []).filter((p) => (!type || p.type === type) && (!words || `${p.name} ${p.hindi} ${p.line} ${p.slug}`.toLowerCase().includes(words)));
  }, [all, type, q]);

  useGSAP(
    () => {
      if (!all) return;
      ScrollTrigger.refresh();
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.ad-fade', { opacity: 0, y: 12, duration: 0.3, ease: 'stride', stagger: 0.04, delay: enterDelay(), clearProps: 'transform,opacity' });
      });
    },
    { scope: root, dependencies: [all] },
  );

  return (
    <AdminFrame title="Shoes">
      <div ref={root}>
        <h1 className="font-display text-headline leading-none font-extrabold">Shoes.</h1>
        <p className="mt-3 max-w-xl text-body text-soft">Change prices, stock and texts, hide a shoe from the shop, add pictures. Colours and 3D pictures come from the catalogue scripts.</p>

        <div className="ad-fade mt-10 flex flex-wrap items-end justify-between gap-6">
          <div role="group" aria-label="Type of shoe" className="flex flex-wrap gap-2">
            {FILTERS.map(([id, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={type === id}
                onClick={() => setParams(id ? { type: id } : {}, { replace: true })}
                className="cursor-pointer border-2 border-fg px-4 py-2 text-caption font-bold transition-transform duration-150 active:scale-97 aria-pressed:bg-fg aria-pressed:text-surface"
              >
                {label}
              </button>
            ))}
          </div>
          <label className="block w-full max-w-xs">
            <span className="block pb-2 text-caption font-bold">Search</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} placeholder="Name, Hindi name or line" className="block h-12 w-full rounded-none border-2 border-fg bg-surface px-3 text-body text-fg caret-mark placeholder:text-soft" />
          </label>
        </div>

        {error && <p role="alert" className="mt-8 font-semibold text-alert">{error}</p>}
        {!all && !error && <p className="mt-10 text-lead text-soft" aria-busy="true">Fetching the shoes…</p>}

        {all && (
          <>
            <p className="ad-fade mt-8 text-caption text-soft" aria-live="polite">
              {shown.length} of {all.length} shoes
            </p>
            <ul className="mt-3 border-t-2 border-fg">
              {shown.map((p) => {
                const pairs = p.sizes.reduce((sum, { stock }) => sum + stock, 0);
                const out = p.sizes.filter(({ stock }) => stock === 0).length;
                return (
                  <li key={p.slug} className="ad-fade group relative border-b border-fg/15">
                    <span aria-hidden="true" className="absolute inset-0 bg-fg/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                    <Link to={`/admin/products/${p.slug}`} className="relative grid grid-cols-[4.5rem_1fr_auto] items-center gap-x-5 gap-y-1 py-3 sm:grid-cols-[5.5rem_1fr_8rem_10rem_6rem]">
                      <span className={`${p.surface} row-span-2 block aspect-4/3 overflow-clip bg-surface sm:row-span-1`}>
                        <img src={picture(p.slug).replace('.webp', '-450.webp')} alt="" loading="lazy" className="size-full object-contain transition-transform duration-300 ease-stride group-hover:scale-105" />
                      </span>
                      <span>
                        <span className="block font-display text-title leading-tight font-bold">{p.name}</span>
                        <span className="block text-caption text-soft">{ONE[p.type]}</span>
                      </span>
                      <span className="text-right font-semibold tabular-nums sm:text-left">{rupees(p.price)}</span>
                      <span className="col-start-2 text-caption tabular-nums sm:col-start-auto">
                        {pairs} pairs{out > 0 && <span className="font-bold text-alert"> · {out} sold out</span>}
                      </span>
                      <span className="text-right text-caption font-bold">{p.active ? <span className="text-soft">In the shop</span> : <span className="bg-fg px-2 py-1 text-surface">Hidden</span>}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {shown.length === 0 && <p className="mt-6 text-soft">No shoe matches “{q}”.</p>}
          </>
        )}
      </div>
    </AdminFrame>
  );
}
