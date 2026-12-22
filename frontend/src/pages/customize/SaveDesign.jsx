// "Save design" in the customizer's dock. Members keep the colours in their account and get a share
// link; guests log in first and come back to the same address, so the colours are still there.
// The confirmation is a small card above the dock, so the dock keeps its height and the shoe stays put.
import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAccount } from '../../stores/account.js';
import Button from '../../components/ui/Button.jsx';
import ShareLink from '../../components/ui/ShareLink.jsx';

export default function SaveDesign({ slug, code }) {
  const status = useAccount((s) => s.status);
  const [result, setResult] = useState(null); // { code, shareId } or { code, error }
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const opener = useRef(null); // wraps the Save button
  const card = useRef(null);
  // What was saved belongs to one set of colours: change one and the button offers to save again.
  const mine = result && result.code === code ? result : null;
  const show = open && Boolean(mine);

  useEffect(() => {
    useAccount.getState().check();
  }, []);

  // Closing the card would drop the keyboard's place: it goes back to the Save button.
  const close = () => {
    setOpen(false);
    opener.current.querySelector('button').focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!show) return;
    // Escape from somewhere else on the page only closes the card and leaves the focus there.
    const escape = (e) => e.key === 'Escape' && (card.current.contains(document.activeElement) ? close() : setOpen(false));
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [show]);

  const save = async () => {
    if (mine?.shareId) return setOpen(true);
    setBusy(true);
    try {
      await useAccount.getState().check();
      if (useAccount.getState().status !== 'member') return;
      const { design } = await api('/designs', { method: 'POST', body: { slug, code, title: '' } });
      setResult({ code, shareId: design.shareId });
    } catch (err) {
      if (err.status === 401) useAccount.setState({ user: null, status: 'guest' });
      setResult({ code, error: err.message });
    } finally {
      setBusy(false);
      setOpen(true);
    }
  };

  if (status === 'guest') {
    return (
      <Button quiet to={code ? `/login?next=${encodeURIComponent(`/customize/${slug}?c=${code}`)}` : undefined} disabled={!code}>
        Log in to save
      </Button>
    );
  }

  return (
    <>
      <span ref={opener}>
        <Button quiet onClick={busy ? undefined : save} disabled={!code} aria-busy={busy || undefined}>
          {busy ? 'Saving…' : mine?.shareId ? 'Saved' : 'Save design'}
        </Button>
      </span>
      <p className="sr-only" role="status">
        {mine?.shareId ? 'Design saved to your account.' : (mine?.error ?? '')}
      </p>
      <div ref={card} data-show={show ? '' : undefined} className="save-card absolute right-gutter bottom-full mb-3 w-[min(22rem,calc(100%-2*var(--spacing-gutter)))] drop-shadow-lift">
        <div className="on-indigo stepped bg-surface p-5 [--notch:10px]">
          {mine?.error ? (
            <p className="pr-10 font-semibold">{mine.error}</p>
          ) : (
            <>
              <p className="flex items-end gap-3 pr-10 font-display text-title leading-none font-bold">
                <span key={show ? 'in' : 'out'} className={`flex h-[18px] items-end gap-px ${show ? 'steps-climb' : ''}`} aria-hidden="true">
                  {[6, 12, 18].map((h) => (
                    <span key={h} className="block w-2 bg-saffron" style={{ height: h }} />
                  ))}
                </span>
                Saved.
              </p>
              {mine?.shareId && <ShareLink key={mine.shareId} shareId={mine.shareId} field label="Copy share link" className="mt-4" />}
              <Button quiet to="/login">
                See your designs
              </Button>
            </>
          )}
          <button type="button" onClick={close} aria-label="Close" className="absolute top-4 right-3 grid size-11 cursor-pointer place-items-center text-fg">
            <svg viewBox="0 0 12 12" className="w-3" aria-hidden="true">
              <path d="M1 1l10 10M11 1 1 11" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
