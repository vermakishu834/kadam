import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The browser only ever calls this site's own address; /api is passed on to the backend
// (Vercel does the same with a rewrite in production). Same address = strict cookies work.
const api = { '/api': { target: 'http://localhost:4000', changeOrigin: false } };

// Social sites read index.html without running it and need a full picture address. VITE_SITE_URL
// (public, see .env.example) is written into the built page. Without it the address stays relative.
// No og:url or canonical: one index.html serves every route, so they would call every page the home page.
function siteOrigin(value) {
  // "name.app:443" parses too (as the scheme "name.app:", origin "null"), so the protocol is checked.
  const url = URL.parse(value);
  if (url?.protocol === 'https:' || url?.protocol === 'http:') return url.origin;
  throw new Error(`VITE_SITE_URL is not a site address: "${value}". Use one like https://<your-project>.vercel.app`);
}

function siteAddress(value) {
  const site = value && siteOrigin(value); // a wrong address stops the build here
  return {
    name: 'site-address',
    apply: 'build',
    buildStart() {
      if (!site) this.warn('VITE_SITE_URL is empty: og:image stays relative.');
    },
    transformIndexHtml: (html) => (site ? html.replace('content="/social.png"', `content="${site}/social.png"`) : html),
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), siteAddress(loadEnv(mode, import.meta.dirname).VITE_SITE_URL)],
  server: { proxy: api },
  preview: { proxy: api },
  // Small files normally become data: addresses inside the CSS. Fonts must stay real files,
  // so the security policy can allow fonts from our own site only.
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  // Two copies of three or react in one page cause very confusing bugs.
  resolve: { dedupe: ['three', 'react', 'react-dom'] },
}));
