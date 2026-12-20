// The only place GSAP plugins are registered. Import gsap from here, not from 'gsap'.
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { DURATION, EASE } from './tokens.js';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, CustomEase, DrawSVGPlugin);

// 'stride', 'push', 'spring' and 'exit' become names any tween can use.
for (const [name, points] of Object.entries(EASE)) CustomEase.create(name, points.join(','));
gsap.defaults({ ease: 'stride', duration: DURATION.base });

export const REDUCED = '(prefers-reduced-motion: reduce)';
export const FULL_MOTION = '(prefers-reduced-motion: no-preference)';

// GSAP reads an element's transform the first time it moves it. Read, write, read, write makes the
// browser recalculate the page for every letter. Reading all of them first needs one calculation.
export const measureFirst = (targets, scope) => gsap.utils.toArray(targets, scope).forEach((el) => gsap.getProperty(el, 'x'));

export { gsap, useGSAP, ScrollTrigger, SplitText };
