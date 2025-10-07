// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  resolve: {
    alias: {
      codeshoot: resolve(__dirname, 'node_modules/codeshoot/dist/codeshoot.js'),
      html2canvas: resolve(__dirname, 'node_modules/html2canvas/dist/html2canvas.js'),
      prismjs: resolve(__dirname, 'node_modules/prismjs/prism.js'),
    },
  },
  optimizeDeps: {
    include: ['codeshoot', 'html2canvas', 'prismjs'],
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
  },
});
