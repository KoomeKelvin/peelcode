// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.', // project root (peelcode)
  resolve: {
    alias: {
      // Explicitly tell Vite where to find codeshoot CSS
      'codeshoot/dist/style.css': resolve(__dirname, 'node_modules/codeshoot/dist/style.css'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        closure: resolve(__dirname, 'peel/closure/index.html'),
      },
    },
    commonjsOptions: {
      include: [/codeshoot/, /node_modules/],
    },
  },
  optimizeDeps: {
    include: ['codeshoot'],
  },
  server: {
    open: '/index.html',
  },
});
