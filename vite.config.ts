/// <reference types="vitest/config" />
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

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

export default defineConfig({
  plugins: [react(), tailwindcss(), guideMetas()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
  },
});
