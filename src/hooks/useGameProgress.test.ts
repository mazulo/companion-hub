import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type KeyValueStorage, storageKey } from "@/core/progress/progressStore.ts";
import demo from "../data/games/example-demo.pt-BR.json";
import { guideSchema } from "../types/guide.schema.ts";
import { useGameProgress } from "./useGameProgress.ts";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

afterEach(() => vi.useRealTimers());

describe("useGameProgress", () => {
  it("updates totals and writes after the debounce", () => {
    vi.useFakeTimers();
    const s = memory();
    const { result } = renderHook(() => useGameProgress(guide, s));

    act(() => result.current.toggleCard("c-first-bench"));
    expect(result.current.totals).toEqual({ done: 1, total: 6, percent: 17 });
    expect(s.map.has(storageKey("example-demo.pt-BR"))).toBe(false);

    act(() => vi.advanceTimersByTime(300));
    const saved = JSON.parse(s.map.get(storageKey("example-demo.pt-BR"))!);
    expect(saved.data.cards).toEqual({ "c-first-bench": true });
  });

  it("flushes pending writes on unmount", () => {
    const s = memory();
    const { result, unmount } = renderHook(() => useGameProgress(guide, s));
    act(() => result.current.setCounter("t-mask-shards", 2));
    unmount();
    const saved = JSON.parse(s.map.get(storageKey("example-demo.pt-BR"))!);
    expect(saved.data.counters).toEqual({ "t-mask-shards": 2 });
  });

  it("reset clears saved progress", () => {
    const s = memory();
    const { result } = renderHook(() => useGameProgress(guide, s));
    act(() => result.current.toggleCard("c-elevator"));
    act(() => result.current.flush());
    act(() => result.current.reset());
    expect(result.current.totals.done).toBe(0);
    expect(s.map.has(storageKey("example-demo.pt-BR"))).toBe(false);
  });
});
