// Who is logged in, for every page. Not saved in the browser: the login itself lives in httpOnly
// cookies that only the server can read, so the page asks the server once per visit.
import { create } from 'zustand';
import { api, refresh } from '../lib/api.js';

let checking = null; // one check at a time (React runs effects twice while developing)

export const useAccount = create((set, get) => ({
  user: null, // { name, email, role, createdAt }
  status: 'unknown', // 'unknown' until the server answers, then 'guest' or 'member'

  // /api/auth/session always answers 200, so a visitor who is not logged in causes no error at all.
  // `renew`: the short access cookie ran out but the refresh cookie is there, so renew and ask again.
  check: () => {
    if (get().status !== 'unknown') return Promise.resolve();
    checking ??= (async () => {
      try {
        let { user, renew } = await api('/auth/session');
        if (!user && renew && (await refresh())) ({ user } = await api('/auth/session'));
        set({ user, status: user ? 'member' : 'guest' });
      } catch {
        set({ user: null, status: 'guest' }); // the server is asleep: treat it as "not logged in" for now
      } finally {
        checking = null;
      }
    })();
    return checking;
  },
  logIn: async ({ email, password }) => {
    const { user } = await api('/auth/login', { method: 'POST', body: { email, password } });
    set({ user, status: 'member' });
  },
  signUp: async ({ name, email, password }) => {
    const { user } = await api('/auth/signup', { method: 'POST', body: { name, email, password } });
    set({ user, status: 'member' });
  },
  logOut: async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      set({ user: null, status: 'guest' });
    }
  },
}));

// Where to go after logging in: ?next=/shop. Only a path on this site, never //other.site or a full
// address, or a link could send people from our login page to someone else's (an open redirect).
export function nextPath(search) {
  const next = new URLSearchParams(search).get('next');
  return next && /^\/(?![/\\])[\w\-./?=&%]*$/.test(next) && !next.startsWith('/login') && !next.startsWith('/signup') ? next : '/';
}
