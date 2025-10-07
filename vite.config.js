// vite.config.js
import { defineConfig } from "vite";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        closure: resolve(__dirname, "peel/closure/index.html"),
      },
    },
    commonjsOptions: {
      include: [/codeshoot/, /node_modules/],
    },
  },
  resolve: {
    alias: {
      // ✅ This forces Vite to resolve 'codeshoot' to your installed package
      codeshoot: resolve(__dirname, "node_modules/codeshoot/dist/codeshoot.js"),
    },
  },
  optimizeDeps: {
    include: ["codeshoot"],
  },
  server: {
    open: "/index.html",
  },
});
