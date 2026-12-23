// What a member kept: designs from the customizer and shoes on the wishlist, on the /login page.
// Layers of a row: li (Flip when a row above leaves) > .saved-rise (entrance, removal wipe) >
// .saved-drift (scroll) > img (CSS hover zoom). Titles are the visitor's own text: rendered as text.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import { gsap, useGSAP, ScrollTrigger, FULL_MOTION, REDUCED } from '../../motion/gsap.js';
import { Flip } from '../../motion/flip.js';
import { api } from '../../lib/api.js';
import { findProduct, picture, rupees, sideHeight } from '../../data/catalogue.js';
import { partsOf, readDesign } from '../../data/design.js';
import { useAccount } from '../../stores/account.js';
import { changedParts } from '../../components/shop/DesignParts.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import ShareLink from '../../components/ui/ShareLink.jsx';

const TEXT_BUTTON = 'cursor-pointer py-3 text-body font-bold underline underline-offset-4 hover:text-mark';

// The login ran out: stop looking logged in (the same as the heart does).
const expired = (err) => {
  if (err.status === 401) useAccount.setState({ user: null, status: 'guest' });
};

// Every design needs its own name, or two rows get the same "Delete ..." button: later ones with a
// name already taken get a number, counted from the oldest.
function labelled(designs) {
  const used = new Set();
  return [...designs]
    .reverse()
    .map((design) => {
      const base = design.title || `${design.name} design`;
      let label = base;
      for (let n = 2; used.has(label); n++) label = `${base} (${n})`; // a title may itself end in "(2)"
      used.add(label);
      return { design, label };
    })
    .reverse();
}

// The design's colours, one block per part, in the order of the model's parts.
function Strip({ product, code }) {
  const colours = readDesign(product, code);
  const says = changedParts(product.slug, code)
    .map(({ part, swatch }) => `${part.label} ${swatch?.name ?? 'custom'}`)
    .join(', ');
  return (
    <span role="img" aria-label={`Changed: ${says}`} className="mt-3 flex max-w-72 border-2 border-fg">
      {partsOf(product).map(({ id }) => (
        <span key={id} className="h-5 flex-1" style={{ background: colours[id] }} />
      ))}
    </span>
  );
}

