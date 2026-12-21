// The free server (Render) falls asleep after 15 minutes without visitors and needs up to a minute
// to wake. So:
// 1. Soon after the site opens, warmUp() knocks once on /api/health. A sleeping server starts
//    waking while the visitor is still looking at the 3D shoe, long before they log in or check out.
// 2. When a call finds the server asleep, api() waits here (wake) and tries again once it answers.
// 3. useServer tells the page: the "waking up" notice shows only while a call is actually waiting.
import { create } from 'zustand';

const LIMIT = 90_000; // stop knocking after this long: then the server is really down
const PAUSES = [1000, 2000, 3000, 5000]; // between knocks, then 5 s each
const SHOW_AFTER = 700; // a quick answer never shows the notice

export const useServer = create(() => ({
  status: 'unknown', // unknown | waking | up | down
  waiting: 0, // calls waiting for the server right now
}));

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// One knock: true when the server and its database answer.
async function knock() {
  try {
    const res = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(65_000) });
    return res.ok; // 503: the server is up but its database is still connecting
  } catch {
    return false; // no answer yet (asleep, or the proxy gave up)
  }
}

let waking = null;

// Knocks until the server answers or LIMIT passes. Everyone who asks meanwhile shares the same
// knocking. Resolves true when the server is up.
export function wake() {
  waking ??= (async () => {
    const shown = setTimeout(() => useServer.setState({ status: 'waking' }), SHOW_AFTER);
    const start = Date.now();
    for (let i = 0; Date.now() - start < LIMIT; i++) {
      if (await knock()) {
        clearTimeout(shown);
        useServer.setState({ status: 'up' });
        return true;
      }
      await sleep(PAUSES[Math.min(i, PAUSES.length - 1)]);
    }
    clearTimeout(shown);
    useServer.setState({ status: 'down' });
    return false;
  })().finally(() => (waking = null));
  return waking;
}

// The site opening: knock once, quietly, a moment after the page is up.
export function warmUp() {
  setTimeout(() => {
    if (useServer.getState().status === 'unknown') wake();
  }, 1500);
}

// For api(): runs `attempt` with the visitor's call counted as waiting, so the notice can show.
export async function whileWaiting(attempt) {
  useServer.setState((s) => ({ waiting: s.waiting + 1 }));
  try {
    return await attempt();
  } finally {
    useServer.setState((s) => ({ waiting: s.waiting - 1 }));
  }
}
