// How the headline moves with the shoe. The hero adds these to its own timelines, so the words and
// the shoe can never drift apart. Times are in the units of the timeline they are added to.
import { gsap } from '../../motion/gsap.js';

const REST = { scaleX: 1, scaleY: 1 };
const TALL = { scaleX: 0.97, scaleY: 1.13 };
const FLAT = { scaleX: 1.035, scaleY: 0.8 };

// The word closest to the shoe feels it first.
const wave = (scope, gap, each) => {
  const words = gsap.utils.toArray('.beat', scope);
  words.forEach((word, i) => each(word, (words.length - 1 - i) * gap));
};

// Squash as the shoe hits the ground, then spring back.
export function addLanding(timeline, scope, at, duration, from = REST) {
  wave(scope, duration * 0.12, (word, late) => {
    timeline
      .fromTo(word, from, { ...FLAT, duration: duration * 0.25, ease: 'power2.out', immediateRender: false }, at + late)
      .fromTo(word, FLAT, { ...REST, duration: duration * 0.55, ease: 'back.out(2.5)', immediateRender: false }, at + late + duration * 0.25);
  });
}

// Stretch while the shoe is in the air, then land with it.
export function addJump(timeline, scope, at, airtime) {
  wave(scope, 0.03, (word, late) => {
    timeline
      .fromTo(word, REST, { ...TALL, duration: airtime * 0.5, ease: 'sine.out', immediateRender: false }, at + late)
      .fromTo(word, TALL, { ...REST, duration: airtime * 0.5 - 0.09, ease: 'sine.in', immediateRender: false }, at + late + airtime * 0.5);
  });
  addLanding(timeline, scope, at + airtime, 0.26);
}

const lettersOf = (scope, index) => gsap.utils.toArray('.ending', scope)[index].querySelectorAll('.roll');

// y: 0 matters: after a re-run GSAP may read the old offset back as pixels and add it on top.
export function hideNextEndings(scope) {
  gsap.utils.toArray('.ending', scope).forEach((_, i) => i && gsap.set(lettersOf(scope, i), { y: 0, yPercent: 150 }));
}

// The old word leaves upwards, the new one climbs in behind it, letter by letter like stairs.
export function addWordChange(timeline, scope, index, at, duration) {
  const each = duration * 0.06;
  timeline
    .fromTo(lettersOf(scope, index), { yPercent: 0 }, { yPercent: -150, duration: duration * 0.5, stagger: each, ease: 'power2.in', immediateRender: false }, at)
    .fromTo(lettersOf(scope, index + 1), { yPercent: 150 }, { yPercent: 0, duration: duration * 0.5, stagger: each, ease: 'power2.out', immediateRender: false }, at + duration * 0.16);
}
