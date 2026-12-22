// The wishlist toggle beside the price. It fills at once and goes back if the server says no.
// Guests are sent to log in and brought back to this shoe.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../lib/api.js';
import { useAccount } from '../../stores/account.js';

const HEART = 'M2 0H6V2H8V0H12V2H14V6H12V8H10V10H8V12H6V10H4V8H2V6H0V2H2Z'; // built from steps
const FACE = '-my-1.5 flex min-h-11 items-center gap-2.5 text-caption font-bold';

function Icon({ pop }) {
  return (
    // Its own layer, so the pop never moves anything GSAP moves.
    <span key={pop} className={`relative block ${pop ? 'heart-pop' : ''}`} aria-hidden="true">
      <svg viewBox="-1 -1 16 14" className="w-6 fill-none stroke-current stroke-[1.6]">
        <path d={HEART} />
      </svg>
      <svg viewBox="-1 -1 16 14" className="heart-fill absolute inset-0 w-6 fill-mark stroke-mark stroke-[1.6]">
        <path d={HEART} />
      </svg>
    </span>
  );
}

export default function Heart({ slug }) {
  const status = useAccount((s) => s.status);
  const [saved, setSaved] = useState(false);
  const [pop, setPop] = useState(0);
  const [error, setError] = useState('');
  const [said, setSaid] = useState(''); // the server's answer, for screen readers
  // Clicks go to the server one after another; `confirmed` is what it last said.
  const server = useRef({ confirmed: false, pending: 0, touched: false, queue: Promise.resolve() });
  const listed = (products) => products.some((p) => p.slug === slug);

  useEffect(() => {
    useAccount.getState().check();
  }, []);

  useEffect(() => {
    if (status !== 'member') return;
    api('/wishlist').then(
      ({ products }) => {
        if (server.current.touched) return;
        server.current.confirmed = listed(products);
        setSaved(server.current.confirmed);
      },
      () => {}, // the heart stays empty; a click still works
    );
  }, [status]);

  const toggle = () => {
    const want = !saved;
    const now = server.current;
    setSaved(want);
    setError('');
    setSaid('');
    if (want) setPop((n) => n + 1);
    now.touched = true;
    now.pending += 1;
    now.queue = now.queue
      .then(() => api(`/wishlist/${slug}`, { method: want ? 'PUT' : 'DELETE' }))
      .then(({ products }) => {
        now.confirmed = listed(products);
        setSaid(now.confirmed ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
      })
      .catch((err) => {
        if (err.status === 401) useAccount.setState({ user: null, status: 'guest' });
        setError(err.message);
      })
      .finally(() => {
        now.pending -= 1;
        if (!now.pending) setSaved(now.confirmed);
      });
  };

  // Until the server says who this is, neither a guest's link nor a member's toggle.
  if (status === 'unknown') {
    return (
      <button type="button" aria-disabled="true" aria-busy="true" className={`heart ${FACE} opacity-60`}>
        <span className="flex items-center gap-2.5">
          <Icon />
          Save to wishlist
        </span>
      </button>
    );
  }

  if (status === 'guest') {
    return (
      <Link to={`/login?next=/product/${slug}`} className={`heart ${FACE}`}>
        <span className="heart-face flex items-center gap-2.5">
          <Icon />
          Save to wishlist<span className="sr-only">, log in first</span>
        </span>
      </Link>
    );
  }

  return (
    <>
      <button type="button" data-on={saved ? '' : undefined} onClick={toggle} className={`heart cursor-pointer ${FACE}`}>
        <span className="heart-face flex items-center gap-2.5">
          <Icon pop={pop} />
          {saved ? 'Saved to wishlist' : 'Save to wishlist'}
        </span>
      </button>
      <p className="sr-only" role="status">
        {said}
      </p>
      {error && (
        <p role="alert" className="mt-4 w-full text-caption font-bold">
          {error}
        </p>
      )}
    </>
  );
}
