// Log in and sign up share this page. The form is a staircase: every field is one step forward, and a
// small clay stair (the logo's step) hops to the field you are on and, when you send, onto the button.
// The server does the real checks; the ones here only save a trip for obvious slips.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { nextPath, useAccount } from '../../stores/account.js';
import { useCart } from '../../stores/cart.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import logo from '../../data/logo.json';
import Field from './Field.jsx';

// Members' designs and wishlist: their code downloads only once someone is logged in.
const Saved = lazy(() => import('./Saved.jsx'));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bytes = (text) => new TextEncoder().encode(text).length;
const MARK = { w: 24, h: 18 }; // the marker's size in px

const MODES = {
  login: {
    title: 'Log in',
    heading: ['Step back', 'in.'],
    lead: 'Your bag, your orders and your saved designs are waiting.',
    fields: [
      { name: 'email', label: 'Email', type: 'email', autoComplete: 'username', inputMode: 'email', maxLength: 254 },
      { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', maxLength: 200 },
    ],
    send: 'Log in',
    sending: 'Logging in',
    switch: { text: 'New here?', label: 'Make an account', to: '/signup' },
  },
  signup: {
    title: 'Make an account',
    heading: ['Take the', 'first step.'],
    lead: 'One account keeps your bag, your orders and your designs together.',
    fields: [
      { name: 'name', label: 'Your name', autoComplete: 'name', maxLength: 60 },
      { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: 254 },
      { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', maxLength: 200, hint: 'At least 8 characters. Not your email. Don\'t reuse a real password.' },
    ],
    send: 'Make my account',
    sending: 'Making your account',
    switch: { text: 'Already have an account?', label: 'Log in', to: '/login' },
  },
};

// The same rules as the server, so the answer comes at once. The server still checks everything.
function problems(mode, { name, email, password }) {
  const found = {};
  if (mode === 'signup' && !name.trim()) found.name = 'Enter your name.';
  if (!EMAIL.test(email.trim())) found.email = 'Enter a valid email address.';
  if (mode === 'login' && !password) found.password = 'Enter your password.';
  if (mode === 'signup') {
    if (password.length < 8) found.password = 'Use at least 8 characters.';
    else if (bytes(password) > 72) found.password = 'Use at most 72 bytes (72 English letters, fewer in Hindi).';
    else if (password.toLowerCase() === email.trim().toLowerCase()) found.password = 'Do not use your email as the password.';
  }
  return found;
}

export default function AuthPage({ mode }) {
  const page = MODES[mode];
  const root = useRef(null);
  const stairs = useRef(null);
  const marker = useRef(null);
  const navigate = useNavigate();
  const { search } = useLocation();
  const next = nextPath(search);
  const { status, user, check, logIn, signUp, logOut } = useAccount();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    check();
  }, [check]);

  const member = status === 'member' && user;

  // Where the marker stands for a step: 12 px left of the step, level with its field or button.
  const spotFor = (step) => {
    const box = stairs.current.getBoundingClientRect();
    const anchor = (step.querySelector('input, button[type="submit"]') ?? step).getBoundingClientRect();
    return { x: step.getBoundingClientRect().left - box.left - MARK.w - 12, y: anchor.top - box.top + anchor.height / 2 - MARK.h / 2 };
  };

  // The marker hops to a step: forward along x, and up and down in an arc on y.
  const { contextSafe } = useGSAP(
    () => {
      const delay = enterDelay();
      // Logged in, the page shows two buttons instead of the form: only animate what is there.
      const parts = member ? '.member-actions > *' : '.step-rise';
      if (!member) gsap.set(marker.current, spotFor(root.current.querySelector('.step')));
      gsap.matchMedia().add({ full: FULL_MOTION, reduced: REDUCED }, ({ conditions }) => {
        if (conditions.reduced) {
          gsap.from([parts, '.auth-aside', !member && '.stair-wipe'].filter(Boolean).join(', '), { opacity: 0, duration: 0.3, delay });
          return;
        }
        gsap.fromTo('.auth-line > *', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 1, stagger: 0.1, delay });
        gsap.fromTo('.auth-aside', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: delay + 0.4 });
        // The steps come up one after another, like stairs being laid.
        gsap.fromTo(
          parts,
          { clipPath: 'inset(0 0 100% 0)', y: 28 },
          { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.7, stagger: 0.1, delay: delay + 0.2, clearProps: 'clipPath' },
        );
        // Scroll: the two lines of the heading part.
        const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
        gsap.to('.auth-line:first-child', { xPercent: -6, ease: 'none', scrollTrigger: scrub });
        gsap.to('.auth-line:last-child', { xPercent: 4, ease: 'none', scrollTrigger: scrub });
        if (member) return;
        gsap.fromTo('.stair-wipe', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'push', delay: delay + 0.5 });
        gsap.fromTo(marker.current, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'spring', delay: delay + 0.7 });
        // ...and the saffron stairs rise to meet the footer.
        gsap.fromTo('.stair-drift', { yPercent: 0 }, { yPercent: -18, ease: 'none', scrollTrigger: scrub });
      });
    },
    { scope: root, dependencies: [mode, Boolean(member)], revertOnUpdate: true },
  );

  const hopTo = contextSafe((step) => {
    if (!step || !marker.current) return;
    const { x, y } = spotFor(step);
    if (window.matchMedia(REDUCED).matches) return gsap.set(marker.current, { x, y });
    const from = gsap.getProperty(marker.current, 'y');
    gsap.to(marker.current, { x, duration: 0.45, ease: 'push', overwrite: 'auto' });
    gsap.to(marker.current, { keyframes: { y: [from, Math.min(from, y) - 22, y], easeEach: 'sine.inOut' }, duration: 0.45, overwrite: 'auto' });
  });
  const hopToField = (input) => hopTo(input.closest('.step'));

  const shake = contextSafe((step) => {
    if (!step || window.matchMedia(REDUCED).matches) return;
    gsap.fromTo(step.querySelector('.step-shake') ?? step, { x: 0 }, { keyframes: { x: [0, -10, 9, -6, 4, 0] }, duration: 0.45, ease: 'none' });
  });

  // After a failed try: focus the first field with a problem (screen readers then read its error).
  const fail = (found) => {
    const first = page.fields.find(({ name }) => found[name]);
    const input = first && root.current.querySelector(`input[name="${first.name}"]`);
    if (input) {
      input.focus();
      shake(input.closest('.step'));
    } else shake(root.current.querySelector('.send-step'));
  };

  const change = (name, value) => {
    setValues((now) => ({ ...now, [name]: value }));
    // Once a try has failed, a fixed field loses its error as soon as it is right.
    if (tried && errors[name] && !problems(mode, { ...values, [name]: value })[name]) setErrors(({ [name]: _, ...rest }) => rest);
  };
  const blur = (name) => {
    if (tried) setErrors((now) => ({ ...now, [name]: problems(mode, values)[name] }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const found = problems(mode, values);
    setTried(true);
    setErrors(found);
    setGeneral('');
    if (Object.keys(found).length) return fail(found);
    setBusy(true);
    hopTo(root.current.querySelector('.send-step'));
    try {
      await (mode === 'login' ? logIn(values) : signUp(values));
      useCart.getState().load(); // the pairs in this browser move into the account now
      navigate(next, { replace: true });
    } catch (err) {
      const fields = { ...err.fields };
      if (mode === 'signup' && err.status === 409) fields.email = err.message;
      if (mode === 'login' && err.status === 401) setValues((now) => ({ ...now, password: '' }));
      setErrors(fields);
      setGeneral(Object.keys(fields).length ? '' : err.message);
      fail(fields);
    } finally {
      setBusy(false);
    }
  };

  const steps = page.fields.length + 1; // the button is the last step
  const indent = (i) => ({ marginLeft: `calc(var(--stair) * ${i})`, width: `calc(100% - var(--stair) * ${steps - 1})` });

  return (
    <div ref={root}>
      <title>{`${member ? 'Your account' : page.title}, KADAM`}</title>
      <main className="on-rice overflow-clip bg-surface px-gutter pt-8 pb-0 md:pt-10">
        <Link to="/" aria-label="KADAM, home" className="inline-block">
          <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
        </Link>

        <div className="mt-10 flex flex-col gap-12 md:mt-14 lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-10">
          <h1 className="font-display text-headline leading-none font-extrabold lg:col-span-6 lg:row-start-1">
            {member ? (
              <>
                <span className="auth-line block overflow-clip pb-[0.12em]"><span className="block">You are in,</span></span>
                <span className="auth-line block overflow-clip pb-[0.12em] text-mark"><span className="block">{user.name.split(' ')[0]}.</span></span>
              </>
            ) : (
              <>
                <span className="auth-line block overflow-clip pb-[0.12em]"><span className="block">{page.heading[0]}</span></span>
                <span className="auth-line block overflow-clip pb-[0.12em] text-mark"><span className="block">{page.heading[1]}</span></span>
              </>
            )}
          </h1>

          {member ? (
            <div className="member-actions flex flex-wrap items-center gap-x-8 gap-y-4 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:self-end">
              <Button to={next}>Continue</Button>
              {user.role === 'admin' && (
                <Button to="/admin" quiet>
                  Back office
                </Button>
              )}
              <Button quiet onClick={logOut}>
                Log out
              </Button>
              <p className="w-full text-caption text-soft">Logged in as {user.email}.</p>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={submit}
              aria-label={page.title}
              className="relative lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1"
            >
              <div ref={stairs} className="relative pl-10 [--stair:1rem] sm:[--stair:2rem] lg:[--stair:3rem]">
                {/* The marker: the logo's three-step stair, 24 across and 18 up. */}
                <svg
                  ref={marker}
                  aria-hidden="true"
                  viewBox="0 0 24 18"
                  className="pointer-events-none absolute top-0 left-0 h-[18px] w-6 fill-mark"
                >
                  <path d="M0 18V12H8V6H16V0H24V18Z" />
                </svg>
                <div className="flex flex-col gap-6">
                  {page.fields.map((field, i) => (
                    <div key={field.name} className="step" style={indent(i)}>
                      <Field
                        {...field}
                        value={values[field.name]}
                        error={errors[field.name]}
                        onChange={change}
                        onBlur={blur}
                        onFocus={(e) => hopToField(e.target)}
                      />
                    </div>
                  ))}
                  <div className="step send-step" style={indent(page.fields.length)}>
                    <div className="step-rise">
                      <div className="step-shake">
                        {general && (
                          <p role="alert" className="pb-4 text-caption font-bold text-alert">
                            {general}
                          </p>
                        )}
                        <Button type="submit" busy={busy} className="w-full [&>span]:text-center">
                          {busy ? `${page.sending}…` : page.send}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* The stairs go on past the button: saffron, down to the footer. */}
              {/* Layers, one motion each: drift (scroll) > shape (still) > wipe (entrance clip-path). */}
              <div aria-hidden="true" className="stair-drift mt-12 -mr-gutter ml-auto h-24 w-[70%] will-change-transform md:h-36">
                <div className="size-full [clip-path:polygon(0_0,34%_0,34%_34%,67%_34%,67%_67%,100%_67%,100%_100%,0_100%)]">
                  <div className="stair-wipe size-full bg-saffron" />
                </div>
              </div>
            </form>
          )}

          <div className="auth-aside max-w-md lg:col-span-5 lg:row-start-2">
            <p className="text-lead">{member ? 'Your bag and saved designs now follow you to any device.' : page.lead}</p>
            {!member && (
              <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
                <span className="text-soft">{page.switch.text}</span>
                <Button to={`${page.switch.to}${search}`} quiet>
                  {page.switch.label}
                </Button>
              </p>
            )}
            <p className="mt-6 text-caption text-soft">A demo store: no emails are sent and nothing is ever charged.</p>
          </div>
        </div>
        {member && (
          <Suspense fallback={null}>
            <Saved />
          </Suspense>
        )}
      </main>
      <Footer from="on-rice" />
    </div>
  );
}
