/// <reference types="vitest/config" />
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const GAMES_DIR = fileURLToPath(new URL("./src/data/games", import.meta.url));

/**
 * Exposes `virtual:guide-metas` with only the `meta` block of each guide file.
 * Keeps full guides out of the main bundle so they can load lazily, one chunk each.
 */
function guideMetas(): Plugin {
  const id = "virtual:guide-metas";
  const resolved = `\0${id}`;
  return {
    name: "guide-metas",
    resolveId: (source) => (source === id ? resolved : undefined),
    load(moduleId) {
      if (moduleId !== resolved) return;
      const metas: Record<string, unknown> = {};
      for (const file of readdirSync(GAMES_DIR).filter((f) => f.endsWith(".json"))) {
        const path = join(GAMES_DIR, file);
        this.addWatchFile(path);
        metas[`./${file}`] = JSON.parse(readFileSync(path, "utf8")).meta;
      }
      return `export default ${JSON.stringify(metas)};`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(GAMES_DIR) || !file.endsWith(".json")) return;
      const mod = server.moduleGraph.getModuleById(resolved);
      if (mod) server.moduleGraph.invalidateModule(mod);
    },
  };
}

const pwa = VitePWA({
  registerType: "prompt",
  includeAssets: ["icon.svg", "icons/apple-touch-icon.png"],
  manifest: {
    name: "Companion Hub",
    short_name: "Companion",
    description: "Pocket guides for games, with progress you can take offline.",
    theme_color: "#0f1115",
    background_color: "#0f1115",
    display: "standalone",
    orientation: "portrait",
    start_url: "/",
    scope: "/",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  },
  workbox: {
    // App shell and every guide chunk are precached, so all guides work offline after the first visit.
    globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
    // Maps can be large. They are cached the first time each one is opened instead.
    globIgnores: ["maps/**"],
    cleanupOutdatedCaches: true,
    // Control the page on the very first visit, so maps opened then are cached too.
    clientsClaim: true,
    runtimeCaching: [
      {
        urlPattern: ({ url }) => url.pathname.startsWith("/maps/"),
        handler: "CacheFirst",
        options: {
          cacheName: "maps",
          expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 180 },
          cacheableResponse: { statuses: [200] },
          plugins: [
            {
              // Only real images. An HTML fallback page must never be stored as a map.
              cacheWillUpdate: async ({ response }) =>
                response.headers.get("content-type")?.startsWith("image/") ? response : null,
            },
          ],
        },
      },
    ],
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), guideMetas(), pwa],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
  },
});
