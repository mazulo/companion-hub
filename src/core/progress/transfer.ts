import { APP_ID, type ExportFile, PROGRESS_SCHEMA_VERSION } from "@/types/progress.schema.ts";
import { migrate } from "./envelope.ts";
import { type KeyValueStorage, storageKey, writeProgress } from "./repository.ts";

export function buildExport(keys: string[], storage: KeyValueStorage): ExportFile {
  const games: ExportFile["games"] = {};
  for (const key of keys) {
    try {
      const raw = storage.getItem(storageKey(key));
      const envelope = raw ? migrate(JSON.parse(raw)) : null;
      if (envelope) games[key] = envelope;
    } catch {
      // Skip unreadable entries.
    }
  }
  return {
    app: APP_ID,
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    games,
  };
}

export type ImportResult = { imported: string[]; skipped: string[] };

/** Overwrites progress per game. Unknown guide keys are skipped and reported. */
export function applyImport(file: ExportFile, knownKeys: Set<string>, storage: KeyValueStorage): ImportResult {
  const result: ImportResult = { imported: [], skipped: [] };
  for (const [key, envelope] of Object.entries(file.games)) {
    if (knownKeys.has(key) && writeProgress(key, envelope, storage)) result.imported.push(key);
    else result.skipped.push(key);
  }
  return result;
}
