// Smooth scrolling. One Lenis instance for the whole site, driven by GSAP's clock, so scroll
// position, scroll animations and tweens all update in the same frame.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger, FULL_MOTION } from './gsap.js';

let lenis = null;

export function startSmoothScroll() {
  // We restore positions ourselves after a page transition (see app/Shell.jsx).
  // Told to ScrollTrigger, because it would switch the browser's own memory back on.
  ScrollTrigger.clearScrollMemory('manual');
  const mm = gsap.matchMedia();
  mm.add(FULL_MOTION, () => {
    lenis = new Lenis({ lerp: 0.11, anchors: true, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (seconds) => lenis.raf(seconds * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenis = null;
    };
  });
  return () => mm.revert();
}

// Used by page transitions, drawers and dialogs.
export const lockScroll = () => lenis?.stop();
export const unlockScroll = () => lenis?.start();

// Pixels moved in the last frame: negative going up, 0 at rest.
export const scrollVelocity = () => lenis?.velocity ?? 0;

// Scrolls there smoothly, so scroll animations play on the way.
export function glideTo(y, seconds = 1.6) {
  if (lenis) lenis.scrollTo(y, { duration: seconds, easing: gsap.parseEase('push') });
  else window.scrollTo(0, y);
}

// Jumps without animating, even while scrolling is locked.
export function jumpTo(y) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}
