// Every call to our server goes through api(). It does three things so pages never have to:
// 1. Changes (POST, PUT, PATCH, DELETE) carry the CSRF token in a header. The server compares it with
//    its cookie, so another website cannot make your browser change anything here.
// 2. The login lives in httpOnly cookies the page cannot read. When the 15-minute access cookie runs
//    out (401), api() asks once for a new one (refresh) and repeats the call.
// 3. Every failure becomes an ApiError with a message a visitor can read.
// The site and the API share one address (/api, through the Vite proxy now and Vercel later), so
// the cookies stay same-site and sameSite=strict works.
const BASE = '/api';
const ASLEEP = 'The server is not answering. It may be waking up: try again in a minute.';
const STALE_PAGE = 'This page is out of date. Reload it and try again.'; // the server's CSRF refusal

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
  // { email: 'Enter a valid email address.' } from the server's list of { field: 'body.email', message }.
  get fields() {
    return Object.fromEntries(this.details.filter((d) => d.field?.startsWith('body.')).map((d) => [d.field.slice(5), d.message]));
  }
}

let csrf = null; // the token, fetched once per page load
let refreshing = null; // one refresh at a time, shared by every call that met a 401

const call = (path, init) => fetch(BASE + path, { credentials: 'same-origin', ...init }).catch(() => {
  throw new ApiError(0, ASLEEP);
});

async function token(fresh = false) {
  if (fresh || !csrf) {
    csrf = call('/auth/csrf').then(async (res) => {
      if (!res.ok) throw new ApiError(res.status, ASLEEP);
      return (await res.json()).csrfToken;
    });
    csrf.catch(() => (csrf = null));
  }
  return csrf;
}

// True when the login could be renewed. 409: another tab renewed it a moment ago, and this
// browser already holds the new cookies, so the call can simply be repeated.
export function refresh() {
  refreshing ??= (async () => {
    const res = await call('/auth/refresh', { method: 'POST', headers: { 'X-CSRF-Token': await token() } });
    return res.ok || res.status === 409;
  })()
    .catch(() => false)
    .finally(() => (refreshing = null));
  return refreshing;
}

async function read(res) {
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (res.ok) return body;
  // 502 to 504: the proxy could not reach the server (asleep on Render, or not started).
  if (!body?.error || res.status >= 502) throw new ApiError(res.status, ASLEEP);
  throw new ApiError(res.status, body.error, body.details);
}

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const changes = method !== 'GET';
  const send = async (freshToken = false) =>
    call(path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(changes && { 'X-CSRF-Token': await token(freshToken) }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let res = await send();
  // The token can go stale (the server restarted, or its cookie expired): fetch a new one, once.
  if (res.status === 403 && changes && (await res.clone().json().catch(() => null))?.error === STALE_PAGE) res = await send(true);
  // Logins and refresh answer 401 for a wrong password: only other calls try to renew the login.
  if (res.status === 401 && !path.startsWith('/auth/') && (await refresh())) res = await send();
  return read(res);
}
