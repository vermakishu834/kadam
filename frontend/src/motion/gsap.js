// The only place GSAP plugins are registered. Import gsap from here, not from 'gsap'.
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, CustomEase, DrawSVGPlugin);

CustomEase.create('stride', '0.22, 1, 0.36, 1');
CustomEase.create('push', '0.65, 0, 0.35, 1');

export const REDUCED = '(prefers-reduced-motion: reduce)';
export const FULL_MOTION = '(prefers-reduced-motion: no-preference)';

export { gsap, useGSAP, ScrollTrigger, SplitText };
