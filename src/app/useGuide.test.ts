import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import demoEn from "@/data/games/example-demo.en.json";
import demoPt from "@/data/games/example-demo.pt-BR.json";
import { type Guide, guideSchema } from "@/types/guide.schema.ts";
import { useGuide } from "./useGuide.ts";

const ptGuide = guideSchema.parse(demoPt);
const enGuide = guideSchema.parse(demoEn);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useGuide", () => {
  it("transitions from loading to ready", async () => {
    const req = deferred<Guide>();
    const loader = vi.fn(() => req.promise);
    const { result } = renderHook(() => useGuide("example-demo.pt-BR", loader));

    expect(result.current).toEqual({ status: "loading" });

    await act(async () => {
      req.resolve(ptGuide);
    });
    await waitFor(() => expect(result.current).toEqual({ status: "ready", guide: ptGuide }));
  });

  it("reports error when loading fails", async () => {
    const loader = vi.fn(() => Promise.reject(new Error("missing")));
    const { result } = renderHook(() => useGuide("unknown.en", loader));

    await waitFor(() => expect(result.current).toEqual({ status: "error" }));
  });

  it("ignores stale responses when key changes", async () => {
    const first = deferred<Guide>();
    const second = deferred<Guide>();
    const loader = vi.fn((key: string) => (key === "a" ? first.promise : second.promise));

    const { result, rerender } = renderHook(({ key }) => useGuide(key, loader), {
      initialProps: { key: "a" },
    });

    rerender({ key: "b" });
    expect(result.current).toEqual({ status: "loading" });

    await act(async () => {
      first.resolve(ptGuide);
    });
    expect(result.current).toEqual({ status: "loading" });

    await act(async () => {
      second.resolve(enGuide);
    });
    await waitFor(() => expect(result.current).toEqual({ status: "ready", guide: enGuide }));
  });
});
