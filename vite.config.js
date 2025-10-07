import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      // You can build multiple entry points (closure, patterns, etc.)
      input: {
        closure: resolve(__dirname, 'closure/index.html'),
      },
    },
    outDir: 'dist',
  },
  server: {
    open: '/closure/index.html', // default when running `npm run dev`
  },
});
