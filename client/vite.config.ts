import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    // API-Server lokal auf 3001 (3000 ist oft schon von anderen Projekten belegt)
    proxy: {
      "/api": "http://localhost:3001",
      "/auth": "http://localhost:3001",
      "/oauth": "http://localhost:3001",
      "/logout": "http://localhost:3001",
    },
  },
});
