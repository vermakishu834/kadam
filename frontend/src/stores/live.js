// Today's shop from the server: price, stock, texts and pictures as an admin last left them, and
// which shoes are hidden. Pages start from the catalogue copy (data/products.json: instant, works
// offline) and switch to these values when they arrive. Asked once per visit, and only once the
// server is awake (lib/wake.js), so a sleeping server never shows the waking notice for it.
import { useEffect } from 'react';
import { create } from 'zustand';
import { api } from '../lib/api.js';
import { useServer } from '../lib/wake.js';

export const useLive = create(() => ({ bySlug: null }));

let asked = false;
export function loadLive() {
  if (asked) return;
  asked = true;
  const fetchNow = () =>
    api('/products?perPage=48').then(
      ({ products }) => useLive.setState({ bySlug: Object.fromEntries(products.map((p) => [p.slug, p])) }),
      () => (asked = false), // try again on the next page
    );
  if (useServer.getState().status === 'up') return void fetchNow();
  const stop = useServer.subscribe(({ status }) => {
    if (status !== 'up') return;
    stop();
    fetchNow();
  });
}

const FIELDS = ['price', 'line', 'description', 'sizes', 'images'];

// The catalogue product with today's values over it. `hidden`: an admin took it out of the shop.
export function useLiveProduct(product) {
  useEffect(loadLive, []);
  const live = useLive((s) => (product ? s.bySlug?.[product.slug] : undefined));
  const known = useLive((s) => s.bySlug !== null);
  if (!product) return product;
  if (!live) return { ...product, images: [], hidden: known };
  return { ...product, ...Object.fromEntries(FIELDS.map((key) => [key, live[key]])), hidden: false };
}

// Today's shop by slug, or null until the server answers. A slug missing from it is hidden.
export function useLiveShop() {
  useEffect(loadLive, []);
  return useLive((s) => s.bySlug);
}
