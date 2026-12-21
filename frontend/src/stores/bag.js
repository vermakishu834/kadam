// The guest bag: which shoes and sizes the visitor wants, kept in this browser (localStorage).
// It never stores a price: the server looks prices up again, so changing this file in the browser
// changes nothing that matters. /bag shows it; after a login it moves into the account (stores/cart.js).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const MOST = 10; // pairs of one size
const same = (item, slug, uk, design) => item.slug === slug && item.uk === uk && (item.design ?? null) === (design ?? null);

export const useBag = create(
  persist(
    (set) => ({
      // { slug, uk, qty, design }. design: the customizer's code (data/design.js), null for the shoe as made.
      items: [],
      add: (slug, uk, design = null) =>
        set(({ items }) => {
          const found = items.find((item) => same(item, slug, uk, design));
          if (!found) return { items: [...items, { slug, uk, qty: 1, design }] };
          return { items: items.map((item) => (item === found ? { ...item, qty: Math.min(MOST, item.qty + 1) } : item)) };
        }),
      // Sets a line to qty pairs. A line that is not there is put back (Undo), at place `at` if given.
      setQty: (slug, uk, design, qty, at = Infinity) =>
        set(({ items }) => {
          const clean = Math.max(1, Math.min(MOST, qty));
          if (!items.some((item) => same(item, slug, uk, design))) return { items: items.toSpliced(at, 0, { slug, uk, qty: clean, design: design ?? null }) };
          return { items: items.map((item) => (same(item, slug, uk, design) ? { ...item, qty: clean } : item)) };
        }),
      remove: (slug, uk, design) => set(({ items }) => ({ items: items.filter((item) => !same(item, slug, uk, design)) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'kadam-bag', version: 1 },
  ),
);

export const pairsIn = (items) => items.reduce((sum, { qty }) => sum + qty, 0);
