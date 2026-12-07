import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    // PHP-API lokal auf 3001 (npm run dev startet beide)
    proxy: {
      "/api": "http://127.0.0.1:3001",
      "/auth": "http://127.0.0.1:3001",
      "/oauth": "http://127.0.0.1:3001",
      "/logout": "http://127.0.0.1:3001",
    },
  },
});
