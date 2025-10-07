// vite.config.js
import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        closure: resolve(__dirname, 'peel/closure/index.html'), // ✅ no leading slash
      },
    },
    outDir: 'dist',
  },
  server: {
    open: '/peel/closure/index.html', // ✅ relative to dev server
  },
});
