import type { NotesTracker } from "@/types/guide.schema.ts";
import { TrackerPanel } from "./TrackerPanel.tsx";

export function NotesTrackerCard({ tracker }: { tracker: NotesTracker }) {
  return (
    <TrackerPanel title={tracker.title}>
      {tracker.description && <p className="mb-2 text-sm text-gray-400">{tracker.description}</p>}
      <ul className="space-y-2">
        {tracker.entries.map((entry) => (
          <li key={entry.title} className="rounded-lg bg-obsidian-700/60 p-3">
            <p className="text-sm font-medium text-accent">{entry.title}</p>
            <p className="text-sm text-gray-200">{entry.body}</p>
          </li>
        ))}
      </ul>
    </TrackerPanel>
  );
}
