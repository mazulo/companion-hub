import { createContext, type ReactNode, useContext, useSyncExternalStore } from "react";
import { appStorage, type KeyValueStorage } from "@/core/progress/repository.ts";
import { getProgressStore, type ProgressSnapshot, type ProgressStore } from "@/core/progress/store.ts";
import type { Guide } from "@/types/guide.schema.ts";

const ProgressStoreContext = createContext<ProgressStore | null>(null);

export function ProgressStoreProvider({
  guide,
  storage = appStorage(),
  children,
}: {
  guide: Guide;
  storage?: KeyValueStorage;
  children: ReactNode;
}) {
  const store = getProgressStore(guide, storage);
  return <ProgressStoreContext.Provider value={store}>{children}</ProgressStoreContext.Provider>;
}

export function useProgressStore(): ProgressStore {
  const store = useContext(ProgressStoreContext);
  if (!store) throw new Error("useProgressStore must be used inside ProgressStoreProvider");
  return store;
}

/**
 * Subscribes to a slice of the active guide's progress snapshot.
 * The selector must return a primitive or a reference already stored on the snapshot.
 */
export function useProgress<T>(selector: (snapshot: ProgressSnapshot) => T): T {
  const store = useProgressStore();
  return useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()));
}
