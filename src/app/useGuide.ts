import { useEffect, useState } from "react";
import { loadGuide } from "@/data/games/index.ts";
import type { Guide } from "@/types/guide.schema.ts";

export type GuideLoadState = { status: "loading" } | { status: "ready"; guide: Guide } | { status: "error" };

/** Loads one guide chunk by key with explicit loading and error states. */
export function useGuide(key: string, loader: (guideKey: string) => Promise<Guide> = loadGuide): GuideLoadState {
  const [result, setResult] = useState<{ key: string; state: GuideLoadState }>({
    key,
    state: { status: "loading" },
  });

  useEffect(() => {
    let cancelled = false;
    loader(key).then(
      (guide) => {
        if (!cancelled) setResult({ key, state: { status: "ready", guide } });
      },
      () => {
        if (!cancelled) setResult({ key, state: { status: "error" } });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, loader]);

  return result.key === key ? result.state : { status: "loading" };
}
