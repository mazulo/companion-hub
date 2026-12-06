import type { Guide } from "../types/guide.schema.ts";
import {
  APP_ID,
  PROGRESS_SCHEMA_VERSION,
  emptyProgress,
  progressEnvelopeSchema,
  type ExportFile,
  type ProgressData,
  type ProgressEnvelope,
} from "../types/progress.schema.ts";

export const STORAGE_PREFIX = "companion_hub:v1:progress:";

export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function storageKey(guideKey: string): string {
  return STORAGE_PREFIX + guideKey;
}

// Each entry upgrades an envelope from version N to N + 1. Empty until the format changes.
const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

export function migrate(raw: unknown): ProgressEnvelope | null {
  if (typeof raw !== "object" || raw === null) return null;
  let current = raw as Record<string, unknown>;
  let version = typeof current.schemaVersion === "number" ? current.schemaVersion : 0;
  while (version < PROGRESS_SCHEMA_VERSION) {
    const step = migrations[version];
    if (!step) return null;
    current = step(current);
    version += 1;
  }
  const parsed = progressEnvelopeSchema.safeParse(current);
  return parsed.success ? parsed.data : null;
}

export function newEnvelope(guideVersion: string, data: ProgressData = emptyProgress()): ProgressEnvelope {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    guideVersion,
    updatedAt: new Date().toISOString(),
    data,
  };
}

/** Drops progress for IDs the guide no longer has. */
export function pruneToGuide(data: ProgressData, guide: Guide): ProgressData {
  const cards = guide.sections.flatMap((s) => s.cards);
  const cardIds = new Set(cards.map((c) => c.id));
  const subtaskIds = new Set(cards.flatMap((c) => c.subtasks?.map((t) => t.id) ?? []));
  const counterIds = new Set(guide.trackers.filter((t) => t.type === "counter").map((t) => t.id));
  const itemIds = new Set(
    guide.trackers.flatMap((t) => (t.type === "checklist" ? t.items.map((i) => i.id) : [])),
  );
  const keep = <T>(record: Record<string, T>, ids: Set<string>) =>
    Object.fromEntries(Object.entries(record).filter(([key]) => ids.has(key)));
  const sectionIds = new Set(guide.sections.map((s) => s.id));

  return {
    cards: keep(data.cards, cardIds),
    subtasks: keep(data.subtasks, subtaskIds),
    counters: keep(data.counters, counterIds),
    checklist: keep(data.checklist, itemIds),
    ui: {
      ...data.ui,
      activeSection:
        data.ui.activeSection && sectionIds.has(data.ui.activeSection) ? data.ui.activeSection : undefined,
    },
  };
}

export function readProgress(guide: Guide, key: string, storage: KeyValueStorage): ProgressEnvelope {
  const version = guide.meta.version;
  let raw: string | null = null;
  try {
    raw = storage.getItem(storageKey(key));
  } catch {
    return newEnvelope(version);
  }
  if (raw === null) return newEnvelope(version);

  let envelope: ProgressEnvelope | null = null;
  try {
    envelope = migrate(JSON.parse(raw));
  } catch {
    envelope = null;
  }

  if (!envelope) {
    // Keep the unreadable copy so the user can recover it by hand.
    try {
      storage.setItem(`${storageKey(key)}:corrupt`, raw);
    } catch {
      // Storage full or blocked. Nothing else to do.
    }
    return newEnvelope(version);
  }

  if (envelope.guideVersion !== version) {
    return newEnvelope(version, pruneToGuide(envelope.data, guide));
  }
  return envelope;
}

export function writeProgress(key: string, envelope: ProgressEnvelope, storage: KeyValueStorage): boolean {
  try {
    storage.setItem(storageKey(key), JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(key: string, storage: KeyValueStorage): void {
  try {
    storage.removeItem(storageKey(key));
  } catch {
    // Ignore blocked storage.
  }
}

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
export function applyImport(
  file: ExportFile,
  knownKeys: Set<string>,
  storage: KeyValueStorage,
): ImportResult {
  const result: ImportResult = { imported: [], skipped: [] };
  for (const [key, envelope] of Object.entries(file.games)) {
    if (knownKeys.has(key) && writeProgress(key, envelope, storage)) result.imported.push(key);
    else result.skipped.push(key);
  }
  return result;
}
