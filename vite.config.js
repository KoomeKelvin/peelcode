// vite.config.js
import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'), // ✅ root homepage
        closure: resolve(__dirname, 'peel/closure/index.html'), // ✅ closure topic page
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
