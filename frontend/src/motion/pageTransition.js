// True from the moment the new page is put in place until the curtain starts to open.
export const transition = { covered: false };

// Entrance animations start a little later when a page opens from behind the curtain:
// gsap.from('.title', { y: 60, delay: enterDelay() })
export const enterDelay = () => (transition.covered ? 0.35 : 0);
