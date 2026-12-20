// GSAP's Flip plugin, apart from gsap.js: only the shop needs it, so only the shop downloads it.
// Flip = First, Last, Invert, Play. It notes where things are, lets the page change, then moves them
// from the old place to the new one with transforms.
import { Flip } from 'gsap/Flip';
import { gsap } from './gsap.js';

gsap.registerPlugin(Flip);
export { Flip };
