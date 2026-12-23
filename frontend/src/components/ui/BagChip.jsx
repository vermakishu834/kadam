// The bag, always one tap away: a small indigo chip in the top right corner, shown once the bag holds
// a pair. When a pair arrives its count rolls up and its three steps climb once, like the logo's
// stair. Motion is CSS (index.css, .bag-chip), so the shell downloads no animation library for it.
// Layers, one motion each: Link (entrance and exit, CSS) > .bag-face (hover lift, press) > count roll.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useBag, pairsIn } from '../../stores/bag.js';
import { useServer } from '../../lib/wake.js';

const HIDDEN_ON = ['/bag', '/checkout']; // pages that already show the bag in full
const STEPS = [5, 9, 13];

// Pairs in this browser, plus a member's pairs in the account once they are known.
// A member returning to the site: once the server is awake, ask who this is and load their bag.
// The account and cart code (and the catalogue they bring) load only then, after the first page,
// so the chip adds almost nothing to the first download. Guests cost one small request.
function usePairs() {
  const local = useBag((s) => pairsIn(s.items));
  const up = useServer((s) => s.status === 'up');
  const [account, setAccount] = useState(0);
  useEffect(() => {
    if (!up) return;
    let stop = () => {};
    let gone = false;
    Promise.all([import('../../stores/account.js'), import('../../stores/cart.js')]).then(async ([{ useAccount }, { useCart }]) => {
      if (gone) return;
      const count = () => setAccount(useAccount.getState().status === 'member' ? useCart.getState().view?.pairs ?? 0 : 0);
      const offAccount = useAccount.subscribe(count);
      const offCart = useCart.subscribe(count);
      stop = () => (offAccount(), offCart());
      await useAccount.getState().check();
      if (!gone && useAccount.getState().status === 'member' && !useCart.getState().view) useCart.getState().load();
      count();
    });
    return () => ((gone = true), stop());
  }, [up]);
  return local + account;
}

export default function BagChip({ path, hidden }) {
  const pairs = usePairs();
  const show = pairs > 0 && !hidden && !HIDDEN_ON.includes(path) && !path.startsWith('/admin');

  // The count that leaves and the one that arrives; `n` restarts the roll and the climb.
  const [roll, setRoll] = useState({ from: null, to: pairs, up: true, n: 0 });
  const last = useRef(pairs);
  useEffect(() => {
    if (pairs === last.current) return;
    setRoll((r) => ({ from: last.current, to: pairs, up: pairs > last.current, n: r.n + 1 }));
    last.current = pairs;
  }, [pairs]);

  // A page with its own link in the top right corner marks it with data-bag-beside: the chip then
  // sits just left of it instead of on top of it.
  const chip = useRef(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = chip.current;
      const beside = document.querySelector('[data-bag-beside]')?.getBoundingClientRect();
      el.style.right = el.style.top = '';
      if (!beside?.width) return; // a marked element that is not shown at this size
      const right = document.documentElement.clientWidth - beside.left + 20;
      const logo = document.querySelector('[aria-label="KADAM, home"]')?.getBoundingClientRect();
      // No room between the logo and the link (a phone): sit under the link instead.
      if (logo && document.documentElement.clientWidth - right - el.offsetWidth < logo.right + 12) el.style.top = `${beside.bottom + 8}px`;
      else el.style.right = `${right}px`;
    };
    place();
    // The page may draw that link a moment later (it waits for its data): look again when it changes.
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const watch = new MutationObserver(later);
    watch.observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', later);
    return () => (watch.disconnect(), cancelAnimationFrame(frame), removeEventListener('resize', later));
  }, [path]);

  return (
    <Link
      ref={chip}
      to="/bag"
      data-show={show ? '' : undefined}
      aria-hidden={!show}
      tabIndex={show ? undefined : -1}
      aria-label={`Your bag, ${pairs} ${pairs === 1 ? 'pair' : 'pairs'}`}
      data-cursor="Bag"
      data-bag-chip
      className="bag-chip group fixed top-6 right-gutter z-40 block md:top-9"
    >
      <span className="bag-face on-indigo stepped flex h-11 items-center gap-3 bg-surface pr-5 pl-4 text-caption font-bold text-fg [--notch:8px]">
        <span key={roll.up ? roll.n : 0} className={`flex h-[13px] items-end gap-px ${roll.n && roll.up ? 'steps-climb' : ''}`} aria-hidden="true">
          {STEPS.map((h) => (
            <span key={h} className="block w-1.5 bg-saffron" style={{ height: h }} />
          ))}
        </span>
        Bag
        <span className="relative inline-grid h-[1lh] min-w-[1ch] overflow-hidden text-saffron tabular-nums" aria-hidden="true">
          {roll.from !== null && (
            <span key={`out${roll.n}`} className={`col-start-1 row-start-1 ${roll.up ? 'count-out-up' : 'count-out-down'}`}>
              {roll.from}
            </span>
          )}
          <span key={`in${roll.n}`} className={`col-start-1 row-start-1 ${roll.n ? (roll.up ? 'count-in-up' : 'count-in-down') : ''}`}>
            {roll.to}
          </span>
        </span>
      </span>
    </Link>
  );
}
