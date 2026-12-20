import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Small files normally become data: addresses inside the CSS. Fonts must stay real files,
  // so the security policy can allow fonts from our own site only.
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  // Two copies of three or react in one page cause very confusing bugs.
  resolve: { dedupe: ['three', 'react', 'react-dom'] },
});
