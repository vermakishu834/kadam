// GSAP's Draggable and InertiaPlugin, apart from gsap.js: only the product page needs them.
// Draggable turns pointer and touch movement into numbers; InertiaPlugin lets those numbers keep going
// after the release and slow down by themselves, like a real object that was pushed.
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { gsap } from './gsap.js';

gsap.registerPlugin(Draggable, InertiaPlugin);
export { Draggable };
