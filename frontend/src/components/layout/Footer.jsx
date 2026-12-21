import { useRef } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import Button from '../ui/Button.jsx';
import StairEdge from '../motion/StairEdge.jsx';
import Logo from '../brand/Logo.jsx';
import logo from '../../data/logo.json';

const CREDITS = [
  { title: 'Chelsea Boots Lowpoly', url: 'https://sketchfab.com/3d-models/chelsea-boots-lowpoly-4a0b039dfd8b4cee9da09dd893d5fae1', author: 'MalahovaVladislava' },
  { title: "Leather women's shoes", url: 'https://sketchfab.com/3d-models/leather-womens-shoes-31083c251dde4921b4ba2196698df4b0', author: 'SUSUSUBE' },
];

const LINKS = [
  ['/', 'Home'],
  ['/shop', 'Shop'],
  ['/customize', 'Make your own'],
  ['/lookbook', 'Lookbook'],
  ['/brand', 'The brand'],
  ['/size-guide', 'Size guide'],
  ['/bag', 'Bag'],
  ['/orders', 'Orders'],
  ['/login', 'Log in'],
];

// The letters of the name climb into place as the page ends, and hop when you point at them.
// `from` is the surface of the section above, `shoe` an optional picture: see StairEdge.
export default function Footer({ from = 'on-rice', shoe }) {
  const root = useRef(null);

  useGSAP(
    (_, contextSafe) => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        const name = root.current.querySelector('.name');
        gsap.from(name.children, {
          y: (i) => 50 + i * 30,
          ease: 'none',
          scrollTrigger: { trigger: name, start: 'top bottom', end: 'clamp(bottom 90%)', scrub: 0.5 },
        });
        // Scale, not y: the scroll animation above already owns y.
        const hop = contextSafe((e) => {
          if (e.target.tagName !== 'path') return;
          gsap
            .timeline({ defaults: { transformOrigin: '50% 100%' } })
            .to(e.target, { scaleY: 1.14, duration: 0.15 })
            .to(e.target, { scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
        });
        name.addEventListener('pointerover', hop);
        return () => name.removeEventListener('pointerover', hop);
      });
    },
    { scope: root },
  );

  return (
    <>
      <StairEdge from={from} to="on-indigo" shoe={shoe} />
      <footer ref={root} className="on-indigo overflow-clip relative bg-surface px-gutter pt-16 md:pt-20">
        <div className="flex flex-col gap-12 md:flex-row md:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8 md:flex-col md:gap-1">
              {LINKS.map(([to, label]) => (
                <li key={to}>
                  <Button to={to} quiet>
                    {label}
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="max-w-md text-caption text-soft">
            <p className="text-body text-fg">Demo project for portfolio purposes. Not a real store. No real orders or payments.</p>
            <p className="mt-4">
              Shoe model © 2021 Shopify,{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-mark">
                CC BY 4.0
              </a>
              , modified.
            </p>
            {/* The two Sketchfab models: CC BY asks for the title, the author and the licence. */}
            {CREDITS.map(({ title, url, author }) => (
              <p key={url}>
                <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-mark">
                  {title}
                </a>{' '}
                by {author}, CC BY 4.0, modified.
              </p>
            ))}
            <p>Anek and Figtree fonts, SIL Open Font License.</p>
          </div>
        </div>
        <Link to="/" aria-label="KADAM, home" className="mt-16 block pt-10 pb-gutter">
          <Logo drawing={logo.wordmark} className="name w-full text-mark" />
        </Link>
      </footer>
    </>
  );
}
