// What the bag page shows, for guests and members alike: lines with today's price and stock, the
// number of pairs and the subtotal, always worked out from what the server says.
//   Guest:  the pairs live in this browser (stores/bag.js); prices and stock come from /api/products.
//   Member: the pairs live in the account (/api/cart). Pairs added in this browser before or after
//           logging in move into the account (POST /api/cart/merge), then leave the browser.
// Both give lines of the same shape as the server's cart, so the page does not care which it is.
import { create } from 'zustand';
import { api } from '../lib/api.js';
import { PRODUCTS } from '../data/catalogue.js';
import { partsOf } from '../data/design.js';
import { useBag } from './bag.js';
import { useAccount } from './account.js';

export const MOST = 10; // pairs of one shoe in one size, the server's limit too
const key = ({ slug, uk, design }) => `${slug}|${uk}|${design ?? ''}`;

// The server's rules for one line (backend/src/services/cart.js), for guests.
function problemOf(product, uk, qty, design) {
  if (!product) return 'This shoe is no longer sold.';
  const size = product.sizes.find((s) => s.uk === uk);
  if (!size) return `${product.name} does not come in UK ${uk}.`;
  if (design && design.length !== partsOf(product).length) return 'This design does not fit this shoe.';
  if (size.stock === 0) return `UK ${uk} is sold out.`;
  if (qty > size.stock) return `Only ${size.stock} left in UK ${uk}.`;
  return null;
}

const totals = (items) => {
  const counted = items.filter(({ available }) => available);
  return { items, pairs: counted.reduce((sum, { qty }) => sum + qty, 0), subtotal: counted.reduce((sum, { lineTotal }) => sum + lineTotal, 0) };
};

function guestView(items, products) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return totals(
    items.map(({ slug, uk, qty, design = null }) => {
      const product = bySlug.get(slug);
      const problem = problemOf(product, uk, qty, design);
      return {
        slug,
        name: product?.name ?? 'A shoe no longer sold',
        type: product?.type ?? null,
        uk,
        qty,
        design,
        price: product?.price ?? null,
        lineTotal: problem ? 0 : product.price * qty,
        stock: product?.sizes.find((s) => s.uk === uk)?.stock ?? 0,
        available: !problem,
        problem,
      };
    }),
  );
}

let shop = null; // today's products from the server, fetched once per visit
let loading = null; // the load in progress: the login page and the bag page may both ask at once
let pending = 0; // member changes still on their way to the server
let queue = Promise.resolve(); // member changes go one after another, so none undoes another

export const useCart = create((set, get) => ({
  view: null, // { items, pairs, subtotal }
  checked: false, // true: prices and stock are the server's; false: this browser's copy of the catalogue
  error: '',
  skipped: [], // guest lines the merge could not add: [{ slug, uk, reason }]
  removed: [], // lines removed on this visit, newest first, so Undo can put them back

  // Loads the bag. Members: first move this browser's pairs into the account. Callers that ask
  // while a load runs share it, so the pairs are never merged twice.
  load: () =>
    (loading ??= (async () => {
      await useAccount.getState().check();
      const member = useAccount.getState().status === 'member';
      set({ error: '', removed: [] });
      if (!member) return get().showGuest();
      try {
        const local = useBag.getState().items;
        let view;
        if (local.length) {
          const merged = await api('/cart/merge', { method: 'POST', body: { items: local.map(({ slug, uk, qty, design }) => ({ slug, uk, qty, design: design ?? null })) } });
          useBag.getState().clear();
          set({ skipped: merged.skipped });
          view = merged;
        } else view = await api('/cart');
        set({ view: totals(view.items), checked: true });
      } catch (err) {
        set({ error: err.message });
      }
    })().finally(() => (loading = null))),

  // Guests see the bag at once from this browser's copy, then again with the server's prices.
  showGuest: async () => {
    const items = useBag.getState().items;
    set({ view: guestView(items, shop ?? PRODUCTS), checked: Boolean(shop) });
    if (shop) return;
    try {
      shop = (await api('/products?perPage=48')).products;
      set({ view: guestView(useBag.getState().items, shop), checked: true });
    } catch {
      // Asleep or offline: keep the copy; checkout checks everything again on the server.
    }
  },

  setQty: (line, qty, at) => {
    const want = Math.max(1, Math.min(MOST, qty));
    if (useAccount.getState().status !== 'member') {
      useBag.getState().setQty(line.slug, line.uk, line.design, want, at);
      return get().showGuest();
    }
    // Members: show the change at once, then let the server confirm it.
    set(({ view }) => ({
      view: totals(view.items.map((item) => (key(item) === key(line) ? { ...item, qty: want, lineTotal: item.available ? item.price * want : 0 } : item))),
    }));
    return get().send(() => api('/cart/items', { method: 'PUT', body: { slug: line.slug, uk: line.uk, qty: want, design: line.design } }));
  },

  remove: (line) => {
    const at = get().view.items.findIndex((item) => key(item) === key(line)); // where Undo puts it back
    set(({ removed }) => ({ removed: [{ ...line, at }, ...removed.filter((r) => key(r) !== key(line))] }));
    if (useAccount.getState().status !== 'member') {
      useBag.getState().remove(line.slug, line.uk, line.design);
      return get().showGuest();
    }
    set(({ view }) => ({ view: totals(view.items.filter((item) => key(item) !== key(line))) }));
    const query = new URLSearchParams({ slug: line.slug, uk: String(line.uk), ...(line.design && { design: line.design }) });
    return get().send(() => api(`/cart/items?${query}`, { method: 'DELETE' }));
  },

  undo: (line) => {
    set(({ removed }) => ({ removed: removed.filter((r) => key(r) !== key(line)) }));
    return get().setQty(line, line.qty, line.at);
  },

  // One member change at a time. The server's answer replaces the bag only once nothing else is
  // waiting, so a quick + + + does not flicker back through older answers.
  send: (request) => {
    pending += 1;
    queue = queue
      .then(request)
      .then((view) => pending === 1 && set({ view: totals(view.items), checked: true, error: '' }))
      .catch(async (err) => {
        set({ error: err.message });
        try {
          set({ view: totals((await api('/cart')).items) }); // show what the server really holds
        } catch {
          /* the message above already says what went wrong */
        }
      })
      .finally(() => (pending -= 1));
    return queue;
  },

  forgetSkipped: () => set({ skipped: [] }),
}));

export const lineKey = key;

// After a logout the account's lines must not stay on screen: the next load shows this browser's bag.
useAccount.subscribe((now, before) => {
  if (before.status === 'member' && now.status !== 'member') useCart.setState({ view: null, checked: false, skipped: [], removed: [] });
});
