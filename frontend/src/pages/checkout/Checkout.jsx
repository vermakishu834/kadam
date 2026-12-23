// Checkout: the last step. Choose where the pairs go, check the ledger, place the demo order.
// Nothing here is trusted by the server: it looks up prices and stock again, and one
// Idempotency-Key per attempt makes a double click or a retry give one order, not two.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, LazyMotion, domAnimation, m } from 'motion/react';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { EASE } from '../../motion/tokens.js';
import { api } from '../../lib/api.js';
import { rupees } from '../../data/catalogue.js';
import { useCart } from '../../stores/cart.js';
import { useMember } from '../account/useMember.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import logo from '../../data/logo.json';
import Amount from '../bag/Amount.jsx';
import AddressForm, { EMPTY, addressProblems } from './AddressForm.jsx';

const MOST_ADDRESSES = 5;
// A random key for this attempt. crypto.randomUUID only exists on https pages and localhost, and
// `npm run phone` serves plain http over Wi-Fi, so build it from getRandomValues (works everywhere).
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const pairsText = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`;

export default function Checkout() {
  const member = useMember();
  const navigate = useNavigate();
  const root = useRef(null);
  const key = useRef(null);
  const { view, load } = useCart();
  const [addresses, setAddresses] = useState(null);
  const [chosen, setChosen] = useState(null); // an address id, or 'new'
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [save, setSave] = useState(true);
  const [phase, setPhase] = useState('idle'); // idle | placing | done
  const [error, setError] = useState(null); // { message, problems }

  useEffect(() => {
    if (!member) return;
    load();
    api('/me/addresses')
      .then(({ addresses: list }) => {
        setAddresses(list);
        setChosen((now) => now ?? (list[0]?.id || 'new'));
      })
      .catch(() => {
        setAddresses([]);
        setChosen('new');
      });
  }, [member, load]);

  const ready = member && view !== null && addresses !== null;
  const lines = view?.items ?? [];
  const empty = ready && lines.length === 0;
  const trouble = lines.some(({ available }) => !available);
  const isNew = chosen === 'new';
  const problems = addressProblems(values);
  const errors = Object.fromEntries(Object.keys(EMPTY).flatMap((name) => (serverErrors[name] ? [[name, serverErrors[name]]] : touched[name] && problems[name] ? [[name, problems[name]]] : [])));

  useGSAP(
    () => {
      if (!ready) return;
      const delay = enterDelay();
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.fromTo('.co-rise, .co-ledger', { opacity: 0 }, { opacity: 1, duration: 0.3, delay });
          return;
        }
        gsap.fromTo('.co-title > * > *', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1, stagger: 0.1, delay });
        gsap.fromTo('.co-rise', { clipPath: 'inset(0 0 100% 0)', y: 24 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.7, stagger: 0.07, delay: delay + 0.2, clearProps: 'clipPath' });
        if (!empty) gsap.fromTo('.co-ledger', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.9, ease: 'push', delay: delay + 0.35, clearProps: 'clipPath' });
        const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
        gsap.to('.co-title > *:first-child', { xPercent: -5, ease: 'none', scrollTrigger: scrub });
        gsap.to('.co-title > *:last-child', { xPercent: 6, ease: 'none', scrollTrigger: scrub });
      });
    },
    { scope: root, dependencies: [ready, empty], revertOnUpdate: true },
  );

  const onChange = (name, value) => {
    setValues((now) => ({ ...now, [name]: value }));
    setServerErrors((now) => ({ ...now, [name]: undefined }));
  };
  const onBlur = (name) => setTouched((now) => ({ ...now, [name]: Boolean(values[name]) || now[name] }));

  const forget = async (id) => {
    try {
      const { addresses: list } = await api(`/me/addresses/${id}`, { method: 'DELETE' });
      setAddresses(list);
      if (chosen === id) setChosen(list[0]?.id || 'new');
    } catch (err) {
      setError({ message: err.message });
    }
  };

  const shake = (selector) => {
    const targets = root.current?.querySelectorAll(selector);
    if (!targets?.length || window.matchMedia(REDUCED).matches) return;
    gsap.fromTo(targets, { x: 0 }, { keyframes: { x: [0, -8, 7, -4, 2, 0] }, duration: 0.45, ease: 'none' });
  };

  const place = async (event) => {
    event.preventDefault();
    if (phase !== 'idle') return;
    setError(null);
    if (isNew && Object.keys(problems).length) {
      setTouched(Object.fromEntries(Object.keys(EMPTY).map((name) => [name, true])));
      // After React has drawn the errors.
      requestAnimationFrame(() => {
        shake('[aria-invalid="true"]');
        root.current?.querySelector('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    key.current ??= newKey(); // the same key until this attempt has an answer
    setPhase('placing');
    const fill = root.current.querySelector('.co-fill');
    gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 0.85, duration: 2.5, ease: 'stride' }); // waiting: never quite full
    try {
      const address = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
      const { order } = await api('/orders', { method: 'POST', body: isNew ? { address } : { addressId: chosen }, headers: { 'Idempotency-Key': key.current } });
      await gsap.to(fill, { scaleX: 1, duration: 0.25, ease: 'stride', overwrite: true });
      if (isNew && save && addresses.length < MOST_ADDRESSES) api('/me/addresses', { method: 'POST', body: address }).catch(() => {}); // nice to have: the order already holds its copy
      key.current = null;
      setPhase('done'); // keep this page as it is while the curtain covers it
      navigate(`/orders/${order.orderNo}`, { state: { placed: true } });
    } catch (err) {
      gsap.to(fill, { scaleX: 0, duration: 0.3, ease: 'exit', overwrite: true });
      setPhase('idle');
      // A refused order was not made, so the next try may use a fresh key. A network failure keeps
      // the key: if the order did go through, the retry returns that same order.
      if (err.status && err.status < 500) key.current = null;
      const fields = Object.fromEntries(Object.entries(err.fields ?? {}).flatMap(([f, msg]) => (f.startsWith('address.') ? [[f.slice(8), msg]] : [])));
      setServerErrors(fields);
      setError({ message: err.message, problems: err.status === 409 ? err.details : null });
      if (err.status === 409) load(); // show the bag as the server sees it now
      requestAnimationFrame(() => shake('.co-error'));
    }
  };

  return (
    <div ref={root}>
      <title>Checkout, KADAM</title>
      <LazyMotion features={domAnimation} strict>
        <main className="on-rice overflow-clip bg-surface px-gutter pt-8 pb-16 md:pt-10">
          <div className="flex items-center justify-between gap-6">
            <Link to="/" aria-label="KADAM, home" className="inline-block">
              <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
            </Link>
            <Link to="/bag" className="text-caption font-bold underline underline-offset-4 hover:text-mark">
              Back to your bag
            </Link>
          </div>

          <h1 className="co-title mt-10 font-display text-headline leading-none font-extrabold md:mt-14">
            <span className="inline-block overflow-clip pb-[0.12em] align-bottom">
              <span className="block">Last</span>
            </span>{' '}
            <span className="inline-block overflow-clip pb-[0.12em] align-bottom text-mark">
              <span className="block">step.</span>
            </span>
          </h1>

          {!ready && <p className="mt-10 text-lead text-soft" aria-busy="true">Getting your bag ready…</p>}

          {empty && (
            <div className="co-rise mt-10 max-w-xl">
              <p className="text-lead">Your bag is empty, so there is nothing to check out yet.</p>
              <div className="mt-8">
                <Button to="/shop">Find your pair</Button>
              </div>
            </div>
          )}

          {ready && !empty && (
            <form id="checkout" onSubmit={place} noValidate className="mt-10 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-10">
              <section aria-labelledby="where" className="lg:col-span-7 [--stair:0rem] md:[--stair:1.5rem]">
                <h2 id="where" className="co-rise font-display text-title font-bold">
                  Where should they go?
                </h2>

                {addresses.length > 0 && (
                  <div role="radiogroup" aria-labelledby="where" className="co-rise mt-6 grid gap-3 sm:grid-cols-2">
                    {[...addresses, { id: 'new' }].map((a) => (
                      <label key={a.id} className="group relative flex cursor-pointer gap-4 border-2 border-fg/25 p-4 hover:border-fg has-checked:border-mark">
                        <input type="radio" name="address" value={a.id} checked={chosen === a.id} onChange={() => setChosen(a.id)} className="mt-1 size-5 shrink-0 cursor-pointer appearance-none border-2 border-fg checked:border-mark checked:bg-mark checked:shadow-[inset_0_0_0_3px_var(--color-rice)]" />
                        <span className="min-w-0 text-caption">
                          {a.id === 'new' ? (
                            <span className="block text-body font-bold">A new address</span>
                          ) : (
                            <>
                              <span className="block text-body font-bold">{a.name}</span>
                              <span className="block">{[a.line1, a.line2].filter(Boolean).join(', ')}</span>
                              <span className="block">
                                {a.city}, {a.state} {a.pin}
                              </span>
                              <span className="block text-soft">{a.phone}</span>
                            </>
                          )}
                        </span>
                        <svg viewBox="0 0 24 18" aria-hidden="true" className="absolute top-3 right-3 w-5 scale-75 fill-mark opacity-0 transition-[opacity,scale] duration-300 ease-spring group-has-checked:scale-100 group-has-checked:opacity-100">
                          <path d="M0 18V12H8V6H16V0H24V18Z" />
                        </svg>
                      </label>
                    ))}
                  </div>
                )}
                {addresses.length > 0 && !isNew && (
                  <button type="button" onClick={() => forget(chosen)} className="co-rise mt-3 cursor-pointer py-1 text-caption font-bold underline underline-offset-4 hover:text-mark">
                    Forget this address
                  </button>
                )}

                <AnimatePresence initial={false}>
                  {isNew && (
                    <m.div key="new" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.35, ease: EASE.stride }} className="co-rise mt-8">
                      <p className="mb-5 text-caption text-soft">Use made-up details, not your real address or phone.</p>
                      <AddressForm values={values} errors={errors} onChange={onChange} onBlur={onBlur} />
                      {addresses.length < MOST_ADDRESSES ? (
                        <label className="mt-6 flex w-fit cursor-pointer items-center gap-3 text-caption font-bold">
                          <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="size-5 cursor-pointer appearance-none border-2 border-fg checked:border-mark checked:bg-mark checked:shadow-[inset_0_0_0_3px_var(--color-rice)]" />
                          Save this address for next time
                        </label>
                      ) : (
                        <p className="mt-6 text-caption text-soft">You keep {MOST_ADDRESSES} addresses already, so this one is used only for this order.</p>
                      )}
                    </m.div>
                  )}
                </AnimatePresence>
              </section>

              <aside aria-label="Your order" className="co-ledger on-indigo stepped mt-12 bg-surface p-8 [--notch:20px] lg:sticky lg:top-8 lg:col-span-5 lg:mt-0">
                <h2 className="text-caption text-soft">Your order, {pairsText(view.pairs)}</h2>
                <ul className="mt-4 grid gap-3 border-b border-fg/20 pb-5">
                  {lines.map((line) => (
                    <li key={`${line.slug}|${line.uk}|${line.design ?? ''}`} className="text-caption">
                      <div className="flex justify-between gap-4">
                        <span>
                          <span className="font-bold">{line.name}</span> · UK {line.uk}
                          {line.design && ' · your design'} · {line.qty} {line.qty === 1 ? 'pair' : 'pairs'}
                        </span>
                        <span className={`shrink-0 tabular-nums ${line.available ? '' : 'text-soft'}`}>{line.available ? rupees(line.lineTotal) : 'Not counted'}</span>
                      </div>
                      {line.problem && <p className="mt-1 font-bold text-saffron">{line.problem}</p>}
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 grid gap-2 text-caption">
                  <div className="flex justify-between gap-4">
                    <dt className="text-soft">Delivery</dt>
                    <dd>Free in this demo</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-soft">Payment</dt>
                    <dd>None: nothing is charged</dd>
                  </div>
                </dl>
                <p className="mt-6 text-caption text-soft">Total</p>
                <p className="font-display text-headline leading-none font-extrabold" aria-live="polite">
                  <Amount value={view.subtotal} format={rupees} />
                </p>

                {error && (
                  <div role="alert" className="co-error mt-6 border-2 border-saffron p-4 text-caption">
                    <p className="font-bold">{error.message}</p>
                    {error.problems?.length > 0 && (
                      <ul className="mt-2 list-inside list-disc">
                        {error.problems.map((p) => (
                          <li key={`${p.slug}${p.uk}`}>{p.problem}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <div className="mt-8">
                  {trouble ? (
                    <p className="text-caption font-bold">
                      Some pairs cannot be ordered right now.{' '}
                      <Link to="/bag" className="underline underline-offset-4 hover:text-saffron">
                        Change your bag
                      </Link>{' '}
                      to go on.
                    </p>
                  ) : (
                    <>
                      <Button type="submit" aria-busy={phase !== 'idle'} className="w-full [&>span]:text-center">
                        <span className="relative block overflow-hidden">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <m.span key={phase === 'idle' ? 'idle' : phase} className="block" initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '-110%' }} transition={{ duration: 0.3, ease: EASE.stride }}>
                              {phase === 'idle' ? 'Place demo order' : phase === 'placing' ? 'Placing your order…' : 'Order placed'}
                            </m.span>
                          </AnimatePresence>
                        </span>
                      </Button>
                      {/* The saffron step under the button fills while the server answers. */}
                      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden bg-fg/10">
                        <div className="co-fill h-full origin-left bg-saffron" style={{ transform: 'scaleX(0)' }} />
                      </div>
                    </>
                  )}
                  <p className="mt-3 text-caption text-soft">A demo: nothing is charged and nothing is sent.</p>
                </div>
              </aside>
            </form>
          )}
        </main>
      </LazyMotion>
      <Footer from="on-rice" />
    </div>
  );
}
