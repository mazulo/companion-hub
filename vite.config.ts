/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { guideMetas } from "./vite/guide-metas.ts";
import { pwa } from "./vite/pwa.ts";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss(), guideMetas(path("./src/data/games")), pwa()],
  resolve: {
    alias: { "@": path("./src") },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts", "vite/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Pure logic carries the app's correctness, so it holds the bar. UI is covered by e2e.
      include: ["src/core/**/*.ts"],
      exclude: ["**/*.test.ts"],
      thresholds: { lines: 90 },
    },
  },
});
