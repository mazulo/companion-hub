import metaModules from "virtual:guide-metas";
import { guideKey, guideSchema, metaSchema, type Guide, type GuideMeta } from "../../types/guide.schema.ts";

// Only `meta` is bundled up front, via the guide-metas Vite plugin. Full guides load on demand.
const guideLoaders = import.meta.glob<unknown>("./*.json", { import: "default" });

const pathByKey = new Map<string, string>();

export const guideMetas: GuideMeta[] = Object.entries(metaModules)
  .map(([path, raw]) => {
    const meta = metaSchema.parse(raw);
    pathByKey.set(guideKey(meta), path);
    return meta;
  })
  .sort((a, b) => a.title.localeCompare(b.title));

/** Guides grouped by slug, so the selector can offer one entry per game with a language choice. */
export function guidesBySlug(): Map<string, GuideMeta[]> {
  const groups = new Map<string, GuideMeta[]>();
  for (const meta of guideMetas) {
    const list = groups.get(meta.slug) ?? [];
    list.push(meta);
    groups.set(meta.slug, list);
  }
  return groups;
}

export async function loadGuide(key: string): Promise<Guide> {
  const path = pathByKey.get(key);
  const loader = path ? guideLoaders[path] : undefined;
  if (!loader) throw new Error(`Unknown guide "${key}"`);
  return guideSchema.parse(await loader());
}
