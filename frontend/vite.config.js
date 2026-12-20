import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Two copies of three or react in one page cause very confusing bugs.
  resolve: { dedupe: ['three', 'react', 'react-dom'] },
});