function DesignRow({ design, label, onRename, onDelete }) {
  const product = findProduct(design.slug);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const renameButton = useRef(null);

  const done = () => {
    flushSync(() => setEditing(false));
    renameButton.current.focus();
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onRename(design, title);
      done();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li data-flip-id={design.id} className="saved-row border-t-2 border-fg/20">
      <div className="saved-rise py-6">
        <h3 className="font-display text-title leading-tight font-bold break-words">{label}</h3>
        <p className="mt-1 text-caption text-soft">{design.available ? design.name : `${design.name}. No longer sold, so it cannot be opened or shared.`}</p>
        {product && <Strip product={product} code={design.code} />}
        {editing ? (
          <form onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && done()} className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <input
              autoFocus
              value={title}
              maxLength={40}
              onChange={(e) => setTitle(e.target.value)}
              aria-label={`Name for ${label}`}
              className="h-11 w-full max-w-72 border-2 border-fg bg-surface px-3 text-body text-fg"
            />
            <button type="submit" className={TEXT_BUTTON}>
              {busy ? 'Saving…' : 'Save name'}
            </button>
            <button type="button" onClick={done} className={TEXT_BUTTON}>
              Cancel
            </button>
            {error && (
              <p role="alert" className="w-full text-caption font-bold text-alert">
                {error}
              </p>
            )}
          </form>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-x-6">
            {design.available && (
              <>
                <Button quiet to={`/customize/${design.slug}?c=${design.code}`} aria-label={`Open ${label}`}>
                  Open
                </Button>
                <ShareLink shareId={design.shareId} name={label} />
              </>
            )}
            <button ref={renameButton} type="button" aria-label={`Rename ${label}`} onClick={() => (setTitle(design.title), setEditing(true))} className={TEXT_BUTTON}>
              Rename
            </button>
            <button type="button" aria-label={`Delete ${label}`} onClick={() => onDelete({ ...design, label })} className={TEXT_BUTTON}>
              Delete
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function WishRow({ shoe, onRemove }) {
  const local = findProduct(shoe.slug);
  const [error, setError] = useState('');
  const remove = async () => {
    setError('');
    try {
      await onRemove(shoe);
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <li data-flip-id={shoe.slug} className="saved-row border-t-2 border-fg/20">
      <div className="saved-rise flex items-center gap-4 py-5 sm:gap-6">
        {/* A second way to the same page: the "Open" link below is the one for the keyboard. */}
        <Link to={`/product/${shoe.slug}`} tabIndex={-1} aria-hidden="true" className={`${local?.surface ?? 'on-rice'} group grid aspect-square w-28 shrink-0 place-items-center overflow-hidden bg-surface sm:w-36`}>
          {local && (
            <span className="saved-drift block w-[88%]">
              <img src={picture(shoe.slug)} width="900" height={sideHeight(local.type)} alt="" loading="lazy" className="w-full transition-transform duration-500 ease-spring group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
            </span>
          )}
        </Link>
        <div className="min-w-0">
          <h3 className="font-display text-title leading-tight font-bold">{shoe.name}</h3>
          <p className="font-bold tabular-nums">{rupees(shoe.price)}</p>
          <div className="flex flex-wrap items-center gap-x-6">
            <Button quiet to={`/product/${shoe.slug}`} aria-label={`Open ${shoe.name}`}>
              Open
            </Button>
            <button type="button" aria-label={`Remove ${shoe.name} from the wishlist`} onClick={remove} className={TEXT_BUTTON}>
              Remove
            </button>
          </div>
          {error && (
            <p role="alert" className="text-caption font-bold text-alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Saved() {
  const root = useRef(null);
  const [data, setData] = useState(null); // { designs, wishes }
  const [failed, setFailed] = useState('');
  const [doomed, setDoomed] = useState(null); // the design being asked about
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [said, setSaid] = useState('');

  const load = () => {
    setFailed('');
    Promise.all([api('/designs'), api('/wishlist')]).then(
      ([{ designs }, { products }]) => setData({ designs, wishes: products }),
      (err) => (expired(err), setFailed(err.message)),
    );
  };
  useEffect(load, []);

  const { contextSafe } = useGSAP(
    () => {
      if (!data) return;
      const mm = gsap.matchMedia();
      mm.add(FULL_MOTION, () => {
        gsap.fromTo(
          '.saved-rise',
          { clipPath: 'inset(0 0 100% 0)', y: 28 },
          { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.6, stagger: { amount: 0.4 }, clearProps: 'clipPath,transform', scrollTrigger: { trigger: root.current, start: 'top 90%' } },
        );
        gsap.utils.toArray('.saved-title').forEach((title, i) => {
          gsap.fromTo(title, { x: i ? 40 : -24 }, { x: 0, ease: 'none', scrollTrigger: { trigger: title, start: 'top bottom', end: 'top 35%', scrub: 0.6 } });
        });
        gsap.utils.toArray('.saved-drift').forEach((shoe) => {
          gsap.fromTo(shoe, { y: 10 }, { y: -10, ease: 'none', scrollTrigger: { trigger: shoe, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      });
      mm.add(REDUCED, () => gsap.from('.saved-rise', { opacity: 0, duration: 0.3 }));
      ScrollTrigger.refresh(); // the page just grew
    },
    { scope: root, dependencies: [Boolean(data)] },
  );

  // A row wipes away, then the rows below slide up into its place (Flip), as in the bag.
  const leave = contextSafe((list, id, drop, words) => {
    const item = root.current.querySelector(`[data-list="${list}"] [data-flip-id="${CSS.escape(id)}"] .saved-rise`);
    const after = () => {
      const moving = () => root.current.querySelectorAll('.saved-row');
      const animate = !window.matchMedia(REDUCED).matches;
      const state = animate && Flip.getState(moving());
      flushSync(drop);
      if (animate) Flip.from(state, { duration: 0.4, ease: 'push', targets: moving() });
      // The button that had the focus is gone: put it on the list's heading.
      root.current.querySelector(`[data-list="${list}"] h2`).focus({ preventScroll: true });
      setSaid(words);
      ScrollTrigger.refresh();
    };
    if (!item || window.matchMedia(REDUCED).matches) return after();
    gsap.to(item, { clipPath: 'inset(0 0 0 100%)', duration: 0.25, ease: 'exit', onComplete: after });
  });

  const rename = async (design, title) => {
    const { design: saved } = await api(`/designs/${design.id}`, { method: 'PATCH', body: { title } }).catch((err) => {
      expired(err);
      throw err;
    });
    setData((now) => ({ ...now, designs: now.designs.map((d) => (d.id === saved.id ? saved : d)) }));
    setSaid('Name saved.');
  };

  const remove = async () => {
    if (busy) return;
    const { id } = doomed;
    setBusy(true);
    setDeleteError('');
    try {
      // 404: already deleted somewhere else, which is what was wanted.
      await api(`/designs/${id}`, { method: 'DELETE' }).catch((err) => {
        if (err.status !== 404) throw err;
      });
      flushSync(() => setDoomed(null));
      leave('designs', id, () => setData((now) => ({ ...now, designs: now.designs.filter((d) => d.id !== id) })), 'Design deleted.');
    } catch (err) {
      expired(err);
      setDeleteError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // The row leaves only after the server has removed the shoe: if it refuses, the row stays.
  const removing = useRef(new Set());
  const unwish = async (shoe) => {
    if (removing.current.has(shoe.slug)) return;
    removing.current.add(shoe.slug);
    try {
      await api(`/wishlist/${shoe.slug}`, { method: 'DELETE' });
      leave('wishes', shoe.slug, () => setData((now) => ({ ...now, wishes: now.wishes.filter((w) => w.slug !== shoe.slug) })), `${shoe.name} removed from your wishlist.`);
    } catch (err) {
      expired(err);
      throw err; // the row says it
    } finally {
      removing.current.delete(shoe.slug);
    }
  };

  return (
    <div ref={root} className="pt-section">
      <p className="sr-only" role="status">
        {said}
      </p>
      {failed && (
        <div role="alert" className="mb-8 flex max-w-2xl flex-wrap items-center gap-x-6 gap-y-2 border-2 border-alert p-5 text-caption">
          <p className="font-bold text-alert">{failed}</p>
          <button type="button" onClick={load} className="cursor-pointer font-bold underline underline-offset-4">
            Try again
          </button>
        </div>
      )}
      {!data && !failed && (
        <div aria-busy="true" aria-label="Loading your saved things" className="grid gap-6 lg:w-2/3">
          <div className="h-10 w-1/2 bg-fg/8" />
          <div className="h-24 bg-fg/8" />
        </div>
      )}
      {data && (
        // Two flights of the staircase: the wishlist starts one step lower.
        <div className="flex flex-col gap-section lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-10">
          <section data-list="designs" aria-labelledby="designs-title" className="lg:col-span-6">
            <h2 id="designs-title" tabIndex={-1} className="saved-title pb-4 font-display text-headline leading-none font-extrabold outline-offset-4">
              Your designs
            </h2>
            {data.designs.length ? (
              <ul className="border-b-2 border-fg">
                {labelled(data.designs).map(({ design, label }) => (
                  <DesignRow key={design.id} design={design} label={label} onRename={rename} onDelete={(d) => (setDeleteError(''), setDoomed(d))} />
                ))}
              </ul>
            ) : (
              <div className="saved-rise border-t-2 border-fg/20 pt-6">
                <p className="text-lead">No designs yet. Colour a shoe your way and press "Save design".</p>
                <div className="mt-6">
                  <Button to="/customize">Make a shoe yours</Button>
                </div>
              </div>
            )}
          </section>
          <section data-list="wishes" aria-labelledby="wishes-title" className="lg:col-span-5 lg:col-start-8 lg:mt-24">
            <h2 id="wishes-title" tabIndex={-1} className="saved-title pb-4 font-display text-headline leading-none font-extrabold text-mark outline-offset-4">
              Wishlist
            </h2>
            {data.wishes.length ? (
              <ul className="border-b-2 border-fg">
                {data.wishes.map((shoe) => (
                  <WishRow key={shoe.slug} shoe={shoe} onRemove={unwish} />
                ))}
              </ul>
            ) : (
              <div className="saved-rise border-t-2 border-fg/20 pt-6">
                <p className="text-lead">Nothing here yet. Press the heart on a shoe to keep it.</p>
                <div className="mt-6">
                  <Button to="/shop" quiet>
                    See all shoes
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(doomed)}
        title="Delete this design?"
        confirm="Delete"
        keep="Keep it"
        busy={busy}
        error={deleteError}
        onConfirm={remove}
        onClose={() => setDoomed(null)}
      >
        {doomed && `"${doomed.label}" leaves your account and its share link stops working.`}
      </ConfirmDialog>
    </div>
  );
}
