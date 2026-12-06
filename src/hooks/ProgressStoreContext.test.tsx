import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { toggleCard } from "@/core/progress/actions.ts";
import type { KeyValueStorage } from "@/core/progress/repository.ts";
import demo from "@/data/games/example-demo.pt-BR.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { ProgressStoreProvider, useProgress, useProgressStore } from "./ProgressStoreContext.tsx";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("ProgressStoreContext", () => {
  it("throws when hooks are called outside ProgressStoreProvider", () => {
    expect(() => renderHook(() => useProgressStore())).toThrow(/ProgressStoreProvider/);
    expect(() => renderHook(() => useProgress((s) => s.saveFailed))).toThrow(/ProgressStoreProvider/);
  });

  it("reads selected slices and reacts to store updates", () => {
    const storage = memory();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ProgressStoreProvider guide={guide} storage={storage}>
        {children}
      </ProgressStoreProvider>
    );

    const { result } = renderHook(
      () => ({
        store: useProgressStore(),
        done: useProgress((s) => !!s.data.cards["c-first-bench"]),
      }),
      { wrapper },
    );

    expect(result.current.done).toBe(false);

    act(() => {
      result.current.store.update((data) => toggleCard(data, "c-first-bench"));
    });
    expect(result.current.done).toBe(true);
  });
});
