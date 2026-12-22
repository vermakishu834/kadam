// /admin/audit: what admins changed, newest first, thirty to a page, one ruled ledger. The action
// filter and the page are in the address. Read only: the server has no way to change or delete a row
// (GET /api/admin/audit). Admin and customer emails arrive masked.
// Motion: the first rows step up once; under the pointer a row tints and its arrows lean forward.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED, ScrollTrigger } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { findProduct, rupees } from '../../data/catalogue.js';
import { statusWord } from '../../components/shop/StatusStairs.jsx';
import AdminFrame from './AdminFrame.jsx';
import { useAdmin } from './useAdmin.js';

const HERE = '/admin/audit';
// [filter in the address, its label, the actions it asks the server for]
const FILTERS = [
  ['', 'All'],
  ['product.update', 'Shoes'],
  ['picture.add', 'Pictures added'],
  ['picture.remove', 'Pictures removed'],
  ['order.status', 'Orders'],
  ['user.status', 'Customers'],
];
const LONG = 60; // characters of a long text shown until "Show all"
const TEXTS = { line: 'Line', description: 'Description' };

// Indian time, wherever the admin is.
const when = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

function deed({ action, changes }) {
  if (action === 'product.update') return 'Changed a shoe';
  if (action === 'picture.add') return 'Added a picture';
  if (action === 'picture.remove') return 'Removed a picture';
  if (action === 'order.status') return changes.after.status === 'cancelled' ? 'Cancelled an order' : 'Moved an order';
  return changes.after.status === 'suspended' ? 'Suspended a customer' : 'Reactivated a customer';
}

function Target({ type, target }) {
  if (type === 'user') return <span className="break-words">{target}</span>; // customers have no page of their own
  return (
    <Link to={type === 'order' ? `/admin/orders/${target}` : `/admin/products/${target}`} className="inline-block py-1 font-bold break-all underline underline-offset-4 hover:text-mark">
      {type === 'order' ? target : (findProduct(target)?.name ?? target)}
    </Link>
  );
}

// "before, then after". The arrow is decoration; screen readers hear "changed to".
function Move({ from, to }) {
  return (
    <>
      <span className="text-soft">{from}</span>
      <span aria-hidden="true" className="mx-2 inline-block text-mark transition-transform duration-150 ease-stride motion-safe:group-hover:translate-x-1">
        <svg viewBox="0 0 16 10" className="h-2.5 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M0 5H14M10 1L14 5L10 9" />
        </svg>
      </span>
      <span className="sr-only"> changed to </span>
      <span className="font-bold">{to}</span>
    </>
  );
}

function Words({ name, before, after }) {
  const [open, setOpen] = useState(false);
  const long = before.length > LONG || after.length > LONG;
  // A short piece of each, starting just before the first letter that differs: a change at the end
  // of a long text would otherwise show the same opening twice.
  let differs = 0;
  while (differs < before.length && before[differs] === after[differs]) differs++;
  const start = Math.max(0, differs - LONG / 2);
  const cut = (text) => (open || text.length <= LONG ? text : `${start ? '…' : ''}${text.slice(start, start + LONG).trim()}${text.length > start + LONG ? '…' : ''}`);
  return (
    <div className="break-words">
      <span className="block font-bold">{name}</span>
      <span className="block text-soft">
        <span className="sr-only">Before: </span>
        {cut(before)}
      </span>
      <span className="block">
        <span aria-hidden="true" className="mr-2 inline-block text-mark transition-transform duration-150 ease-stride motion-safe:group-hover:translate-x-1">
          <svg viewBox="0 0 16 10" className="h-2.5 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M0 5H14M10 1L14 5L10 9" />
          </svg>
        </span>
        <span className="sr-only">After: </span>
        {cut(after)}
      </span>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="cursor-pointer py-1 font-bold underline underline-offset-4 hover:text-mark"
        >
          {open ? 'Show less' : 'Show all'}
          <span className="sr-only"> of the {name.toLowerCase()}</span>
        </button>
      )}
    </div>
  );
}

function Changes({ action, changes: { before, after } }) {
  if (action === 'picture.add' || action === 'picture.remove') {
    return (
      <p className="break-all">
        {after.picture ? 'Added ' : 'Removed '}
        <span className="font-bold">{after.picture ?? before.picture}</span>
      </p>
    );
  }
  if (action === 'order.status' || action === 'user.status') {
    const word = action === 'order.status' ? statusWord : (status) => (status === 'suspended' ? 'Suspended' : 'Active');
    return (
      <p>
        Status: <Move from={word(before.status)} to={word(after.status)} />
      </p>
    );
  }
  const shown = (active) => (active ? 'On sale' : 'Hidden');
  const was = Object.fromEntries((before.sizes ?? []).map(({ uk, stock }) => [uk, stock]));
  return (
    <ul className="space-y-1 tabular-nums">
      {'price' in after && (
        <li>
          Price: <Move from={rupees(before.price)} to={rupees(after.price)} />
        </li>
      )}
      {'active' in after && (
        <li>
          In the shop: <Move from={shown(before.active)} to={shown(after.active)} />
        </li>
      )}
      {(after.sizes ?? []).map(({ uk, stock }) => (
        <li key={uk}>
          Stock UK {uk}: <Move from={was[uk]} to={stock} />
        </li>
      ))}
      {Object.entries(TEXTS).map(
        ([key, name]) =>
          key in after && (
            <li key={key}>
              <Words name={name} before={before[key]} after={after[key]} />
            </li>
          ),
      )}
    </ul>
  );
}

