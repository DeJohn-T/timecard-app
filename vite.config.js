import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        review: resolve(root, "review.html"),
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
  },
  server: {
    port: 5009,
    strictPort: true,
    proxy: {
      "/api/anthropic": {
        target: "https://api.anthropic.com",
        changeOrigin: true,
        rewrite: (path) => path.replace("/api/anthropic", ""),
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq, req) => {
            const forwardedKey = req.headers["x-forwarded-api-key"];
            if (forwardedKey) {
              proxyReq.setHeader("x-api-key", forwardedKey);
              proxyReq.removeHeader("x-forwarded-api-key");
            }
            proxyReq.setHeader("anthropic-version", "2023-06-01");
            proxyReq.removeHeader("origin");
          });
        },
      },
    },
  },
});
