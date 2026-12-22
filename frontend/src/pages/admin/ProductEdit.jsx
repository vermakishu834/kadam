// /admin/products/:slug: change one shoe. What the catalogue owns (name, colours, 3D pictures) is
// shown but not editable; price, texts, the shop switch and stock per size are. Pictures upload
// one at a time (JPEG, PNG or WebP, 2 MB; the server checks the real type and renames the file).
// Motion: the saved note climbs in like the logo's steps, a new picture wipes up from its base,
// a removed one folds away before it leaves the list.
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import { enterDelay } from '../../motion/pageTransition.js';
import { api } from '../../lib/api.js';
import { picture, rupees } from '../../data/catalogue.js';
import Button from '../../components/ui/Button.jsx';
import AdminFrame from './AdminFrame.jsx';
import { useAdmin } from './useAdmin.js';

const MAX_PICTURES = 6;
const MAX_BYTES = 2 * 1024 * 1024;
const KINDS = ['image/jpeg', 'image/png', 'image/webp'];
const ONE = { sneaker: 'Sneaker', chelsea: 'Chelsea boot', loafer: 'Loafer' };

const formOf = (p) => ({ price: String(p.price), line: p.line, description: p.description, active: p.active, stock: Object.fromEntries(p.sizes.map(({ uk, stock }) => [uk, String(stock)])) });

// The same rules as the server (schemas/product.js), so most mistakes are named before sending.
function problems(form) {
  const found = {};
  const price = Number(form.price);
  if (!/^\d+$/.test(form.price) || price < 1 || price > 100_000) found.price = 'A whole number of rupees, from 1 to 1,00,000.';
  if (!form.line.trim()) found.line = 'Write one line about the shoe.';
  if (form.line.length > 120) found.line = 'At most 120 characters.';
  if (!form.description.trim()) found.description = 'Write a description.';
  if (form.description.length > 600) found.description = 'At most 600 characters.';
  if (Object.values(form.stock).some((n) => !/^\d+$/.test(n) || Number(n) > 10_000)) found.stock = 'Stock is a whole number from 0 to 10,000 for each size.';
  return found;
}

