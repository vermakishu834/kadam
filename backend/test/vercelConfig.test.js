// frontend/vercel.json has no build step that would catch a mistake: a typo there only shows on the live site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onlyThroughVercel } from '../src/middleware/security.js';

const text = readFileSync(new URL('../../frontend/vercel.json', import.meta.url), 'utf8');
const config = JSON.parse(text);
const matches = (pattern, path) => new RegExp(`^${pattern}$`).test(path);

const apiRoutes = config.routes.filter((route) => matches(route.src, '/api/health'));
const secretHeader = apiRoutes[0]?.transforms?.find((t) => t.type === 'request.headers' && t.target.key === 'x-origin-secret');

test('/api goes to Render with the secret taken from the host settings', () => {
  assert.ok(config.$schema);
  assert.equal(apiRoutes.length, 1);
  assert.equal(apiRoutes[0].src, '/api/(.*)');
  const dest = new URL(apiRoutes[0].dest.replace('<your-render-service>', 'placeholder'));
  assert.equal(dest.protocol, 'https:');
  assert.ok(dest.hostname.endsWith('.onrender.com'));
  assert.ok(apiRoutes[0].dest.endsWith('/api/$1'));
  assert.equal(secretHeader?.op, 'set'); // "set" also replaces a header the visitor sent
  assert.equal(secretHeader.args, '$ORIGIN_SECRET');
  assert.deepEqual(secretHeader.env, ['ORIGIN_SECRET']);
});

test('nothing in the file looks like a written-out secret', () => {
  const withoutHashes = text.replace(/'sha256-[A-Za-z0-9+/=]+'/g, '');
  assert.doesNotMatch(withoutHashes, /[A-Za-z0-9_-]{32,}/);
});

test('the header Vercel sets is the one the backend checks', () => {
  const secret = 's'.repeat(32);
  const req = { path: '/api/health', get: (name) => (name === secretHeader.target.key ? secret : undefined) };
  let refused = 'next not called';
  onlyThroughVercel(secret)(req, {}, (err) => (refused = err));
  assert.equal(refused, undefined);
});

test('the page fallback skips the asset folders but serves the pages', () => {
  const fallback = config.rewrites.find((r) => r.destination === '/index.html').source;
  for (const file of ['/assets/x.js', '/models/shoe-2k.glb', '/products/raat-450.webp', '/looks/subah.webp', '/story/x.webp']) {
    assert.ok(!matches(fallback, file), file);
  }
  for (const page of ['/shop', '/product/kesar', '/d/abc']) assert.ok(matches(fallback, page), page);
});

test('the site keeps a strict Content Security Policy', () => {
  const rules = config.headers.filter((rule) => rule.headers.some((h) => h.key === 'Content-Security-Policy'));
  assert.equal(rules.length, 1);
  assert.ok(matches(rules[0].source, '/shop'));
  assert.ok(!matches(rules[0].source, '/api/health'));
  const csp = rules[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  const directive = (name) => csp.split(';').map((part) => part.trim().split(' ')).find(([first]) => first === name)?.slice(1);
  assert.deepEqual(directive('default-src'), ["'self'"]);
  assert.ok(directive('img-src').includes('https://res.cloudinary.com'));
  assert.deepEqual(directive('frame-ancestors'), ["'none'"]);
  assert.deepEqual(directive('object-src'), ["'none'"]);
  assert.doesNotMatch(csp, /'unsafe-(inline|eval)'/);
  assert.equal(rules[0].headers.find((h) => h.key === 'Cross-Origin-Opener-Policy')?.value, 'same-origin');
});
