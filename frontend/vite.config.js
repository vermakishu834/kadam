import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The browser only ever calls this site's own address; /api is passed on to the backend
// (Vercel does the same with a rewrite in production). Same address = strict cookies work.
const api = { '/api': { target: 'http://localhost:4000', changeOrigin: false } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: api },
  preview: { proxy: api },
  // Small files normally become data: addresses inside the CSS. Fonts must stay real files,
  // so the security policy can allow fonts from our own site only.
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  // Two copies of three or react in one page cause very confusing bugs.
  resolve: { dedupe: ['three', 'react', 'react-dom'] },
});
