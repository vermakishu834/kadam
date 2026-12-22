// The frame of every back-office page: an indigo bar that compacts once you scroll (the logo
// shrinks, the bar slides up by its own padding), the tabs, and the page below on rice.
// Tabs arrive with their steps: products (6.3), orders and users (6.4), audit log (6.5).
import { useRef } from 'react';
import { Link, NavLink } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION } from '../../motion/gsap.js';
import Logo from '../../components/brand/Logo.jsx';
import logo from '../../data/logo.json';
import { useAdmin } from './useAdmin.js';

// [address, label, also active on the pages below it]
const TABS = [
  ['/admin', 'Dashboard', false],
  ['/admin/products', 'Shoes', true],
  ['/admin/orders', 'Orders', true],
  ['/admin/users', 'Customers', true],
  ['/admin/audit', 'Audit log', true],
];

export default function AdminFrame({ title, children }) {
  const access = useAdmin();
  const root = useRef(null);

  useGSAP(
    () => {
      if (access !== 'admin') return;
      // Full motion only: with reduced motion the bar simply stays as it is.
      if (!matchMedia(FULL_MOTION).matches) return;
      const compact = gsap
        .timeline({ paused: true, defaults: { duration: 0.3, ease: 'stride' } })
        .to('.ad-bar', { y: -14 }, 0)
        .to('.ad-logo', { scale: 0.82 }, 0);
      const trigger = ScrollTrigger.create({ start: 48, end: 'max', onEnter: () => compact.play(), onLeaveBack: () => compact.reverse() });
      return () => trigger.kill();
    },
    { scope: root, dependencies: [access] },
  );

  return (
    <div ref={root} className="on-rice min-h-svh bg-surface text-fg">
      <title>{access === 'not-admin' ? 'Not found, KADAM' : `${title}, KADAM back office`}</title>
      <header className="ad-bar on-indigo sticky top-0 z-30 bg-surface text-fg will-change-transform">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-gutter pt-7 pb-4 sm:gap-x-8">
          <Link to="/" aria-label="KADAM, home" className="ad-logo block origin-left">
            <Logo drawing={logo.horizontal} className="w-32" />
          </Link>
          {access === 'admin' && <p className="font-display text-lead font-bold text-mark sm:text-title">Back office</p>}
          {access === 'admin' && (
            <nav aria-label="Back office" className="flex flex-wrap gap-x-2 gap-y-1 max-lg:order-last max-lg:w-full max-sm:justify-between sm:gap-x-6 text-caption font-bold">
              {TABS.map(([to, label, below]) => (
                <NavLink key={to} to={to} end={!below} className="group relative py-2 aria-[current=page]:text-mark">
                  {label}
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-mark transition-transform duration-300 ease-push group-aria-[current=page]:scale-x-100" />
                </NavLink>
              ))}
            </nav>
          )}
          <Link to="/shop" className="ml-auto text-caption font-bold underline underline-offset-4 hover:text-mark">
            To the shop
          </Link>
        </div>
      </header>
      <main className="px-gutter pt-12 pb-24">
        {access === 'admin' ? (
          children
        ) : access === 'not-admin' ? (
          <div className="max-w-xl">
            <h1 className="font-display text-headline font-extrabold">Not found.</h1>
            <p className="mt-4 text-lead text-soft">There is nothing at this address.</p>
          </div>
        ) : (
          <p className="text-lead text-soft" aria-busy="true">
            Checking who you are…
          </p>
        )}
      </main>
    </div>
  );
}
