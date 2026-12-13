import { useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { ChecklistTrackerCard } from "./ChecklistTrackerCard.tsx";
import { CounterTrackerCard } from "./CounterTrackerCard.tsx";
import { MissablesRadar } from "./MissablesRadar.tsx";
import { NotesTrackerCard } from "./NotesTrackerCard.tsx";

export function TrackersTab({ onGoToCard }: { onGoToCard: (cardId: string) => void }) {
  const { t } = useLocale();
  const { guide } = useProgressStore();

  return (
    <div className="space-y-4 px-4 pb-24 pt-4 lg:px-6 lg:pb-10 lg:pt-6">
      <MissablesRadar onGoToCard={onGoToCard} />
      {guide.trackers.length === 0 && <p className="text-center text-gray-400">{t.trackers.empty}</p>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {guide.trackers.map((tracker) => {
          switch (tracker.type) {
            case "counter":
              return <CounterTrackerCard key={tracker.id} tracker={tracker} />;
            case "checklist":
              return <ChecklistTrackerCard key={tracker.id} tracker={tracker} />;
            case "notes":
              return <NotesTrackerCard key={tracker.id} tracker={tracker} />;
            default:
              return null;
          }
        })}
      </div>
    </div>
  );
}
