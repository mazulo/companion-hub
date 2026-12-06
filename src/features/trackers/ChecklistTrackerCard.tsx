import { toggleChecklistItem } from "@/core/progress/actions.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import type { ChecklistTracker } from "@/types/guide.schema.ts";
import { cn } from "@/ui/cn.ts";
import { CountBadge, TrackerPanel } from "./TrackerPanel.tsx";

export function ChecklistTrackerCard({ tracker }: { tracker: ChecklistTracker }) {
  const store = useProgressStore();
  const checklist = useProgress((s) => s.data.checklist);
  const done = tracker.items.filter((i) => checklist[i.id]).length;

  return (
    <TrackerPanel title={tracker.title} badge={<CountBadge done={done} total={tracker.items.length} />}>
      {tracker.description && <p className="mb-2 text-sm text-gray-400">{tracker.description}</p>}
      <ul className="space-y-1">
        {tracker.items.map((item) => {
          const checked = !!checklist[item.id];
          return (
            <li key={item.id}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-obsidian-700">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-emerald-done"
                  checked={checked}
                  onChange={() => store.update((data) => toggleChecklistItem(data, item.id))}
                  aria-label={item.label}
                />
                <span>
                  <span className={cn("block text-sm", checked && "text-gray-400 line-through")}>{item.label}</span>
                  {item.hint && <span className="block text-xs text-gray-500">{item.hint}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </TrackerPanel>
  );
}
