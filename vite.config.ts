import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

const host = process.env.TAURI_DEV_HOST;
const rootDir = import.meta.dirname ?? resolve(".");

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  // Absolute import aliases
  resolve: {
    alias: {
      "@": resolve(rootDir, "src"),
      "@shared": resolve(rootDir, "shared"),
    },
  },

  // Vite options tailored for Tauri development
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 5174,
        }
      : undefined,
    watch: {
      // Tell Vite to ignore the `src-tauri` directory
      ignored: ["**/src-tauri/**"],
    },
  },

  // Production build output
  build: {
    target: "es2022",
    sourcemap: false,
  },
});