function TextField({ label, error, hint, multiline, ...input }) {
  const Tag = multiline ? 'textarea' : 'input';
  const id = `f-${input.name}`;
  return (
    <div>
      <label htmlFor={id} className="block pb-2 text-caption font-bold">
        {label}
      </label>
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={`block w-full rounded-none border-2 bg-surface px-3 text-body text-fg caret-mark ${multiline ? 'min-h-36 py-3' : 'h-12'} ${error ? 'border-alert' : 'border-fg'}`} {...input} />
      {hint && !error && (
        <p id={`${id}-hint`} className="pt-2 text-caption text-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="pt-2 text-caption font-bold text-alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ProductEdit() {
  const access = useAdmin();
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(0); // counts saves, so the note climbs in again each time
  const [same, setSame] = useState(false); // Save was pressed with nothing to send
  const [uploading, setUploading] = useState(false);
  const [pictureNote, setPictureNote] = useState('');
  const [fresh, setFresh] = useState(null); // the picture just added, for its entrance
  const [arming, setArming] = useState(null); // the picture whose Remove asks to be pressed again
  const [over, setOver] = useState(false); // a file is dragged over the drop area
  const root = useRef(null);
  const fileInput = useRef(null);

  useEffect(() => {
    if (access !== 'admin') return;
    api(`/admin/products/${slug}`).then(
      ({ product: p }) => (setProduct(p), setForm(formOf(p))),
      (err) => setGeneral(err.status === 404 ? 'There is no shoe with that name.' : err.message),
    );
  }, [access, slug]);

  useGSAP(
    () => {
      if (!product) return;
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.ad-fade', { opacity: 0, y: 12, duration: 0.3, ease: 'stride', stagger: 0.05, delay: enterDelay(), clearProps: 'transform,opacity' });
      });
    },
    { scope: root, dependencies: [Boolean(product)] },
  );

  // A new picture wipes up from its base.
  useGSAP(
    () => {
      if (!fresh) return;
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.fromTo(`[data-pic="${CSS.escape(fresh)}"]`, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'push', clearProps: 'clipPath' });
      });
    },
    { scope: root, dependencies: [fresh] },
  );

  const dirty = product && form && JSON.stringify(formOf(product)) !== JSON.stringify(form);
  const change = (name, value) => {
    setForm((now) => ({ ...now, [name]: value }));
    setSame(false);
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    const found = problems(form);
    setErrors(found);
    setGeneral('');
    if (Object.keys(found).length) return root.current.querySelector('[aria-invalid="true"]')?.focus();
    // Only what was changed here is sent, so an old tab cannot put back an older price or show a
    // hidden shoe again. Each changed size carries the stock the form showed (`was`).
    const typed = { price: Number(form.price), line: form.line.trim(), description: form.description.trim(), active: form.active };
    const fields = Object.fromEntries(Object.entries(typed).filter(([key, value]) => value !== product[key]));
    const sizes = product.sizes.map(({ uk, stock }) => ({ uk, stock: Number(form.stock[uk]), was: stock })).filter((s) => s.stock !== s.was);
    const body = { ...fields, ...(sizes.length && { sizes }) };
    const nothing = !Object.keys(body).length;
    setSame(nothing);
    if (nothing) return (setSaved(0), setForm(formOf(product)));
    setSaving(true);
    try {
      const patch = (body) => api(`/admin/products/${slug}`, { method: 'PATCH', body });
      const { product: p } = await patch(body).catch((err) => {
        // api() repeats a PATCH whose answer was lost, and the repeat gets 409. If the stock is already
        // what was sent, send the rest again without it, or just read the shoe if there is no rest.
        if (err.status !== 409 || !sizes.every((s) => err.details.some((d) => d.uk === s.uk && d.stock === s.stock))) throw err;
        return Object.keys(fields).length ? patch(fields) : api(`/admin/products/${slug}`);
      });
      setProduct(p);
      setForm(formOf(p));
      setSaved((n) => n + 1);
    } catch (err) {
      setSaved(0); // a refused save must not keep the earlier "Saved" note
      setErrors(err.fields ?? {});
      setGeneral(err.message);
      // The stock moved while the form was open: show the new numbers, keep everything else typed.
      if (err.status === 409) {
        const stock = Object.fromEntries(err.details.map((s) => [s.uk, s.stock]));
        const moved = product.sizes.filter((s) => s.stock !== stock[s.uk]);
        setProduct((now) => ({ ...now, sizes: err.details }));
        setForm((now) => ({ ...now, stock: { ...now.stock, ...Object.fromEntries(moved.map(({ uk }) => [uk, String(stock[uk])])) } }));
      }
    } finally {
      setSaving(false);
    }
  };

  const upload = async (file) => {
    setPictureNote('');
    if (!file) return;
    if (!KINDS.includes(file.type)) return setPictureNote('Use a JPEG, PNG or WebP picture.');
    if (file.size > MAX_BYTES) return setPictureNote('The picture is larger than 2 MB.');
    const body = new FormData();
    body.append('picture', file);
    setUploading(true);
    try {
      const { product: p } = await api(`/admin/products/${slug}/pictures`, { method: 'POST', body });
      setProduct((now) => ({ ...now, images: p.images })); // not the stock: the inputs still show the old one
      setFresh(p.images.at(-1));
      setPictureNote('Picture added.');
    } catch (err) {
      setPictureNote(err.message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const remove = async (url) => {
    if (arming !== url) return setArming(url); // first press asks; the second removes
    setArming(null);
    const name = url.split('/').pop().replace(/\.(jpg|png|webp)$/, '');
    const tile = root.current.querySelector(`[data-pic="${CSS.escape(url)}"]`);
    try {
      const request = api(`/admin/products/${slug}/pictures/${name}`, { method: 'DELETE' });
      if (tile && matchMedia(FULL_MOTION).matches) await gsap.to(tile, { opacity: 0, scale: 0.94, duration: 0.2, ease: 'exit' });
      const { product: p } = await request;
      setProduct((now) => ({ ...now, images: p.images }));
      setPictureNote('Picture removed.');
    } catch (err) {
      if (tile) gsap.set(tile, { clearProps: 'opacity,transform' });
      setPictureNote(err.message);
    }
  };

  // Pressing Remove once arms it for 3 seconds.
  useEffect(() => {
    if (!arming) return;
    const calm = setTimeout(() => setArming(null), 3000);
    return () => clearTimeout(calm);
  }, [arming]);

  return (
    <AdminFrame title={product ? product.name : 'Shoe'}>
      <div ref={root}>
        <Link to="/admin/products" className="text-caption font-bold underline underline-offset-4 hover:text-mark">
          All shoes
        </Link>
        {general && !product && <p role="alert" className="mt-8 font-display text-headline font-extrabold">{general}</p>}
        {!product && !general && (
          <p className="mt-10 text-lead text-soft" aria-busy="true">
            Fetching the shoe…
          </p>
        )}

        {product && form && (
          <>
            <header className="ad-fade mt-6 grid items-end gap-6 sm:grid-cols-[minmax(0,18rem)_1fr]">
              <span className={`${product.surface} block aspect-4/3 bg-surface`}>
                <img src={picture(product.slug)} alt={`${product.name}, side view`} className="size-full object-contain" />
              </span>
              <div>
                <p className="text-caption font-semibold text-soft">
                  {ONE[product.type]} · /{product.slug}
                </p>
                <h1 className="mt-1 font-display text-headline leading-none font-extrabold">{product.name}</h1>
                <p lang="hi" className="mt-1 font-display text-title text-soft">
                  {product.hindi}
                </p>
                <p className="mt-3 text-caption text-soft">Name, colours and 3D pictures come from the catalogue (products.json and its scripts).</p>
              </div>
            </header>

            <form noValidate onSubmit={save} className="mt-12 grid gap-14 lg:grid-cols-[1fr_1fr]">
              <section className="ad-fade grid content-start gap-6">
                <h2 className="border-b-2 border-fg pb-2 font-display text-title font-bold">In the shop</h2>
                <TextField label="Price, ₹" name="price" inputMode="numeric" value={form.price} onChange={(e) => change('price', e.target.value.trim())} error={errors.price} hint={/^\d+$/.test(form.price) ? `Shows as ${rupees(Number(form.price))}.` : undefined} />
                <TextField label="Line" name="line" value={form.line} maxLength={120} onChange={(e) => change('line', e.target.value)} error={errors.line} hint={`${form.line.length} of 120 characters, on the shop card.`} />
                <TextField label="Description" name="description" multiline value={form.description} maxLength={600} onChange={(e) => change('description', e.target.value)} error={errors.description} hint={`${form.description.length} of 600 characters, on the product page.`} />
                <label className="flex cursor-pointer items-center gap-4">
                  <input type="checkbox" checked={form.active} onChange={(e) => change('active', e.target.checked)} className="peer sr-only" />
                  {/* A switch drawn as one step: the block climbs to the right when on. */}
                  <span aria-hidden="true" className="relative block h-8 w-14 shrink-0 border-2 border-fg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current">
                    <span className={`absolute top-0.5 left-0.5 block size-6 transition-transform duration-300 ease-spring motion-reduce:transition-none ${form.active ? 'translate-x-6 bg-indigo' : 'bg-fg/40'}`} />
                  </span>
                  <span>
                    <span className="block font-bold">{form.active ? 'Sold in the shop' : 'Hidden from the shop'}</span>
                    <span className="block text-caption text-soft">Hidden shoes stay in old orders and bags, but cannot be bought.</span>
                  </span>
                </label>
              </section>

              <section className="ad-fade grid content-start gap-6">
                <h2 className="border-b-2 border-fg pb-2 font-display text-title font-bold">Stock</h2>
                <fieldset aria-describedby={errors.stock ? 'stock-error' : undefined}>
                  <legend className="pb-3 text-caption font-bold">Pairs left in each UK size</legend>
                  <div className="grid grid-cols-4 gap-3 sm:grid-cols-7 lg:grid-cols-4 xl:grid-cols-7">
                    {product.sizes.map(({ uk }) => (
                      <label key={uk} className="block">
                        <span className="block pb-1 text-caption font-semibold">UK {uk}</span>
                        <input
                          inputMode="numeric"
                          value={form.stock[uk]}
                          onChange={(e) => change('stock', { ...form.stock, [uk]: e.target.value.trim() })}
                          aria-invalid={errors.stock && !/^\d+$/.test(form.stock[uk]) ? true : undefined}
                          className={`block h-12 w-full rounded-none border-2 bg-surface px-2 text-center text-body font-bold tabular-nums text-fg ${form.stock[uk] === '0' ? 'border-alert text-alert' : 'border-fg'}`}
                        />
                      </label>
                    ))}
                  </div>
                  {errors.stock && (
                    <p id="stock-error" className="pt-2 text-caption font-bold text-alert">
                      {errors.stock}
                    </p>
                  )}
                  <p className="pt-3 text-caption text-soft">0 shows the size as sold out. Checkout takes stock away by itself.</p>
                </fieldset>

                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Button type="submit" busy={saving}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </Button>
                  <p aria-live="polite" className="text-caption font-bold">
                    {saved > 0 && !dirty && !saving && (
                      <span key={saved} className="inline-flex items-center gap-2">
                        <span aria-hidden="true" className="steps-climb inline-flex h-3 items-end gap-px">
                          {[4, 8, 12].map((h) => (
                            <span key={h} className="block w-1 bg-mark" style={{ height: h }} />
                          ))}
                        </span>
                        Saved. The shop shows it now.
                      </span>
                    )}
                    {same && !dirty && <span className="text-soft">Nothing changed, so nothing to save.</span>}
                    {dirty && !saving && <span className="text-soft">Changes not saved yet.</span>}
                  </p>
                </div>
                {general && (
                  <p role="alert" className="text-caption font-bold text-alert">
                    {general}
                  </p>
                )}
              </section>
            </form>

            <section className="ad-fade mt-16">
              <h2 className="border-b-2 border-fg pb-2 font-display text-title font-bold">
                Pictures <span className="text-caption font-semibold text-soft">{product.images.length} of {MAX_PICTURES}</span>
              </h2>
              <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {product.images.map((url) => (
                  <li key={url} data-pic={url} className="flex flex-col gap-2">
                    <img src={url} alt={`Uploaded picture of ${product.name}`} loading="lazy" className="aspect-square w-full bg-fg/5 object-cover" />
                    <button type="button" onClick={() => remove(url)} className={`cursor-pointer self-start text-caption font-bold underline underline-offset-4 ${arming === url ? 'text-alert' : 'hover:text-mark'}`}>
                      {arming === url ? 'Press again to remove' : 'Remove'}
                    </button>
                  </li>
                ))}
                {product.images.length < MAX_PICTURES && (
                  <li>
                    <label
                      onDragOver={(e) => (e.preventDefault(), setOver(true))}
                      onDragLeave={() => setOver(false)}
                      onDrop={(e) => (e.preventDefault(), setOver(false), upload(e.dataTransfer.files[0]))}
                      className={`stepped flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-2 p-3 text-center text-caption font-bold [--notch:10px] ${over ? 'bg-mark text-surface' : 'bg-fg/8 hover:bg-fg/12'}`}
                    >
                      <input ref={fileInput} type="file" accept={KINDS.join(',')} disabled={uploading} onChange={(e) => upload(e.target.files[0])} className="sr-only" />
                      {uploading ? (
                        <span aria-hidden="true" className="steps-wait flex h-4 items-end gap-0.5">
                          {[5, 10, 15].map((h) => (
                            <span key={h} className="block w-1.5 bg-current" style={{ height: h }} />
                          ))}
                        </span>
                      ) : (
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-6 fill-current">
                          <rect x="6.5" y="1" width="3" height="14" />
                          <rect x="1" y="6.5" width="14" height="3" />
                        </svg>
                      )}
                      {uploading ? 'Uploading…' : 'Add a picture'}
                      <span className="font-normal text-soft">JPEG, PNG or WebP, up to 2 MB. Drop it here or choose one.</span>
                    </label>
                  </li>
                )}
              </ul>
              <p aria-live="polite" className="mt-4 min-h-[1lh] text-caption font-bold">
                {pictureNote}
              </p>
            </section>
          </>
        )}
      </div>
    </AdminFrame>
  );
}
