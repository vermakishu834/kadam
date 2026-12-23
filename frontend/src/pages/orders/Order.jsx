// One order: where it is (the status staircase), its pairs, the address it keeps its own copy of,
// and the totals the server worked out. Right after checkout a saffron block says it is placed,
// and the order number climbs onto it letter by letter. While placed or packed it can be cancelled.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { findProduct, picture, pictureSet, rupees, typeOf } from '../../data/catalogue.js';
import { useMember } from '../account/useMember.js';
import { useCart } from '../../stores/cart.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Footer from '../../components/layout/Footer.jsx';
import StatusStairs, { placedDay, statusWord } from '../../components/shop/StatusStairs.jsx';
import DesignParts from '../../components/shop/DesignParts.jsx';
import logo from '../../data/logo.json';

export default function Order() {
  const member = useMember();
  const { orderNo } = useParams();
  const { state } = useLocation();
  const placed = Boolean(state?.placed);
  const root = useRef(null);
  const [order, setOrder] = useState(null);
  const [missing, setMissing] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(''); // why a cancel did not happen
  const [said, setSaid] = useState('');
  const news = useRef(null);
  const problem = useRef(null);
  const focusNext = useRef(null); // news or problem: where the focus goes once that has been drawn

  const cancel = async () => {
    setBusy(true);
    setFailed('');
    try {
      const { order: now } = await api(`/orders/${order.orderNo}/cancel`, { method: 'POST' });
      setOrder(now);
      setSaid('Order cancelled. The pairs are back in stock.');
      setAsking(false);
      focusNext.current = news;
    } catch (err) {
      setFailed(err.message);
      // Otherwise the dialog stays open with the error inside, and the focus stays there.
      focusNext.current = err.status === 409 ? problem : null;
      // 409: it moved on (shipped, say) since this page was opened. Show where it is now.
      if (err.status === 409) {
        setAsking(false);
        api(`/orders/${order.orderNo}`).then(({ order: now }) => setOrder(now), () => {});
      }
    } finally {
      setBusy(false);
    }
  };
  const open = order && (order.status === 'placed' || order.status === 'packed');

  // The button that had the focus is gone once the order cannot be cancelled: go to the news, or to
  // the reason it was refused.
  useEffect(() => {
    if (asking || !focusNext.current) return;
    ScrollTrigger.refresh();
    focusNext.current.current?.focus();
    focusNext.current = null;
  }, [said, failed, asking]);

  // The server emptied the bag when it took the order: forget the old copy (not before now, or
  // checkout would show "loading" while the curtain was still covering it).
  useEffect(() => {
    if (placed) useCart.setState({ view: null, removed: [] });
  }, [placed]);

  useEffect(() => {
    if (!member) return;
    let live = true;
    api(`/orders/${encodeURIComponent(orderNo)}`)
      .then(({ order: found }) => live && setOrder(found))
      .catch((err) => live && setMissing(err.status === 404 || err.status === 400 ? 'There is no order with this number in your account.' : err.message));
    return () => {
      live = false;
    };
  }, [member, orderNo]);

  useGSAP(
    () => {
      if (!order) return;
      const delay = enterDelay();
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.fromTo('.od-rise, .od-placed', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        let at = delay;
        if (placed) {
          // The saffron block rises like a stair, then the number climbs onto it.
          gsap.fromTo('.od-placed', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.8, ease: 'push', delay: at, clearProps: 'clipPath' });
          gsap.fromTo('.od-char', { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'stride', stagger: 0.04, delay: at + 0.45 });
          gsap.fromTo('.od-placed-line', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'stride', stagger: 0.08, delay: at + 0.5 });
          at += 0.6;
        }
        gsap.fromTo('.od-rise', { clipPath: 'inset(0 0 100% 0)', y: 24 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.7, stagger: 0.07, delay: at + 0.15, clearProps: 'clipPath' });
        // Scroll: each shoe drifts inside its colour.
        gsap.utils.toArray('.od-shoe').forEach((shoe) => {
          gsap.fromTo(shoe, { yPercent: 8 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: shoe.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
        });
      });
    },
    { scope: root, dependencies: [Boolean(order), placed], revertOnUpdate: true },
  );

  const pairs = order?.items.reduce((sum, { qty }) => sum + qty, 0) ?? 0;

  return (
    <div ref={root}>
      <title>{`Order ${orderNo}, KADAM`}</title>
      <main className="on-rice overflow-clip bg-surface px-gutter pt-8 pb-20 md:pt-10">
        <div className="flex items-center justify-between gap-6">
          <Link to="/" aria-label="KADAM, home" className="inline-block">
            <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
          </Link>
          <Link to="/orders" data-bag-beside className="text-caption font-bold underline underline-offset-4 hover:text-mark">
            All your orders
          </Link>
        </div>

        {missing && (
          <div className="mt-14 max-w-xl">
            <h1 className="font-display text-headline leading-none font-extrabold">Not found.</h1>
            <p className="mt-6 text-lead">{missing}</p>
            <div className="mt-8">
              <Button to="/orders">See your orders</Button>
            </div>
          </div>
        )}
        {member && !order && !missing && (
          <p className="mt-14 text-lead text-soft" aria-busy="true">
            Finding order {orderNo}…
          </p>
        )}

        {order && (
          <>
            {placed && (
              <section role="status" className="od-placed on-saffron stepped -mx-gutter mt-10 bg-surface px-gutter py-10 [--notch:28px] sm:mx-0 sm:px-10">
                <p className="od-placed-line font-display text-headline leading-none font-extrabold">{order.status === 'cancelled' ? 'Order cancelled.' : 'Order placed.'}</p>
                <p className="mt-4 font-display text-title leading-none font-bold tracking-wide" aria-label={`Order number ${order.orderNo}`}>
                  {[...order.orderNo].map((char, i) => (
                    <span key={i} aria-hidden="true" className="inline-block overflow-clip align-bottom">
                      <span className="od-char inline-block">{char}</span>
                    </span>
                  ))}
                </p>
                <p className="od-placed-line mt-5 max-w-lg text-body">This is a demo: nothing was charged and nothing will arrive. {order.status === 'cancelled' ? 'It was cancelled, and the pairs are back in stock.' : 'The pairs below were taken off the stock all the same.'}</p>
              </section>
            )}

            <header className="od-rise mt-12">
              {!placed && <h1 className="font-display text-headline leading-none font-extrabold tracking-wide">{order.orderNo}</h1>}
              {placed && <h1 className="sr-only">Order {order.orderNo}</h1>}
              <p className="mt-3 text-caption text-soft">
                Placed on {placedDay(order.placedAt)} · {statusWord(order.status)} · demo order
              </p>
            </header>

            <div className="od-rise mt-10">
              <StatusStairs status={order.status} history={order.statusHistory} />
              <p ref={news} role="status" tabIndex={-1} className={`font-semibold ${said ? 'mt-6' : 'sr-only'}`}>
                {said}
              </p>
              {failed && !asking && (
                <p ref={problem} role="alert" tabIndex={-1} className="mt-4 max-w-xl font-semibold text-alert">
                  {failed}
                </p>
              )}
              {open && (
                <Button quiet onClick={() => (setFailed(''), setAsking(true))} className="mt-4">
                  Cancel order
                </Button>
              )}
              <ConfirmDialog open={asking} title="Cancel this order?" confirm="Yes, cancel it" keep="Keep the order" busy={busy} error={asking ? failed : ''} onConfirm={cancel} onClose={() => setAsking(false)}>
                Order {order.orderNo} stops here and cannot be started again. It is a demo, so there is nothing to refund.
              </ConfirmDialog>
            </div>

            <div className="mt-14 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-10">
              <ol aria-label="Pairs in this order" className="border-b-2 border-fg lg:col-span-8">
                {order.items.map((item) => {
                  const product = findProduct(item.slug);
                  return (
                    <li key={`${item.slug}|${item.uk}|${item.design ?? ''}`} className="od-rise grid grid-cols-[5rem_1fr] gap-x-5 border-t-2 border-fg py-5 sm:grid-cols-[7rem_1fr] sm:gap-x-8">
                      <Link to={product ? `/product/${item.slug}` : '/shop'} aria-label={`${item.name}: open the shoe`} className={`${product?.surface ?? 'on-night'} stepped block aspect-square overflow-clip bg-surface [--notch:8px]`}>
                        {product && (
                          <div className="od-shoe flex size-full items-center will-change-transform">
                            <img src={picture(item.slug)} srcSet={pictureSet(item.slug)} sizes="(min-width: 640px) 7rem, 5rem" alt="" className="w-full" />
                          </div>
                        )}
                      </Link>
                      <div className="min-w-0">
                        <div className="flex items-baseline justify-between gap-4">
                          <h2 className="font-display text-title leading-tight font-bold">{item.name}</h2>
                          <p className="font-semibold tabular-nums">{rupees(item.lineTotal)}</p>
                        </div>
                        <p className="mt-1 text-caption text-soft">
                          {product ? typeOf(product).label : 'Shoe'} · UK {item.uk} · {item.qty} {item.qty === 1 ? 'pair' : 'pairs'}
                          {item.qty > 1 && <> · {rupees(item.price)} each</>}
                        </p>
                        <DesignParts slug={item.slug} design={item.design} className="mt-3" />
                      </div>
                    </li>
                  );
                })}
              </ol>

              <aside aria-label="Totals and address" className="od-rise on-indigo stepped mt-10 bg-surface p-8 [--notch:20px] lg:col-span-4 lg:mt-0">
                <dl className="grid gap-2 text-caption">
                  <div className="flex justify-between gap-4">
                    <dt className="text-soft">Subtotal, {pairs} {pairs === 1 ? 'pair' : 'pairs'}</dt>
                    <dd className="tabular-nums">{rupees(order.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-soft">Delivery</dt>
                    <dd>{order.shipping ? rupees(order.shipping) : 'Free'}</dd>
                  </div>
                </dl>
                <p className="mt-6 text-caption text-soft">Total</p>
                <p className="font-display text-headline leading-none font-extrabold tabular-nums">{rupees(order.total)}</p>
                <h2 className="mt-8 border-t border-fg/20 pt-5 text-caption text-soft">Delivery address</h2>
                <address className="mt-2 text-caption not-italic">
                  <span className="block font-bold">{order.address.name}</span>
                  {[order.address.line1, order.address.line2].filter(Boolean).join(', ')}
                  <span className="block">
                    {order.address.city}, {order.address.state} {order.address.pin}
                  </span>
                  <span className="block text-soft">{order.address.phone}</span>
                </address>
              </aside>
            </div>

            {placed && (
              <div className="od-rise mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
                <Button to="/shop">Keep looking</Button>
                <Button to="/orders" quiet>
                  All your orders
                </Button>
              </div>
            )}
          </>
        )}
      </main>
      <Footer from="on-rice" />
    </div>
  );
}
