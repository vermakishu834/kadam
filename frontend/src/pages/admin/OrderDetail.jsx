// /admin/orders/:orderNo: one demo order. The admin moves it one stair at a time by pressing the next
// stair, or cancels it (asked twice, in a dialog) while it is placed or packed. The server decides
// what is allowed: a refused move (409) shows its reason and the order is read again. Each pair also
// shows the stock of its size, which rolls back up after a cancel.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { gsap, useGSAP, FULL_MOTION, REDUCED, ScrollTrigger } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { findProduct, picture, rupees, typeOf } from '../../data/catalogue.js';
import StatusStairs, { STEPS, statusWord, placedDay } from '../../components/shop/StatusStairs.jsx';
import DesignParts from '../../components/shop/DesignParts.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Amount from '../bag/Amount.jsx';
import AdminFrame from './AdminFrame.jsx';
import { useAdmin } from './useAdmin.js';

const moment = (at) => new Date(at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const money = (value) => (
  <>
    {rupees(value)} <span className="font-sans text-caption font-normal text-soft">demo</span>
  </>
);

function Heading({ children }) {
  return <h2 className="border-b-2 border-fg pb-2 font-display text-title font-bold">{children}</h2>;
}

export default function OrderDetail() {
  const access = useAdmin();
  const { orderNo } = useParams();
  const { state } = useLocation();
  // The list's filters, so "All orders" goes back to the same view.
  const [back] = useState(() => (state?.from ? `?${state.from}` : ''));
  const [order, setOrder] = useState(null);
  const [stock, setStock] = useState(null); // { 'slug|uk': pairs }
  const [missing, setMissing] = useState('');
  const [failed, setFailed] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState('');
  const [asking, setAsking] = useState(false);
  const root = useRef(null);
  const news = useRef(null);
  const problem = useRef(null);
  const focusNext = useRef(null); // news or problem: where the focus goes once that has been drawn
  const path = `/admin/orders/${encodeURIComponent(orderNo)}`;

  const readStock = () =>
    api('/admin/products').then(
      ({ products }) => setStock(Object.fromEntries(products.flatMap((p) => p.sizes.map((s) => [`${p.slug}|${s.uk}`, s.stock])))),
      () => {}, // the order is what matters here: without stock the line is left out
    );
  const readOrder = () => api(path).then(({ order: found }) => setOrder(found));

  useEffect(() => {
    if (access !== 'admin') return;
    readOrder().catch((err) => setMissing(err.status === 404 || err.status === 400 ? 'There is no order with this number.' : err.message));
    readStock();
  }, [access, orderNo]);

  const move = async (status) => {
    setBusy(status);
    setFailed('');
    setSaid('');
    try {
      const { order: now } = await api(path, { method: 'PATCH', body: { status } }).catch(async (err) => {
        // A lost answer makes api() repeat the move, which gets 409: if the order is there, it worked.
        const read = err.status === 409 ? await api(path).catch(() => null) : null;
        if (read?.order.status === status) return read;
        throw err;
      });
      setOrder(now);
      setSaid(status === 'cancelled' ? 'Order cancelled. Its pairs are back in stock.' : `Order moved to ${statusWord(status).toLowerCase()}.`);
      setAsking(false);
      focusNext.current = news;
      if (status === 'cancelled') readStock();
    } catch (err) {
      setFailed(err.message);
      // With the dialog still open the error shows inside it, and the focus stays there.
      focusNext.current = err.status === 409 || status !== 'cancelled' ? problem : null;
      // 409: the move was refused, or the customer changed the order first. Show what is true now.
      if (err.status === 409) {
        setAsking(false);
        readOrder().catch(() => {});
        readStock();
      }
    } finally {
      setBusy('');
    }
  };

  // The pressed stair (or the cancel button) is gone after a change: put the focus on the news, so
  // the keyboard stays here and a held Enter cannot walk the order up two stairs. After a refusal it
  // goes to the reason instead.
  useEffect(() => {
    if (asking || !focusNext.current) return;
    ScrollTrigger.refresh();
    focusNext.current.current?.focus();
    focusNext.current = null;
  }, [said, failed, asking]);

  const loaded = order !== null;
  useGSAP(
    () => {
      if (!loaded) return;
      ScrollTrigger.refresh();
      const delay = enterDelay();
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        const from = conditions.reduced ? { opacity: 0 } : { opacity: 0, y: 12 };
        gsap.from('.ad-fade', { ...from, duration: 0.3, ease: 'stride', stagger: 0.04, delay, clearProps: 'transform,opacity' });
      });
    },
    { scope: root, dependencies: [loaded] },
  );

  const open = order && (order.status === 'placed' || order.status === 'packed');
  const nextStep = order && order.status !== 'cancelled' ? STEPS[STEPS.findIndex(([id]) => id === order.status) + 1] : null;

  return (
    <AdminFrame title={`Order ${orderNo}`}>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <div ref={root}>
            <Link to={`/admin/orders${back}`} className="relative z-10 inline-block py-1 text-caption font-bold underline underline-offset-4 hover:text-mark">
              All orders
            </Link>

            {missing && (
              <div className="mt-8 max-w-xl">
                <h1 className="font-display text-headline leading-none font-extrabold">Not found.</h1>
                <p className="mt-4 text-lead">{missing}</p>
              </div>
            )}
            {!order && !missing && (
              <p className="mt-8 text-lead text-soft" aria-busy="true">
                Finding order {orderNo}…
              </p>
            )}

            {order && (
              <>
                <header className="ad-fade mt-4">
                  <h1 className="font-display text-headline leading-none font-extrabold tracking-wide break-all">{order.orderNo}</h1>
                  <p className="mt-3 text-body text-soft">
                    <span className="break-all">{order.customer}</span> · {placedDay(order.placedAt)} · {statusWord(order.status)} · demo order
                  </p>
                </header>

                <section aria-label="Status" className="ad-fade mt-10">
                  <p ref={news} role="status" tabIndex={-1} className={`font-semibold ${said ? 'mb-4' : 'sr-only'}`}>
                    {said}
                  </p>
                  {failed && !asking && (
                    <p ref={problem} role="alert" tabIndex={-1} className="mb-4 max-w-xl font-semibold text-alert">
                      {failed}
                    </p>
                  )}
                  <StatusStairs status={order.status} history={order.statusHistory} label="Where this order is" onMove={move} busy={busy !== '' && busy !== 'cancelled'} />
                  <p className="mt-5 max-w-xl text-caption text-soft">
                    {nextStep ? `Press the ${nextStep[1]} stair to move the order up. It goes one stair at a time and never back.` : order.status === 'cancelled' ? 'A cancelled order stays cancelled.' : 'Delivered: this order has reached the top.'}
                  </p>
                  {open && (
                    <Button quiet disabled={busy !== '' && busy !== 'cancelled'} onClick={() => (setFailed(''), setSaid(''), setAsking(true))} className="mt-2">
                      Cancel order
                    </Button>
                  )}
                  <ConfirmDialog
                    open={asking}
                    title="Cancel this order?"
                    confirm="Yes, cancel it"
                    keep="Keep the order"
                    busy={busy === 'cancelled'}
                    error={asking ? failed : ''}
                    onConfirm={() => move('cancelled')}
                    onClose={() => setAsking(false)}
                  >
                    Order {order.orderNo} stops here for good and its {order.pairs === 1 ? 'pair goes' : `${order.pairs} pairs go`} back into stock.
                  </ConfirmDialog>
                </section>

                <div className="mt-14 grid gap-14 lg:grid-cols-12 lg:items-start lg:gap-x-10">
                  <section className="ad-fade lg:col-span-7">
                    <Heading>Pairs</Heading>
                    <ul>
                      {order.items.map((item) => {
                        const product = findProduct(item.slug);
                        const left = stock?.[`${item.slug}|${item.uk}`];
                        return (
                          <li key={`${item.slug}|${item.uk}|${item.design ?? ''}`} className="group relative border-b border-fg/15">
                            <span aria-hidden="true" className="absolute inset-0 bg-fg/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                            <div className="relative grid grid-cols-[4.5rem_1fr] gap-x-5 py-4">
                              <span className={`${product?.surface ?? 'on-night'} block aspect-square overflow-clip bg-surface`}>
                                {product && <img src={picture(item.slug).replace('.webp', '-450.webp')} alt="" className="size-full object-contain" />}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                                  <Link to={`/admin/products/${item.slug}`} className="py-0.5 font-display text-title leading-tight font-bold hover:text-mark">
                                    {item.name}
                                  </Link>
                                  <p className="font-semibold tabular-nums">{money(item.lineTotal)}</p>
                                </div>
                                <p className="mt-1 text-caption text-soft">
                                  {product ? typeOf(product).label : 'Shoe'} · UK {item.uk} · {item.qty} {item.qty === 1 ? 'pair' : 'pairs'} · {rupees(item.price)} demo each
                                </p>
                                {left !== undefined && (
                                  <p className="mt-1 text-caption font-semibold">
                                    In stock now, UK {item.uk}: <Amount value={left} />
                                  </p>
                                )}
                                <DesignParts slug={item.slug} design={item.design} className="mt-3" />
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    <dl className="border-b-2 border-fg py-4">
                      {[
                        ['Subtotal', money(order.subtotal)],
                        ['Delivery', order.shipping ? money(order.shipping) : 'Free'],
                      ].map(([term, value]) => (
                        <div key={term} className="flex justify-between gap-4 py-1 text-caption">
                          <dt className="text-soft">{term}</dt>
                          <dd className="tabular-nums">{value}</dd>
                        </div>
                      ))}
                      <div className="mt-2 flex items-baseline justify-between gap-4">
                        <dt className="font-bold">Total</dt>
                        <dd className="font-display text-headline leading-none font-extrabold tabular-nums">{money(order.total)}</dd>
                      </div>
                    </dl>
                  </section>

                  <div className="grid gap-14 lg:col-span-5">
                    <section className="ad-fade">
                      <Heading>History</Heading>
                      <ol>
                        {order.statusHistory.map(({ status, at, by }) => (
                          <li key={`${status}${at}`} className="flex items-baseline justify-between gap-4 border-b border-fg/15 py-3">
                            <span>
                              <span className="font-bold">{statusWord(status)}</span>
                              {/* The first entry has no name: placing is always the customer's. */}
                              <span className="text-caption text-soft"> by {by === 'admin' ? 'an admin' : 'the customer'}</span>
                            </span>
                            <time dateTime={at} className="text-right text-caption text-soft tabular-nums">
                              {moment(at)}
                            </time>
                          </li>
                        ))}
                      </ol>
                    </section>
                    <section className="ad-fade">
                      <Heading>Delivery address</Heading>
                      <address className="mt-3 text-body not-italic">
                        <span className="block font-bold">{order.address.name}</span>
                        {[order.address.line1, order.address.line2].filter(Boolean).join(', ')}
                        <span className="block">
                          {order.address.city}, {order.address.state} {order.address.pin}
                        </span>
                        <span className="block text-soft">{order.address.phone}</span>
                      </address>
                    </section>
                  </div>
                </div>
              </>
            )}
          </div>
        </MotionConfig>
      </LazyMotion>
    </AdminFrame>
  );
}
