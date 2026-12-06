import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardTotals } from "@/core/guide/summary.ts";
import * as actions from "@/core/progress/actions.ts";
import { newEnvelope } from "@/core/progress/envelope.ts";
import {
  clearProgress,
  type KeyValueStorage,
  readProgress,
  storageKey,
  writeProgress,
} from "@/core/progress/repository.ts";
import { type Card, type Guide, guideKey } from "../types/guide.schema.ts";
import type { ProgressData, ProgressEnvelope } from "../types/progress.schema.ts";

const WRITE_DELAY_MS = 250;

function defaultStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const memoryStorage = (): KeyValueStorage => {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
};

export type GameProgress = ReturnType<typeof useGameProgress>;

export function useGameProgress(guide: Guide, storage: KeyValueStorage | null = defaultStorage()) {
  const store = useMemo(() => storage ?? memoryStorage(), [storage]);
  const key = guideKey(guide.meta);
  const [envelope, setEnvelope] = useState<ProgressEnvelope>(() => readProgress(guide, key, store));
  const [saveFailed, setSaveFailed] = useState(false);
  const pending = useRef<{ key: string; envelope: ProgressEnvelope } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const job = pending.current;
    pending.current = null;
    if (job) setSaveFailed(!writeProgress(job.key, job.envelope, store));
  }, [store]);

  // Reload when the guide changes. Flush first so the previous game's edits are not lost.
  useEffect(() => {
    flush();
    setEnvelope(readProgress(guide, key, store));
  }, [guide, key, store, flush]);

  // Pick up edits made in another tab.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey(key)) setEnvelope(readProgress(guide, key, store));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [guide, key, store]);

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const update = useCallback(
    (change: (data: ProgressData) => ProgressData) => {
      setEnvelope((prev) => {
        const next = { ...prev, updatedAt: new Date().toISOString(), data: change(prev.data) };
        pending.current = { key, envelope: next };
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(flush, WRITE_DELAY_MS);
        return next;
      });
    },
    [key, flush],
  );

  const reset = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    pending.current = null;
    clearProgress(key, store);
    setEnvelope(newEnvelope(guide.meta.version));
  }, [key, store, guide.meta.version]);

  /** Re-reads storage, e.g. after an import wrote to it directly. */
  const reload = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    pending.current = null;
    setEnvelope(readProgress(guide, key, store));
  }, [guide, key, store]);

  const totals = useMemo(() => cardTotals(guide, envelope.data), [guide, envelope.data]);

  return {
    key,
    progress: envelope.data,
    totals,
    saveFailed,
    reset,
    reload,
    flush,
    toggleCard: (cardId: string) => update((d) => actions.toggleCard(d, cardId)),
    toggleSubtask: (card: Card, subtaskId: string) => update((d) => actions.toggleSubtask(d, card, subtaskId)),
    setCounter: (trackerId: string, value: number) => update((d) => actions.setCounter(d, trackerId, value)),
    toggleChecklistItem: (itemId: string) => update((d) => actions.toggleChecklistItem(d, itemId)),
    setUi: (patch: Partial<ProgressData["ui"]>) => update((d) => actions.setUi(d, patch)),
  };
}
