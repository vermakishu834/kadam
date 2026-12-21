// Your orders, newest first, ten to a page. Each row is a ruled line: the number, the day, the
// pairs, the total and a small staircase of where it is. Only your own orders ever come back.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { rupees } from '../../data/catalogue.js';
import { useMember } from '../account/useMember.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import StatusStairs, { placedDay, statusWord } from '../../components/shop/StatusStairs.jsx';
import logo from '../../data/logo.json';

const pairsOf = (order) => order.items.reduce((sum, { qty }) => sum + qty, 0);

export default function Orders() {
  const member = useMember();
  const root = useRef(null);
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!member) return;
    let live = true;
    api(`/orders?page=${page}`)
      .then((answer) => live && setList(answer))
      .catch((err) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [member, page]);

  const loaded = list !== null;
  const empty = loaded && list.orders.length === 0;

  useGSAP(
    () => {
      if (!loaded) return;
      const delay = enterDelay();
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.fromTo('.order-rise', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        gsap.fromTo('.orders-title > * > *', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1, stagger: 0.1, delay });
        gsap.fromTo('.order-rise', { clipPath: 'inset(0 0 100% 0)', y: 24 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.7, stagger: 0.06, delay: delay + 0.2, clearProps: 'clipPath' });
        // Scroll: the rows step to the right as they rise, like a staircase seen from the side.
        gsap.utils.toArray('.order-drift').forEach((row, i) => {
          gsap.fromTo(row, { x: 24 + (i % 3) * 8 }, { x: 0, ease: 'none', scrollTrigger: { trigger: row, start: 'top bottom', end: 'top 60%', scrub: 0.5 } });
        });
        const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
        gsap.to('.orders-title > *:first-child', { xPercent: -5, ease: 'none', scrollTrigger: scrub });
        gsap.to('.orders-title > *:last-child', { xPercent: 6, ease: 'none', scrollTrigger: scrub });
      });
    },
    { scope: root, dependencies: [loaded, empty, page], revertOnUpdate: true },
  );

  return (
    <div ref={root}>
      <title>Your orders, KADAM</title>
      <main className="on-rice overflow-clip bg-surface px-gutter pt-8 pb-20 md:pt-10">
        <Link to="/" aria-label="KADAM, home" className="inline-block">
          <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
        </Link>

        <h1 className="orders-title mt-10 font-display text-headline leading-none font-extrabold md:mt-14">
          <span className="inline-block overflow-clip pb-[0.12em] align-bottom">
            <span className="block">Your</span>
          </span>{' '}
          <span className="inline-block overflow-clip pb-[0.12em] align-bottom text-mark">
            <span className="block">orders.</span>
          </span>
        </h1>

        {error && (
          <p role="alert" className="mt-8 max-w-2xl border-2 border-alert p-5 text-caption font-bold text-alert">
            {error}
          </p>
        )}
        {member && !loaded && !error && (
          <p className="mt-10 text-lead text-soft" aria-busy="true">
            Finding your orders…
          </p>
        )}

        {empty && (
          <div className="mt-10 max-w-xl">
            <p className="order-rise text-lead">No orders yet. When you place one, it waits here with every step of its way.</p>
            <div className="order-rise mt-8">
              <Button to="/shop">Find your pair</Button>
            </div>
          </div>
        )}

        {loaded && !empty && (
          <>
            <ol aria-label="Orders, newest first" className="mt-10 max-w-5xl border-b-2 border-fg">
              {list.orders.map((order) => (
                <li key={order.orderNo} className="order-drift">
                  <Link to={`/orders/${order.orderNo}`} className="order-rise group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-t-2 border-fg py-5 hover:text-mark sm:grid-cols-[minmax(10rem,1.2fr)_1fr_auto_auto_1.5rem]">
                    <span className="font-display text-title leading-none font-bold tracking-wide">{order.orderNo}</span>
                    <span className="text-caption text-soft sm:order-none">{placedDay(order.placedAt)}</span>
                    <span className="text-caption">
                      {pairsOf(order)} {pairsOf(order) === 1 ? 'pair' : 'pairs'} · <span className="font-bold tabular-nums">{rupees(order.total)}</span>
                    </span>
                    <span className="flex items-center gap-2 text-caption font-bold">
                      <StatusStairs status={order.status} small />
                      {statusWord(order.status)}
                    </span>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="hidden size-5 fill-none stroke-current stroke-2 transition-transform duration-300 ease-spring group-hover:translate-x-1 sm:block">
                      <path d="M4 12h15M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ol>

            {list.pages > 1 && (
              <nav aria-label="Pages of orders" className="mt-8 flex items-center gap-6 text-caption font-bold">
                <button type="button" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })} className="cursor-pointer underline underline-offset-4 hover:text-mark disabled:cursor-not-allowed disabled:text-soft/50 disabled:no-underline">
                  Newer
                </button>
                <span className="font-normal text-soft">
                  Page {page} of {list.pages}
                </span>
                <button type="button" disabled={page >= list.pages} onClick={() => setParams({ page: String(page + 1) })} className="cursor-pointer underline underline-offset-4 hover:text-mark disabled:cursor-not-allowed disabled:text-soft/50 disabled:no-underline">
                  Older
                </button>
              </nav>
            )}
            <p className="mt-8 text-caption text-soft">Every order here is a demo: nothing was charged and nothing will arrive.</p>
          </>
        )}
      </main>
      <Footer from="on-rice" />
    </div>
  );
}
