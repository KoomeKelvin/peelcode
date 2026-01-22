// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  resolve: {
    alias: {
      // ✅ Explicit alias for codeshoot JS
      'codeshoot$': resolve(__dirname, 'node_modules/codeshoot/dist/codeshoot.js'),
      // ✅ Explicit alias for codeshoot CSS
      'codeshoot/dist/style.css': resolve(__dirname, 'node_modules/codeshoot/dist/style.css'),
      // ✅ For html2canvas and prismjs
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
         functional: resolve(__dirname, 'peel/functional-programming/index.html'),
         freecourse: resolve(__dirname, 'peel/free-course.html')
      },
    },
  },
  server: {
    open: '/index.html',
  },
});
