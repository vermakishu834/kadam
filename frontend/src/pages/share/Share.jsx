// A shared design (/d/<shareId>). It asks the server for the shoe and its colour code, then opens the
// customizer with them. The answer holds nothing about the person who saved it: no name, no title,
// no date. A deleted design or a hidden shoe says so calmly.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { findProduct } from '../../data/catalogue.js';
import Logo from '../../components/brand/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import Footer from '../../components/layout/Footer.jsx';
import logo from '../../data/logo.json';

const WORDS = {
  loading: ['Opening a', 'design.'],
  ended: ['This design', 'link has ended.'],
  failed: ['That did not', 'open.'],
};

export default function Share() {
  const { shareId } = useParams();
  const navigate = useNavigate();
  const root = useRef(null);
  const [state, setState] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [reason, setReason] = useState(''); // what the server said, when it did answer

  useEffect(() => {
    let here = true;
    setState('loading');
    api(`/share/${encodeURIComponent(shareId)}`).then(
      ({ design }) => {
        // The shell keeps this page while the next one slides in: never pull a visitor back.
        if (!here || window.location.pathname.replace(/\/$/, '') !== `/d/${shareId}`) return;
        const product = findProduct(design.slug);
        if (!product) return setState('ended');
        navigate(`/customize/${product.slug}?c=${encodeURIComponent(design.code)}`, { replace: true });
      },
      // 400: not the shape of a link at all. 404: deleted, or the shoe is hidden.
      (err) => {
        if (!here) return;
        setReason(err.status ? err.message : ''); // status 0: the network failed
        setState(err.status === 404 || err.status === 400 ? 'ended' : 'failed');
      },
    );
    return () => {
      here = false;
    };
  }, [shareId, attempt]);

  useGSAP(
    () => {
      const delay = enterDelay();
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        gsap.fromTo('.share-line > *', { yPercent: 115, y: 0 }, { yPercent: 0, duration: 0.6, stagger: 0.1, delay });
        const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
        gsap.to('.share-line:first-child', { xPercent: -6, ease: 'none', scrollTrigger: scrub });
        gsap.to('.share-line:last-child', { xPercent: 4, ease: 'none', scrollTrigger: scrub });
      });
      mm.add(REDUCED, () => gsap.from('.share-line', { opacity: 0, duration: 0.3, delay }));
    },
    { scope: root, dependencies: [state], revertOnUpdate: true },
  );

  return (
    <div ref={root}>
      <title>{`${state === 'ended' ? 'Design link ended' : 'Shared design'}, KADAM`}</title>
      <meta name="robots" content="noindex" />
      <main className="on-rice flex min-h-svh flex-col overflow-clip bg-surface px-gutter pt-8 pb-section md:pt-10">
        <Link to="/" aria-label="KADAM, home" className="inline-block self-start">
          <Logo drawing={logo.horizontal} className="w-36 md:w-44" />
        </Link>
        <div className="my-auto pt-16">
          <h1 aria-live="polite" className="font-display text-headline leading-none font-extrabold">
            {WORDS[state].map((words, i) => (
              <span key={`${state}${i}`} className={`share-line block overflow-clip pb-[0.12em] ${i ? 'text-mark' : ''}`}>
                <span className="block">{words}</span>
              </span>
            ))}
          </h1>
          {state === 'loading' && (
            <span aria-hidden="true" className="steps-wait mt-8 flex h-8 items-end gap-1">
              {[10, 21, 32].map((h) => (
                <span key={h} className="block w-3 bg-mark" style={{ height: h }} />
              ))}
            </span>
          )}
          {state === 'ended' && (
            <>
              <p className="mt-6 max-w-md text-lead">The design was deleted, or its shoe is no longer sold. You can make one of your own.</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <Button to="/customize/kesar">Open the customizer</Button>
                <Button to="/shop" quiet>
                  See all shoes
                </Button>
              </div>
            </>
          )}
          {state === 'failed' && (
            <>
              <p className="mt-6 max-w-md text-lead">{reason || 'The server did not answer.'} Your link is still good.</p>
              <div className="mt-8">
                <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer from="on-rice" />
    </div>
  );
}
