// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.', // project root is peelcode
  resolve: {
    alias: {
      // Fix CSS path for codeshoot
      'codeshoot/dist/style.css': resolve(__dirname, 'node_modules/codeshoot/dist/style.css'),
      // Force Vite to resolve 'codeshoot' to its JS file
      codeshoot: resolve(__dirname, 'node_modules/codeshoot/dist/codeshoot.js'),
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
