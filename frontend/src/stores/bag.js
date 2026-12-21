// The guest bag: which shoes and sizes the visitor wants, kept in this browser (localStorage).
// It never stores a price: the server looks prices up again (Phase 4), so changing this file in the
// browser changes nothing that matters. Phase 5 shows the bag and merges it into the account at login.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const MOST = 10; // pairs of one size

export const useBag = create(
  persist(
    (set) => ({
      // { slug, uk, qty, design }. design: the customizer's code (data/design.js), null for the shoe as made.
      items: [],
      add: (slug, uk, design = null) =>
        set(({ items }) => {
          const found = items.find((item) => item.slug === slug && item.uk === uk && (item.design ?? null) === design);
          if (!found) return { items: [...items, { slug, uk, qty: 1, design }] };
          return { items: items.map((item) => (item === found ? { ...item, qty: Math.min(MOST, item.qty + 1) } : item)) };
        }),
    }),
    { name: 'kadam-bag', version: 1 },
  ),
);

export const pairsIn = (items) => items.reduce((sum, { qty }) => sum + qty, 0);
