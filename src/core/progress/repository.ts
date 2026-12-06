import type { Guide } from "@/types/guide.schema.ts";
import type { ProgressEnvelope } from "@/types/progress.schema.ts";
import { migrate, newEnvelope, pruneToGuide } from "./envelope.ts";

export const STORAGE_PREFIX = "companion_hub:v1:progress:";

export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function storageKey(guideKey: string): string {
  return STORAGE_PREFIX + guideKey;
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

export function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

let shared: KeyValueStorage | null = null;

/**
 * The storage the whole app uses: localStorage, or one in-memory store when the browser blocks it.
 * Every reader and writer goes through this, so export always sees what the screens saved.
 */
export function appStorage(): KeyValueStorage {
  if (shared) return shared;
  try {
    const probe = "companion_hub:probe";
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    shared = window.localStorage;
  } catch {
    shared = memoryStorage();
  }
  return shared;
}
