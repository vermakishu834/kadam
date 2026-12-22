// /admin/users: the accounts as one ruled ledger, newest first, twenty to a page. The status filter,
// the search (name or email) and the page are all in the address. Emails arrive masked from the server
// (GET /api/admin/users). A customer can be suspended (asked first, in a dialog) or reactivated; admin
// accounts have no button, and no page or API changes a role. What happened is told on the row itself,
// so a change near the bottom of the list never throws the page back to the top.
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigation, useSearchParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED, ScrollTrigger } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { placedDay } from '../../components/shop/StatusStairs.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import AdminFrame from './AdminFrame.jsx';
import { useAdmin } from './useAdmin.js';

const HERE = '/admin/users';
const FILTERS = [['', 'All'], ['active', 'Active'], ['suspended', 'Suspended']];
const MARK = 'M1 17V12H9V6H17V1H23V17Z'; // the logo's step, inset so its outline is not cut off
// What the server takes: at most 40 characters and no control characters.
const tidy = (text) => text.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 40);

// "Active": the step, solid. "Suspended": the step, only a dashed outline (like a cancelled order's
// stairs). When it changes, the new one steps up into place.
function Status({ value }) {
  const ref = useRef(null);
  const shown = useRef(value);
  const off = value === 'suspended';

  useGSAP(
    () => {
      if (shown.current === value) return; // only a change moves, never the first drawing
      shown.current = value;
      const y = matchMedia(FULL_MOTION).matches ? 10 : 0;
      gsap.fromTo(ref.current, { opacity: 0, y }, { opacity: 1, y: 0, duration: 0.3, ease: 'stride', clearProps: 'transform,opacity' });
    },
    { dependencies: [value] },
  );

  return (
    <span ref={ref} className="inline-flex items-center gap-2 text-caption font-bold">
      <svg aria-hidden="true" viewBox="0 0 24 18" className="w-4 text-mark">
        <path d={MARK} fill={off ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth="2" strokeDasharray={off ? '3 2' : undefined} />
      </svg>
      {off ? 'Suspended' : 'Active'}
    </span>
  );
}

export default function Users() {
  const access = useAdmin();
  const { pathname } = useLocation();
  // Where we are heading while the next page downloads.
  const target = useNavigation().location?.pathname ?? pathname;
  const [params, setParams] = useSearchParams();
  // While the next page slides in, this one stays on screen but the address is already the new one:
  // keep the filters it had, or it would fetch the unfiltered list behind the curtain.
  const kept = useRef(params);
  if (pathname === HERE) kept.current = params;
  const status = FILTERS.some(([id]) => id === kept.current.get('status')) ? kept.current.get('status') : '';
  const q = tidy(kept.current.get('q') ?? '');
  const page = Math.min(1000, Math.max(1, Math.floor(Number(kept.current.get('page'))) || 1));
  const search = new URLSearchParams(Object.entries({ status, q, page: page > 1 ? String(page) : '' }).filter(([, v]) => v)).toString();

  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(q);
  const [asking, setAsking] = useState({ user: null, open: false }); // the user stays while the dialog fades out
  const [busy, setBusy] = useState(''); // the id being saved
  const [note, setNote] = useState(null); // { id, text, failed }: what happened, on that row
  const [again, setAgain] = useState(0); // read the list once more
  const root = useRef(null);
  const told = useRef(null);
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

  useEffect(() => setNote(null), [search]);

  useEffect(() => {
    if (access !== 'admin') return;
    let live = true;
    setLoading(true);
    api(`/admin/users${search && `?${search}`}`)
      .then((answer) => live && (setList(answer), setError('')))
      .catch((err) => live && setError(err.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [access, search, again]);

  useEffect(() => {
    if (list) ScrollTrigger.refresh(); // the page changed height
  }, [list]);

  // The row with the note may have left the list: then the note stands above it.
  const gone = Boolean(note) && list !== null && !list.users.some((u) => u.id === note.id);
  const noteLine = note && (
    <p ref={told} role={note.failed ? 'alert' : 'status'} tabIndex={-1} className={`relative mb-4 w-fit max-w-full text-caption font-bold break-words ${note.failed ? 'text-alert' : ''}`}>
      {note.text}
    </p>
  );

  // The focus goes to what happened, once it is drawn (and after the dialog has closed).
  useEffect(() => {
    if (!note) return;
    told.current?.focus();
    ScrollTrigger.refresh();
  }, [note, gone]);

  const change = async (user, next) => {
    if (busy) return;
    setBusy(user.id);
    setNote(null);
    try {
      const { user: now } = await api(`/admin/users/${user.id}/status`, { method: 'PATCH', body: { status: next } });
      setList((old) => ({ ...old, users: old.users.map((u) => (u.id === now.id ? now : u)) }));
      setNote({ id: user.id, text: next === 'suspended' ? `${now.name} is suspended and logged out.` : `${now.name} is active again and can log in.` });
      if (status) setAgain((n) => n + 1); // the row no longer belongs in a filtered list
    } catch (err) {
      setNote({ id: user.id, text: err.message, failed: true });
      if (err.status === 404 || err.status === 409) setAgain((n) => n + 1); // the list is out of date
    } finally {
      setAsking((a) => ({ ...a, open: false }));
      setBusy('');
    }
  };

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
    <AdminFrame title="Customers">
      <div ref={root}>
        <h1 className="font-display text-headline leading-none font-extrabold">Customers.</h1>
        <p className="mt-3 max-w-xl text-body text-soft">Demo accounts, with their emails masked. Suspending logs a customer out everywhere until you reactivate them.</p>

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
            <span className="block pb-2 text-caption font-bold">Name or email</span>
            <input type="search" value={draft} onChange={(e) => setDraft(tidy(e.target.value))} maxLength={40} autoCapitalize="none" autoComplete="off" spellCheck="false" placeholder="Any part of either" className="block h-12 w-full rounded-none border-2 border-fg bg-surface px-3 text-body text-fg caret-mark placeholder:text-soft" />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {error}
          </p>
        )}
        {!list && !error && (
          <p className="mt-10 text-lead text-soft" aria-busy="true">
            Fetching the accounts…
          </p>
        )}

        {list && (
          <div aria-busy={loading || undefined} className={`transition-opacity duration-150 ${loading ? 'opacity-60' : ''}`}>
            <p className="mt-8 text-caption text-soft" aria-live="polite">
              {list.total.toLocaleString('en-IN')} {list.total === 1 ? 'account' : 'accounts'}
              {(status || q) && (list.total === 1 ? ' matches' : ' match')}
            </p>

            {gone && <div className="mt-4">{noteLine}</div>}

            {list.users.length === 0 ? (
              <div className="mt-3 border-y-2 border-fg py-8">
                <p className="text-lead">{list.total ? 'Nothing on this page.' : status === 'suspended' && !q ? 'Nobody is suspended.' : status || q ? 'No account matches this.' : 'No accounts yet.'}</p>
                {(status || q || page > 1) && (
                  <button type="button" onClick={() => (clearTimeout(wait.current), setDraft(''), setParams({}, { replace: true }))} className={`mt-3 text-caption font-bold ${link}`}>
                    Show all accounts
                  </button>
                )}
              </div>
            ) : (
              <ol aria-label="Accounts, newest first" className="mt-3 border-t-2 border-fg">
                {list.users.map((user) => {
                  const off = user.status === 'suspended';
                  const saving = busy === user.id;
                  return (
                    <li key={user.id} className="ad-fade group relative border-b border-fg/15">
                      <span aria-hidden="true" className="absolute inset-0 bg-fg/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                      <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14rem_5rem_7.5rem_8rem]">
                        <span className="font-display text-title leading-tight font-bold break-words">{user.name}</span>
                        <span className="justify-self-end xl:col-start-5 xl:row-start-1 xl:justify-self-start">
                          <Status value={user.status} />
                        </span>
                        <span className="col-span-2 text-caption break-all xl:col-span-1 xl:col-start-2 xl:row-start-1">{user.customer}</span>
                        <span className="col-span-2 text-caption text-soft xl:col-span-1 xl:col-start-3 xl:row-start-1">Joined {placedDay(user.joinedAt)}</span>
                        <span className="self-center text-caption tabular-nums xl:col-start-4 xl:row-start-1">
                          {user.orders} {user.orders === 1 ? 'order' : 'orders'}
                        </span>
                        <span className="justify-self-end xl:col-start-6 xl:row-start-1">
                          {user.role === 'admin' ? (
                            <span className="block py-3 text-caption font-bold text-soft">Admin</span>
                          ) : (
                            <Button
                              quiet
                              busy={saving}
                              disabled={busy !== '' && !saving} // one change at a time
                              aria-label={`${off ? 'Reactivate' : 'Suspend'} ${user.name}`}
                              onClick={() => (off ? change(user, 'active') : (setNote(null), setAsking({ user, open: true })))}
                              className="relative text-caption!"
                            >
                              {off ? 'Reactivate' : 'Suspend'}
                              {saving && (
                                <span aria-hidden="true" className="steps-wait absolute top-1/2 right-full mr-3 flex h-3 -translate-y-1/2 items-end gap-px">
                                  {[4, 8, 12].map((h) => (
                                    <span key={h} className="block w-1 bg-current" style={{ height: h }} />
                                  ))}
                                </span>
                              )}
                            </Button>
                          )}
                        </span>
                      </div>
                      {note?.id === user.id && noteLine}
                    </li>
                  );
                })}
              </ol>
            )}

            {list.pages > 1 && (
              <nav aria-label="Pages of accounts" className="mt-8 flex items-center gap-6 text-caption font-bold">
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

        <ConfirmDialog
          open={asking.open}
          title={`Suspend ${asking.user?.name}?`}
          confirm="Yes, suspend"
          keep="Keep active"
          busy={asking.open && busy !== ''}
          onConfirm={() => change(asking.user, 'suspended')}
          onClose={() => setAsking((a) => ({ ...a, open: false }))}
        >
          They are logged out at once and cannot log in until you reactivate them.
        </ConfirmDialog>
      </div>
    </AdminFrame>
  );
}
