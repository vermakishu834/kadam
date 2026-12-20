// True from the moment the new page is put in place until the curtain starts to open.
// `flight` is 'open' or 'close' while a shoe travels between its card and its page (app/cardFlight.js).
export const transition = { covered: false, flight: null };

// Entrance animations start a little later when a page opens from behind the curtain:
// gsap.from('.title', { y: 60, delay: enterDelay() })
export const enterDelay = () => (transition.covered ? 0.35 : 0);
