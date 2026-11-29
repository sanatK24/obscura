import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  // OneDrive-synced folders drop native file events; poll so edits always reach the dev server
  server: { watch: { usePolling: true, interval: 200 } },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: { manualChunks: { three: ['three'], gsap: ['gsap'] } },
    },
  },
});
