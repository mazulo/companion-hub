import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import demo from "@/data/games/example-demo.en.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { toggleCard } from "./actions.ts";
import { newEnvelope } from "./envelope.ts";
import { type KeyValueStorage, memoryStorage, storageKey, writeProgress } from "./repository.ts";
import { createProgressStore, getProgressStore, WRITE_DELAY_MS } from "./store.ts";

const guide = guideSchema.parse(demo);
const KEY = "example-demo.en";

function spyStorage(): KeyValueStorage & { writes: number } {
  const inner = memoryStorage();
  const spy = {
    writes: 0,
    getItem: inner.getItem,
    removeItem: inner.removeItem,
    setItem: (k: string, v: string) => {
      spy.writes += 1;
      inner.setItem(k, v);
    },
  };
  return spy;
}

const saved = (storage: KeyValueStorage) => JSON.parse(storage.getItem(storageKey(KEY)) ?? "null")?.data;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("progress store", () => {
  it("applies changes synchronously and notifies subscribers", () => {
    const store = createProgressStore(guide, memoryStorage());
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((d) => toggleCard(d, "c-first-bench"));
    expect(store.getSnapshot().data.cards["c-first-bench"]).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("debounces writes into one", () => {
    const storage = spyStorage();
    const store = createProgressStore(guide, storage);
    store.update((d) => toggleCard(d, "c-first-bench"));
    store.update((d) => toggleCard(d, "c-dash-cloak"));
    expect(storage.writes).toBe(0);
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(storage.writes).toBe(1);
    expect(saved(storage).cards).toEqual({ "c-first-bench": true, "c-dash-cloak": true });
  });

  it("flushes when the last subscriber leaves, as when switching guides", () => {
    const storage = memoryStorage();
    const store = createProgressStore(guide, storage);
    const unsubscribe = store.subscribe(() => {});
    store.update((d) => toggleCard(d, "c-elevator"));
    unsubscribe();
    expect(saved(storage).cards).toEqual({ "c-elevator": true });
  });

  it("lets another tab win over a pending local change", () => {
    const storage = memoryStorage();
    const store = createProgressStore(guide, storage);
    store.subscribe(() => {});
    store.update((d) => toggleCard(d, "c-first-bench"));

    writeProgress(
      KEY,
      newEnvelope(guide.meta.version, { ...store.getSnapshot().data, cards: { "c-elevator": true } }),
      storage,
    );
    window.dispatchEvent(new StorageEvent("storage", { key: storageKey(KEY) }));
    vi.advanceTimersByTime(WRITE_DELAY_MS);

    expect(store.getSnapshot().data.cards).toEqual({ "c-elevator": true });
    expect(saved(storage).cards).toEqual({ "c-elevator": true });
  });

  it("reset and reload cancel the pending write", () => {
    const storage = spyStorage();
    const store = createProgressStore(guide, storage);
    store.update((d) => toggleCard(d, "c-first-bench"));
    store.reset();
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(storage.writes).toBe(0);
    expect(store.getSnapshot().data.cards).toEqual({});

    store.update((d) => toggleCard(d, "c-dash-cloak"));
    store.reload();
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(storage.writes).toBe(0);
  });

  it("reports a failed save in the snapshot and clears it once saving works again", () => {
    let full = true;
    const inner = memoryStorage();
    const storage: KeyValueStorage = {
      ...inner,
      setItem: (k, v) => {
        if (full) throw new Error("quota");
        inner.setItem(k, v);
      },
    };
    const store = createProgressStore(guide, storage);
    store.update((d) => toggleCard(d, "c-first-bench"));
    store.flush();
    expect(store.getSnapshot().saveFailed).toBe(true);

    full = false;
    store.update((d) => toggleCard(d, "c-dash-cloak"));
    store.flush();
    expect(store.getSnapshot().saveFailed).toBe(false);
  });

  it("detaches window listeners when the last subscriber leaves", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const store = createProgressStore(guide, memoryStorage());
    const a = store.subscribe(() => {});
    const b = store.subscribe(() => {});
    a();
    expect(remove).not.toHaveBeenCalled();
    b();
    expect(remove.mock.calls.map(([type]) => type).sort()).toEqual(["pagehide", "storage"]);
    remove.mockRestore();
  });

  it("caches one store per storage and guide, and replaces it when the guide object changes", () => {
    const storage = memoryStorage();
    const first = getProgressStore(guide, storage);
    expect(getProgressStore(guide, storage)).toBe(first);
    expect(getProgressStore(guide, memoryStorage())).not.toBe(first);
    expect(getProgressStore(guideSchema.parse(demo), storage)).not.toBe(first);
  });
});
