import { missableCards } from "@/core/guide/summary.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { Card } from "@/ui/Card.tsx";
import { cn } from "@/ui/cn.ts";
import { AlertIcon } from "@/ui/icons.tsx";

export function MissablesRadar({ onGoToCard }: { onGoToCard: (cardId: string) => void }) {
  const { t } = useLocale();
  const { guide } = useProgressStore();
  const cards = useProgress((s) => s.data.cards);
  const items = missableCards(guide);
  const pending = items.filter(({ card }) => !cards[card.id]).length;
  // Pending first, so what still needs action sits on top.
  const sorted = [...items].sort((a, b) => Number(!!cards[a.card.id]) - Number(!!cards[b.card.id]));

  return (
    <Card as="section" tone="missableTint" className="p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 font-semibold text-missable">
          <AlertIcon />
          {t.trackers.missablesRadar}
        </h2>
        {items.length > 0 && <span className="text-xs text-missable">{t.trackers.missablesPending(pending)}</span>}
      </div>
      {items.length === 0 && <p className="text-sm text-gray-400">{t.trackers.missablesEmpty}</p>}
      <ul className="space-y-2">
        {sorted.map(({ card, sectionTitle }) => {
          const done = !!cards[card.id];
          return (
            <li key={card.id} className="flex items-center gap-3 rounded-xl bg-obsidian-800 p-3">
              <span
                className={cn("size-2.5 shrink-0 rounded-full", done ? "bg-emerald-done" : "bg-missable")}
                aria-label={done ? t.trackers.done : t.trackers.pending}
                role="img"
              />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-sm font-medium", done && "text-gray-400 line-through")}>{card.title}</p>
                <p className="truncate text-xs text-gray-500">
                  {sectionTitle} · {card.areaLabel}
                </p>
              </div>
              <Button variant="secondary" className="shrink-0 text-accent" onClick={() => onGoToCard(card.id)}>
                {t.trackers.goToCard}
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
