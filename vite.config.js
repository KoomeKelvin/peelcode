// vite.config.js
import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  root: 'peel', // 👈 tell Vite that 'peel' is where your pages live
  build: {
    outDir: '../dist', // output dist in project root
    emptyOutDir: true,
    rollupOptions: {
      input: {
        closure: resolve(__dirname, 'peel/closure/index.html'), // ✅ entry
      },
    },
  },
  optimizeDeps: {
    include: ['codeshoot'], // ✅ force bundle codeshoot
  },
  server: {
    open: '/closure/index.html',
  },
});
