import { setCounter } from "@/core/progress/actions.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { CounterTracker } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { CountBadge, TrackerPanel } from "./TrackerPanel.tsx";

export function CounterTrackerCard({ tracker }: { tracker: CounterTracker }) {
  const { t } = useLocale();
  const store = useProgressStore();
  const value = useProgress((s) => s.data.counters[tracker.id] ?? 0);
  const set = (next: number) => store.update((data) => setCounter(data, tracker.id, next));

  return (
    <TrackerPanel title={tracker.title} badge={<CountBadge done={value} total={tracker.target} />}>
      {tracker.description && <p className="text-sm text-gray-400">{tracker.description}</p>}
      <div className="mt-3 flex items-center justify-center gap-6">
        <Button
          size="icon"
          className="size-12 rounded-full text-2xl"
          onClick={() => set(value - 1)}
          disabled={value === 0}
          aria-label={t.trackers.decrease(tracker.title)}
        >
          −
        </Button>
        <output className="min-w-20 text-center text-3xl font-bold tabular-nums" aria-live="polite">
          {value}
          <span className="text-lg text-gray-500">/{tracker.target}</span>
        </output>
        <Button
          size="icon"
          className="size-12 rounded-full text-2xl"
          onClick={() => set(value + 1)}
          aria-label={t.trackers.increase(tracker.title)}
        >
          +
        </Button>
      </div>
      {tracker.note && <p className="mt-3 rounded-lg bg-obsidian-700/60 p-2 text-sm text-accent">💡 {tracker.note}</p>}
    </TrackerPanel>
  );
}
