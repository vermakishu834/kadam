// /admin/orders: every demo order as one ruled ledger, newest first, twenty to a page. The status
// filter, the order-number search and the page are all in the address, so Back and a shared link work.
// Emails arrive masked from the server (GET /api/admin/orders).
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigation, useSearchParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED, ScrollTrigger } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { rupees } from '../../data/catalogue.js';
import StatusStairs, { STEPS, statusWord, placedDay } from '../../components/shop/StatusStairs.jsx';
import AdminFrame from './AdminFrame.jsx';
import { useAdmin } from './useAdmin.js';

const HERE = '/admin/orders';
const STATUSES = [...STEPS.map(([id]) => id), 'cancelled'];
const FILTERS = [['', 'All'], ...STATUSES.map((id) => [id, statusWord(id)])];
// What an order number is made of: the server takes nothing else.
const tidy = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

export default function Orders() {
  const access = useAdmin();
  const { pathname } = useLocation();
  // Where we are heading while the next page downloads.
  const target = useNavigation().location?.pathname ?? pathname;
  const [params, setParams] = useSearchParams();
  // While the next page slides in, this one stays on screen but the address is already the new one:
  // keep the filters it had, or it would fetch the unfiltered list behind the curtain.
  const kept = useRef(params);
  if (pathname === HERE) kept.current = params;
  const status = STATUSES.includes(kept.current.get('status')) ? kept.current.get('status') : '';
  const q = tidy(kept.current.get('q') ?? '');
  const page = Math.min(1000, Math.max(1, Math.floor(Number(kept.current.get('page'))) || 1));
  const search = new URLSearchParams(Object.entries({ status, q, page: page > 1 ? String(page) : '' }).filter(([, v]) => v)).toString();

  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(q);
  const root = useRef(null);
  const wait = useRef(0); // the pending search

  // Changing a filter starts again at page 1. A click can land just before the pending search fires
  // and before React has drawn anything new, so: drop that timer at once, and read the filters from
  // the address as it is now, not from the last drawing.
  const go = (change) => {
    clearTimeout(wait.current);
    const now = new URLSearchParams(window.location.search);
    const next = Object.entries({ status: now.get('status') ?? '', q: tidy(now.get('q') ?? ''), page: '', ...change }).filter(([, v]) => v);
    setParams(Object.fromEntries(next), { replace: !('page' in change) });
  };

  useEffect(() => setDraft(q), [q]);
  // Search once the typing pauses, not on every letter. The timer starts again whenever the address
  // changes, so it never writes old filters back, and it is dropped as soon as the visitor leaves.
  useEffect(() => {
    if (draft === q || target !== HERE) return;
    wait.current = setTimeout(() => window.location.pathname === HERE && go({ q: draft }), 300);
    // A link to another page wins at once: the render that would drop the timer can come too late.
    const leave = (event) => {
      // Opening in a new tab or window stays on this page: keep the pending search.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      const link = event.target.closest?.('a[href]');
      if (link && link.pathname !== HERE) clearTimeout(wait.current);
    };
    document.addEventListener('click', leave, true);
    return () => {
      clearTimeout(wait.current);
      document.removeEventListener('click', leave, true);
    };
  }, [draft, search, target]);

  useEffect(() => {
    if (access !== 'admin') return;
    let live = true;
    setLoading(true);
    api(`/admin/orders${search && `?${search}`}`)
      .then((answer) => live && (setList(answer), setError('')))
      .catch((err) => live && setError(err.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [access, search]);

  useEffect(() => {
    if (list) ScrollTrigger.refresh(); // the page changed height
  }, [list]);

  const loaded = list !== null;
  useGSAP(
    () => {
      if (!loaded || !root.current.querySelector('.ad-fade')) return; // an empty list has nothing to fade
      const delay = enterDelay();
      // Once, when the first page arrives. Filtering is done often: it changes at once.
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        const from = conditions.reduced ? { opacity: 0 } : { opacity: 0, y: 12 };
        gsap.from('.ad-fade', { ...from, duration: 0.3, ease: 'stride', stagger: 0.03, delay, clearProps: 'transform,opacity' });
      });
    },
    { scope: root, dependencies: [loaded] },
  );

  const link = 'cursor-pointer py-1 underline underline-offset-4 hover:text-mark disabled:cursor-not-allowed disabled:text-soft/50 disabled:no-underline';

  return (
    <AdminFrame title="Orders">
      <div ref={root}>
        <h1 className="font-display text-headline leading-none font-extrabold">Orders.</h1>
        <p className="mt-3 max-w-xl text-body text-soft">Demo orders only: nothing was paid and nothing is sent. Open one to move it up its stairs or cancel it.</p>

        <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
          <div role="group" aria-label="Status" className="flex flex-wrap gap-2">
            {FILTERS.map(([id, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={status === id}
                onClick={() => go({ status: id, q: draft })} // with what is typed so far
                className="cursor-pointer border-2 border-fg px-4 py-2 text-caption font-bold transition-transform duration-150 active:scale-97 aria-pressed:bg-fg aria-pressed:text-surface"
              >
                {label}
              </button>
            ))}
          </div>
          <label className="block w-full max-w-xs">
            <span className="block pb-2 text-caption font-bold">Order number</span>
            <input type="search" value={draft} onChange={(e) => setDraft(tidy(e.target.value))} autoCapitalize="characters" autoComplete="off" spellCheck="false" placeholder="KD, or any part of it" className="block h-12 w-full rounded-none border-2 border-fg bg-surface px-3 text-body text-fg caret-mark placeholder:text-soft" />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {error}
          </p>
        )}
        {!list && !error && (
          <p className="mt-10 text-lead text-soft" aria-busy="true">
            Fetching the orders…
          </p>
        )}

        {list && (
          <div aria-busy={loading || undefined} className={`transition-opacity duration-150 ${loading ? 'opacity-60' : ''}`}>
            <p className="mt-8 text-caption text-soft" aria-live="polite">
              {list.total.toLocaleString('en-IN')} {list.total === 1 ? 'order' : 'orders'}
              {(status || q) && ' match'}
            </p>

            {list.orders.length === 0 ? (
              <div className="mt-3 border-y-2 border-fg py-8">
                <p className="text-lead">{list.total ? 'Nothing on this page.' : status || q ? 'No order matches this.' : 'No orders yet.'}</p>
                {(status || q || page > 1) && (
                  <button type="button" onClick={() => (clearTimeout(wait.current), setDraft(''), setParams({}, { replace: true }))} className={`mt-3 text-caption font-bold ${link}`}>
                    Show all orders
                  </button>
                )}
              </div>
            ) : (
              <ol aria-label="Orders, newest first" className="mt-3 border-t-2 border-fg">
                {list.orders.map((order) => (
                  <li key={order.orderNo} className="ad-fade group relative border-b border-fg/15">
                    <span aria-hidden="true" className="absolute inset-0 bg-fg/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                    <Link
                      to={`${HERE}/${order.orderNo}`}
                      state={{ from: search }}
                      className="relative grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 py-4 xl:grid-cols-[15rem_10rem_minmax(0,1fr)_4rem_9rem_7.5rem]"
                    >
                      <span className="font-display text-title leading-none font-bold tracking-wide">{order.orderNo}</span>
                      <span className="text-right text-caption text-soft xl:text-left">{placedDay(order.placedAt)}</span>
                      <span className="min-w-0 text-caption break-all">{order.customer}</span>
                      <span className="text-right text-caption tabular-nums xl:text-left">
                        {order.pairs} {order.pairs === 1 ? 'pair' : 'pairs'}
                      </span>
                      <span className="flex items-center gap-2 text-caption font-bold xl:col-start-6 xl:row-start-1">
                        <StatusStairs status={order.status} small />
                        {statusWord(order.status)}
                      </span>
                      <span className="text-right font-semibold tabular-nums xl:col-start-5 xl:row-start-1">
                        {rupees(order.total)} <span className="text-caption font-normal text-soft">demo</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}

            {list.pages > 1 && (
              <nav aria-label="Pages of orders" className="mt-8 flex items-center gap-6 text-caption font-bold">
                <button type="button" disabled={page <= 1} onClick={() => go({ page: page > 2 ? String(page - 1) : '' })} className={link}>
                  Newer
                </button>
                <span className="font-normal text-soft">
                  Page {page} of {list.pages}
                </span>
                <button type="button" disabled={page >= list.pages} onClick={() => go({ page: String(page + 1) })} className={link}>
                  Older
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </AdminFrame>
  );
}
