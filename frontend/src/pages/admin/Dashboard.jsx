// /admin: how the demo shop stands today, read like a ledger. Every number comes from the server
// (GET /api/admin/stats), worked out from the orders in the database; emails arrive masked.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gsap, useGSAP, FULL_MOTION, ScrollTrigger } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { rupees } from '../../data/catalogue.js';
import { STEPS, statusWord, placedDay } from '../../components/shop/StatusStairs.jsx';
import AdminFrame from './AdminFrame.jsx';
import DayChart from './DayChart.jsx';
import { useAdmin } from './useAdmin.js';

const STATUS_ORDER = [...STEPS.map(([id]) => id), 'cancelled'];

// A ruled row that tints under the pointer: the tint is its own layer, so only its opacity moves.
function Row({ children, className = '' }) {
  return (
    <li className={`ad-row group relative border-b border-fg/15 ${className}`}>
      <span aria-hidden="true" className="absolute inset-0 bg-fg/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
      <div className="relative flex items-baseline gap-4 py-3">{children}</div>
    </li>
  );
}

function Section({ title, children, className = '' }) {
  return (
    <section className={`ad-fade ${className}`}>
      <h2 className="border-b-2 border-fg pb-2 font-display text-title font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const access = useAdmin();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const root = useRef(null);

  useEffect(() => {
    if (access !== 'admin') return;
    api('/admin/stats').then(setStats, (err) => setError(err.message));
  }, [access]);

  useGSAP(
    () => {
      if (!stats) return;
      ScrollTrigger.refresh(); // the page just grew: the header's compact point can now be reached
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.ad-fade', { opacity: 0, y: 12, duration: 0.3, ease: 'stride', stagger: 0.06, delay: enterDelay(), clearProps: 'transform,opacity' });
      });
    },
    { scope: root, dependencies: [stats] },
  );

  const most = stats ? Math.max(1, ...Object.values(stats.byStatus)) : 1;

  return (
    <AdminFrame title="Dashboard">
      <div ref={root}>
        <h1 className="font-display text-headline leading-none font-extrabold">The shop today.</h1>
        <p className="mt-3 max-w-xl text-body text-soft">Demo numbers from demo orders: nothing was paid and nothing is sent.</p>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {error}
          </p>
        )}
        {!stats && !error && (
          <p className="mt-10 text-lead text-soft" aria-busy="true">
            Counting…
          </p>
        )}

        {stats && (
          <>
            {/* The four figures as one ruled ledger line. */}
            <dl className="ad-fade mt-10 grid grid-cols-2 border-y-2 border-fg lg:grid-cols-4">
              {[
                ['Revenue (demo)', rupees(stats.revenue)],
                ['Orders', stats.orders.toLocaleString('en-IN')],
                ['Customers', stats.customers.toLocaleString('en-IN')],
                ['Shoes on sale', stats.products.toLocaleString('en-IN')],
              ].map(([term, value], i) => (
                <div key={term} className={`@container flex min-w-0 flex-col-reverse gap-1 px-4 py-5 ${i % 2 ? 'border-l border-fg/15' : ''} ${i === 2 ? 'max-lg:border-t max-lg:pl-0 lg:border-l' : ''} ${i === 3 ? 'max-lg:border-t' : ''} ${i === 0 ? 'pl-0' : ''}`}>
                  <dt className="text-caption font-semibold text-soft">{term}</dt>
                  {/* One line in its column: a long figure shrinks, a short one stays headline size. The dd keeps
                      the headline size, so all four still sit on one baseline. */}
                  <dd className="font-display text-headline leading-none font-bold whitespace-nowrap tabular-nums">
                    <span className="text-[length:min(1em,190cqi/var(--chars))]" style={{ '--chars': value.length }}>
                      {value}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>

            <Section title="The last 14 days" className="mt-14">
              <DayChart days={stats.days} />
            </Section>

            <div className="mt-14 grid gap-14 lg:grid-cols-2">
              <Section title="Orders by status">
                <ul>
                  {STATUS_ORDER.map((status) => (
                    <Row key={status}>
                      <span className="w-24 shrink-0 text-body font-semibold">{statusWord(status)}</span>
                      <span aria-hidden="true" className="relative h-2 flex-1 self-center">
                        <span className={`absolute inset-y-0 left-0 block ${status === 'cancelled' ? 'bg-fg/30' : 'bg-indigo'}`} style={{ width: `${(stats.byStatus[status] / most) * 100}%` }} />
                      </span>
                      <span className="w-10 text-right font-display text-title font-bold tabular-nums">{stats.byStatus[status]}</span>
                    </Row>
                  ))}
                </ul>
              </Section>

              <Section title="Best sellers">
                {stats.top.length ? (
                  <ol>
                    {stats.top.map(({ slug, name, pairs, revenue }, i) => (
                      <Row key={slug}>
                        <span className="w-6 text-caption text-soft tabular-nums">{i + 1}</span>
                        <Link to={`/product/${slug}`} className="flex-1 font-display text-title font-bold hover:text-mark">
                          {name}
                        </Link>
                        <span className="text-caption text-soft tabular-nums">
                          {pairs} {pairs === 1 ? 'pair' : 'pairs'}
                        </span>
                        <span className="w-24 text-right font-semibold tabular-nums">{rupees(revenue)}</span>
                      </Row>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-4 text-soft">Nothing sold yet.</p>
                )}
              </Section>

              <Section title="Running low">
                {stats.lowStock.length ? (
                  <ul>
                    {stats.lowStock.map(({ slug, name, uk, stock }) => (
                      <Row key={`${slug}-${uk}`}>
                        <span className="flex-1 font-semibold">{name}</span>
                        <span className="text-caption text-soft tabular-nums">UK {uk}</span>
                        <span className={`w-24 text-right font-semibold tabular-nums ${stock === 0 ? 'text-alert' : ''}`}>{stock === 0 ? 'Sold out' : `${stock} left`}</span>
                      </Row>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-soft">Every size has more than 3 pairs.</p>
                )}
              </Section>

              <Section title="Newest orders">
                {stats.recent.length ? (
                  <ul>
                    {stats.recent.map(({ orderNo, status, placedAt, total, pairs, customer }) => (
                      <Row key={orderNo} className="[&>div]:grid [&>div]:grid-cols-[1fr_auto] [&>div]:gap-x-4 [&>div]:gap-y-1">
                        <span className="font-display text-body font-bold tracking-wide">{orderNo}</span>
                        <span className="text-right font-semibold tabular-nums">{rupees(total)}</span>
                        <span className="text-caption text-soft">
                          {customer} · {placedDay(placedAt)} · {pairs} {pairs === 1 ? 'pair' : 'pairs'}
                        </span>
                        <span className="text-right text-caption font-semibold">{statusWord(status)}</span>
                      </Row>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-soft">No orders yet.</p>
                )}
              </Section>
            </div>
          </>
        )}
      </div>
    </AdminFrame>
  );
}
