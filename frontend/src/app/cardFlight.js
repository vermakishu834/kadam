// The way from a shoe's card to its page and back. Instead of the curtain, the card itself grows until
// it fills the screen, and its picture flies to the place where the 3D shoe stands.
// This is the Flip idea by hand: the two ends are on different pages, so they are measured and a
// "ghost" in the shell (see Shell.jsx) travels between them.
import { gsap, ScrollTrigger } from '../motion/gsap.js';
import { findProduct, picture } from '../data/catalogue.js';
import { shoeBox } from '../pages/product/place.js';

const PRODUCT = /^\/product\/([^/]+)$/;
const slugOf = (path) => PRODUCT.exec(path)?.[1];
const rectOf = (el) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { left, top, width, height };
};

let clicked = null; // the card that was just clicked

// Call this from the click on a link to a product, before the page changes.
//   card     the coloured block that grows
//   box      the 4:3 box around the picture of the shoe
export function takeOff(slug, card, box) {
  clicked = { slug, card: rectOf(card), box: rectOf(box), posed: 'ripple' in box.dataset };
}

// Decides how the page changes: { kind: 'open' }, { kind: 'close' } or null for the curtain.
export function planFlight(from, to) {
  const start = clicked;
  clicked = null;
  if (start && slugOf(to) === start.slug) return { kind: 'open', product: findProduct(start.slug), start };
  const product = to === '/shop' && findProduct(slugOf(from));
  return product ? { kind: 'close', product } : null;
}

const parts = (ghost) => ({ field: ghost.children[0], shoe: ghost.children[1], side: ghost.querySelector('.side'), pose: ghost.querySelector('.pose') });
const fill = { x: 0, y: 0, scaleX: 1, scaleY: 1 };
// The ghost's field is as large as the screen. This shrinks it onto a card.
const onto = ({ left, top, width, height }) => ({ x: left, y: top, scaleX: width / window.innerWidth, scaleY: height / window.innerHeight });
// Where the ghost's picture box must be to look like `box`. The pictures are contained in their boxes;
// a boot's box is taller than the card's 4:3 box, so it fits by height and sits in the middle.
const at = ({ left, top, width, height }, home) => {
  const scale = Math.min(width / home.width, height / home.height);
  return { x: left + (width - home.width * scale) / 2, y: top + (height - home.height * scale) / 2, scale };
};

function dress(ghost, { product, start }) {
  const { field, shoe, side, pose } = parts(ghost);
  const home = shoeBox(product.type);
  gsap.killTweensOf([ghost, field, shoe, side, pose]); // an earlier flight may have been cut short
  field.className = `${product.surface} absolute inset-0 origin-top-left bg-surface`;
  side.src = picture(product.slug);
  if (start?.posed) pose.src = picture(product.slug, product.pose);
  gsap.set(shoe, { width: home.width, height: home.height, rotation: 0, opacity: 1 });
  gsap.set(side, { opacity: start?.posed ? 0 : 1 });
  gsap.set(pose, { opacity: start?.posed ? 1 : 0 });
  gsap.set(ghost, { autoAlpha: 1 });
  return home;
}

// 1a The card grows to the whole screen while the shoe hops over to its new place.
export function openCard(ghost, flight, done) {
  const { field, shoe, side, pose } = parts(ghost);
  const home = dress(ghost, flight);
  const { card, box, posed } = flight.start;
  const to = at(home, home);
  const timeline = gsap
    .timeline({ onComplete: done })
    .fromTo(field, { ...onto(card), opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' }, 0)
    .to(field, { ...fill, duration: 0.8, ease: 'push' }, 0)
    .fromTo(shoe, at(box, home), { x: to.x, scale: 1, duration: 0.85, ease: 'push' }, 0)
    // Up a little and then down: a step, not a slide.
    .to(shoe, { y: Math.min(box.top, to.y) - window.innerHeight * 0.06, duration: 0.42, ease: 'sine.out' }, 0)
    .to(shoe, { y: to.y, duration: 0.43, ease: 'sine.in' }, 0.42)
    .to(shoe, { rotation: -9, duration: 0.4, ease: 'sine.inOut' }, 0)
    .to(shoe, { rotation: 0, duration: 0.45, ease: 'sine.inOut' }, 0.4);
  if (posed) timeline.to(pose, { opacity: 0, duration: 0.3, ease: 'none' }, 0.1).to(side, { opacity: 1, duration: 0.2, ease: 'none' }, 0.1);
}

// 2a The new page is in place and looks the same. Take the ghost away once its picture is there.
export async function finishOpening(ghost) {
  const image = document.querySelector('[data-shoe-picture]');
  await Promise.race([image?.decode().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 600))]);
  // No picture: the visitor went back before the page changed.
  gsap.to(ghost, { autoAlpha: 0, duration: image ? 0 : 0.3, delay: 0.05 });
}

// 1b Going back: the page dips into its own colour, with the shoe in its place.
export function coverPage(ghost, flight, done) {
  const { field, shoe } = parts(ghost);
  const home = dress(ghost, flight);
  gsap.set(field, fill);
  gsap.set(shoe, at(home, home));
  gsap.fromTo(ghost, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'none', onComplete: done });
}

// Scroll animations with scrub arrive a little late. Before measuring, let them finish.
const settle = () => {
  ScrollTrigger.update();
  ScrollTrigger.getAll().forEach((trigger) => trigger.getTween?.()?.progress(1));
};

// The scroll position that shows the card of this shoe, or null if the shop does not show it.
export function positionOfCard({ product }) {
  const card = document.querySelector(`.card[data-flip-id="${product.slug}"]`);
  if (!card?.offsetWidth) return null;
  return Math.max(0, card.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3);
}

// 2b Everything shrinks back into the card it came from.
export function finishClosing(ghost, { product }) {
  settle();
  const { field, shoe } = parts(ghost);
  gsap.killTweensOf(ghost);
  const card = document.querySelector(`.card[data-flip-id="${product.slug}"] .card-rise`);
  const rect = card && rectOf(card);
  const hide = () => gsap.set(ghost, { autoAlpha: 0 });
  if (!rect?.width || rect.top > window.innerHeight || rect.top + rect.height < 0) {
    gsap.to(ghost, { opacity: 0, duration: 0.4, ease: 'none', onComplete: hide });
    return;
  }
  const home = shoeBox(product.type);
  const box = at(rectOf(card.querySelector('[data-picture-box]')), home);
  gsap
    .timeline({ onComplete: hide })
    .to(field, { ...onto(rect), duration: 0.75, ease: 'push' }, 0)
    .to(shoe, { x: box.x, scale: box.scale, duration: 0.75, ease: 'push' }, 0)
    .to(shoe, { y: box.y, duration: 0.75, ease: 'push' }, 0)
    .to(field, { opacity: 0, duration: 0.2, ease: 'none' }, 0.68);
}
