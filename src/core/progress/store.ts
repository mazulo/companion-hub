import { type Guide, guideKey } from "@/types/guide.schema.ts";
import type { ProgressData, ProgressEnvelope } from "@/types/progress.schema.ts";
import { newEnvelope } from "./envelope.ts";
import { clearProgress, type KeyValueStorage, readProgress, storageKey, writeProgress } from "./repository.ts";

export const WRITE_DELAY_MS = 250;

export type ProgressSnapshot = { readonly data: ProgressData; readonly saveFailed: boolean };

export type ProgressStore = {
  readonly key: string;
  readonly guide: Guide;
  subscribe(listener: () => void): () => void;
  getSnapshot(): ProgressSnapshot;
  /** Applies a pure change to the current data. Saved after a short delay. */
  update(change: (data: ProgressData) => ProgressData): void;
  /** Writes any pending change now. */
  flush(): void;
  /** Erases saved progress for this guide. */
  reset(): void;
  /** Re-reads storage, dropping any pending change. Used after an import wrote to storage directly. */
  reload(): void;
};

/**
 * Progress for one guide, outside React. Read it with useSyncExternalStore.
 *
 * Rules: changes are computed synchronously from the current snapshot; writes are debounced;
 * a change from another tab wins over a pending local one; reset and reload cancel pending writes;
 * the last subscriber leaving flushes and detaches window listeners.
 */
export function createProgressStore(guide: Guide, storage: KeyValueStorage): ProgressStore {
  const key = guideKey(guide.meta);
  let envelope: ProgressEnvelope = readProgress(guide, key, storage);
  let snapshot: ProgressSnapshot = { data: envelope.data, saveFailed: false };
  let timer: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();

  const emit = (next: Partial<ProgressSnapshot>) => {
    snapshot = { ...snapshot, ...next };
    for (const listener of listeners) listener();
  };

  const cancelPending = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  const flush = () => {
    if (!timer) return;
    cancelPending();
    envelope = { ...envelope, data: snapshot.data, updatedAt: new Date().toISOString() };
    const saved = writeProgress(key, envelope, storage);
    if (saved === snapshot.saveFailed) emit({ saveFailed: !saved });
  };

  const reload = () => {
    cancelPending();
    envelope = readProgress(guide, key, storage);
    emit({ data: envelope.data });
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey(key)) reload();
  };

  return {
    key,
    guide,
    subscribe(listener) {
      if (listeners.size === 0) {
        window.addEventListener("storage", onStorage);
        window.addEventListener("pagehide", flush);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        flush();
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("pagehide", flush);
      };
    },
    getSnapshot: () => snapshot,
    update(change) {
      emit({ data: change(snapshot.data) });
      cancelPending();
      timer = setTimeout(flush, WRITE_DELAY_MS);
    },
    flush,
    reset() {
      cancelPending();
      clearProgress(key, storage);
      envelope = newEnvelope(guide.meta.version);
      emit({ data: envelope.data, saveFailed: false });
    },
    reload,
  };
}

const cache = new WeakMap<KeyValueStorage, Map<string, ProgressStore>>();

/** One store per storage and guide key. A new guide object for the same key, as after HMR, gets a fresh store. */
export function getProgressStore(guide: Guide, storage: KeyValueStorage): ProgressStore {
  const stores = cache.get(storage) ?? new Map<string, ProgressStore>();
  cache.set(storage, stores);
  const key = guideKey(guide.meta);
  const cached = stores.get(key);
  if (cached?.guide === guide) return cached;
  cached?.flush();
  const store = createProgressStore(guide, storage);
  stores.set(key, store);
  return store;
}