export default function Audit() {
  const access = useAdmin();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  // While the next page slides in, this one stays on screen but the address is already the new one:
  // keep the filters it had, or it would fetch the unfiltered list behind the curtain.
  const kept = useRef(params);
  if (pathname === HERE) kept.current = params;
  const action = FILTERS.some(([id]) => id === kept.current.get('action')) ? kept.current.get('action') : '';
  const page = Math.min(1000, Math.max(1, Math.floor(Number(kept.current.get('page'))) || 1));
  const search = new URLSearchParams(Object.entries({ action, page: page > 1 ? String(page) : '' }).filter(([, v]) => v)).toString();

  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const root = useRef(null);

  // A new filter starts again at page 1 and replaces the history entry; a new page adds one.
  const go = (change) => {
    const next = Object.entries({ action, page: '', ...change }).filter(([, v]) => v);
    setParams(Object.fromEntries(next), { replace: !('page' in change) });
  };

  useEffect(() => {
    if (access !== 'admin') return;
    let live = true;
    setLoading(true);
    api(`/admin/audit${search && `?${search}`}`)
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
        // `amount` keeps thirty rows as quick as ten.
        gsap.from('.ad-fade', { ...from, duration: 0.3, ease: 'stride', stagger: { amount: 0.3 }, delay, clearProps: 'transform,opacity' });
      });
    },
    { scope: root, dependencies: [loaded] },
  );

  const link = 'cursor-pointer py-1 underline underline-offset-4 hover:text-mark disabled:cursor-not-allowed disabled:text-soft/50 disabled:no-underline';
  const columns = 'xl:grid xl:grid-cols-[12rem_10rem_11rem_11rem_minmax(0,1fr)] xl:gap-x-5';

  return (
    <AdminFrame title="Audit log">
      <div ref={root}>
        <h1 className="font-display text-headline leading-none font-extrabold">Audit log.</h1>
        <p className="mt-3 max-w-xl text-body text-soft">Every change an admin makes leaves a line here. Nothing here can be edited or deleted. All of it is demo data, in Indian time, with emails masked.</p>

        <div role="group" aria-label="Kind of change" className="mt-10 flex flex-wrap gap-2">
          {FILTERS.map(([id, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={action === id}
              onClick={() => go({ action: id })}
              className="cursor-pointer border-2 border-fg px-4 py-2 text-caption font-bold transition-transform duration-150 active:scale-97 aria-pressed:bg-fg aria-pressed:text-surface"
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {error}
          </p>
        )}
        {!list && !error && (
          <p className="mt-10 text-lead text-soft" aria-busy="true">
            Fetching the log…
          </p>
        )}

        {list && (
          <div aria-busy={loading || undefined} className={`transition-opacity duration-150 ${loading ? 'opacity-60' : ''}`}>
            <p className="mt-8 text-caption text-soft" aria-live="polite">
              {list.total.toLocaleString('en-IN')} {list.total === 1 ? 'change' : 'changes'}
              {action && ' of this kind'}
            </p>

            {list.entries.length === 0 ? (
              <div className="mt-3 border-y-2 border-fg py-8">
                <p className="text-lead">{list.total ? 'Nothing on this page.' : action ? 'No change of this kind yet.' : 'No changes recorded yet. Edit a shoe or move an order and it shows up here.'}</p>
                {(action || page > 1) && (
                  <button type="button" onClick={() => setParams({}, { replace: true })} className={`mt-3 text-caption font-bold ${link}`}>
                    Show all changes
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Column names for the eye; each row says its own for screen readers. */}
                <div aria-hidden="true" className={`mt-3 hidden pb-2 text-caption font-bold ${columns}`}>
                  <span>When</span>
                  <span>Admin</span>
                  <span>Did</span>
                  <span>To</span>
                  <span>What changed</span>
                </div>
                <ol aria-label="Changes, newest first" className="mt-3 border-t-2 border-fg xl:mt-0">
                  {list.entries.map((entry, i) => (
                    <li key={`${entry.at}|${entry.target}|${i}`} className="ad-fade group relative border-b border-fg/15">
                      <span aria-hidden="true" className="absolute inset-0 bg-fg/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                      <div className={`relative grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-5 gap-y-1 py-4 text-caption ${columns} xl:items-baseline`}>
                        <span className="col-start-2 row-start-1 text-right text-soft tabular-nums xl:col-start-1 xl:text-left">
                          <time dateTime={entry.at}>{when.format(new Date(entry.at))}</time>
                        </span>
                        <span className="col-span-2 break-all xl:col-span-1 xl:col-start-2 xl:row-start-1">
                          <span className="text-soft xl:sr-only">By </span>
                          {entry.admin}
                        </span>
                        <h2 className="col-start-1 row-start-1 font-display text-body leading-tight font-bold xl:col-start-3">{deed(entry)}</h2>
                        <span className="col-span-2 xl:col-span-1 xl:col-start-4 xl:row-start-1">
                          <span className="sr-only">To: </span>
                          <Target type={entry.targetType} target={entry.target} />
                        </span>
                        <div className="col-span-2 min-w-0 xl:col-span-1 xl:col-start-5 xl:row-start-1">
                          <Changes action={entry.action} changes={entry.changes} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}

            {list.pages > 1 && (
              <nav aria-label="Pages of the log" className="mt-8 flex items-center gap-6 text-caption font-bold">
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
