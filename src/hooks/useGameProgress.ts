import { useMemo, useSyncExternalStore } from "react";
import { cardTotals } from "@/core/guide/summary.ts";
import * as actions from "@/core/progress/actions.ts";
import { appStorage, type KeyValueStorage } from "@/core/progress/repository.ts";
import { getProgressStore } from "@/core/progress/store.ts";
import type { Card, Guide } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";

export type GameProgress = ReturnType<typeof useGameProgress>;

/**
 * Temporary adapter over the progress store, keeping the old API while screens move to
 * the store hooks one feature at a time. Removed in R7.
 */
export function useGameProgress(guide: Guide, storage: KeyValueStorage = appStorage()) {
  const store = getProgressStore(guide, storage);
  const { data, saveFailed } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const totals = useMemo(() => cardTotals(guide, data), [guide, data]);

  return {
    key: store.key,
    progress: data,
    totals,
    saveFailed,
    reset: store.reset,
    reload: store.reload,
    flush: store.flush,
    toggleCard: (cardId: string) => store.update((d) => actions.toggleCard(d, cardId)),
    toggleSubtask: (card: Card, subtaskId: string) => store.update((d) => actions.toggleSubtask(d, card, subtaskId)),
    setCounter: (trackerId: string, value: number) => store.update((d) => actions.setCounter(d, trackerId, value)),
    toggleChecklistItem: (itemId: string) => store.update((d) => actions.toggleChecklistItem(d, itemId)),
    setUi: (patch: Partial<ProgressData["ui"]>) => store.update((d) => actions.setUi(d, patch)),
  };
}
