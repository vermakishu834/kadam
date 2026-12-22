// Everything about logins in one place: how long things last and how the cookies are set.
export const BCRYPT_COST = 12; // about 0.3 s per password on a laptop: cheap once, slow to guess
export const ACCESS_MINUTES = 15;
export const REFRESH_DAYS = 7;
export const FAMILY_DAYS = 30; // a login ends this long after it began, however often it is refreshed
export const REFRESH_GRACE_SECONDS = 10; // two tabs refreshing at once must not look like theft

// Cookies cannot be read by page scripts (httpOnly) and are never sent from another site (strict).
// In production they also need https (secure) and get the __Host- prefix, which forbids a Domain
// and requires Path=/ ... except for the refresh token, which uses __Secure- so it can keep a narrow path.
export function cookieSettings(production) {
  const base = { httpOnly: true, sameSite: 'strict', secure: production };
  return {
    access: { name: production ? '__Host-kadam_at' : 'kadam_at', options: { ...base, path: '/', maxAge: ACCESS_MINUTES * 60_000 } },
    // Sent only to /api/auth, so it travels as little as possible.
    refresh: { name: production ? '__Secure-kadam_rt' : 'kadam_rt', options: { ...base, path: '/api/auth', maxAge: REFRESH_DAYS * 86_400_000 } },
    csrf: { name: production ? '__Host-kadam_csrf' : 'kadam_csrf', options: { ...base, path: '/' } },
  };
}
