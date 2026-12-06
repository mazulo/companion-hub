import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

export const GUIDE_METAS_ID = "virtual:guide-metas";
const RESOLVED_ID = `\0${GUIDE_METAS_ID}`;

/** The `meta` block of every guide JSON in `dir`, keyed by "./<file>.json" to match import.meta.glob. */
export function collectGuideMetas(dir: string, onFile?: (path: string) => void): Record<string, unknown> {
  const metas: Record<string, unknown> = {};
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const path = join(dir, file);
    onFile?.(path);
    metas[`./${file}`] = JSON.parse(readFileSync(path, "utf8")).meta;
  }
  return metas;
}

/**
 * Exposes `virtual:guide-metas` with only the `meta` block of each guide file.
 * Keeps full guides out of the main bundle so they can load lazily, one chunk each.
 */
export function guideMetas(dir: string): Plugin {
  return {
    name: "guide-metas",
    resolveId: (source) => (source === GUIDE_METAS_ID ? RESOLVED_ID : undefined),
    load(id) {
      if (id !== RESOLVED_ID) return;
      const metas = collectGuideMetas(dir, (path) => this.addWatchFile(path));
      return `export default ${JSON.stringify(metas)};`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(dir) || !file.endsWith(".json")) return;
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (mod) server.moduleGraph.invalidateModule(mod);
    },
  };
}
