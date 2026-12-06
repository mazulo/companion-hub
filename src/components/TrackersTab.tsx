import type { ReactNode } from "react";
import { missableCards } from "@/core/guide/summary.ts";
import type { GameProgress } from "../hooks/useGameProgress.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import type { ChecklistTracker, CounterTracker, Guide, NotesTracker } from "../types/guide.schema.ts";

type Props = { guide: Guide; game: GameProgress; onGoToCard: (cardId: string) => void };

export function TrackersTab({ guide, game, onGoToCard }: Props) {
  const { t } = useLocale();

  return (
    <div className="space-y-4 px-4 pb-24 pt-4">
      <MissablesRadar guide={guide} game={game} onGoToCard={onGoToCard} />
      {guide.trackers.length === 0 && <p className="text-center text-gray-400">{t.noTrackers}</p>}
      {guide.trackers.map((tracker) => {
        switch (tracker.type) {
          case "counter":
            return <Counter key={tracker.id} tracker={tracker} game={game} />;
          case "checklist":
            return <Checklist key={tracker.id} tracker={tracker} game={game} />;
          case "notes":
            return <Notes key={tracker.id} tracker={tracker} />;
          default:
            return null;
        }
      })}
    </div>
  );
}

function Panel({ title, badge, children }: { title: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-obsidian-700 bg-obsidian-800 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {badge}
      </div>
      {children}
    </section>
  );
}

function CountBadge({ done, total }: { done: number; total: number }) {
  const complete = done >= total;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
        complete ? "bg-emerald-done/20 text-emerald-done" : "bg-obsidian-700 text-gray-300"
      }`}
    >
      {done}/{total}
    </span>
  );
}

function MissablesRadar({ guide, game, onGoToCard }: Props) {
  const { t } = useLocale();
  const items = missableCards(guide);
  const pending = items.filter(({ card }) => !game.progress.cards[card.id]).length;
  // Pending first, so what still needs action sits on top.
  const sorted = [...items].sort(
    (a, b) => Number(!!game.progress.cards[a.card.id]) - Number(!!game.progress.cards[b.card.id]),
  );

  return (
    <section className="rounded-2xl border border-missable/40 bg-missable/5 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-semibold text-missable">⚠️ {t.missablesRadar}</h2>
        {items.length > 0 && <span className="text-xs text-missable">{t.missablesPending(pending)}</span>}
      </div>
      {items.length === 0 && <p className="text-sm text-gray-400">{t.missablesEmpty}</p>}
      <ul className="space-y-2">
        {sorted.map(({ card, sectionTitle }) => {
          const done = !!game.progress.cards[card.id];
          return (
            <li key={card.id} className="flex items-center gap-3 rounded-xl bg-obsidian-800 p-3">
              <span
                className={`size-2.5 shrink-0 rounded-full ${done ? "bg-emerald-done" : "bg-missable"}`}
                aria-label={done ? t.done : t.pending}
                role="img"
              />
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-medium ${done ? "text-gray-400 line-through" : ""}`}>
                  {card.title}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {sectionTitle} · {card.areaLabel}
                </p>
              </div>
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-lg bg-obsidian-700 px-3 text-sm text-accent hover:bg-obsidian-600"
                onClick={() => onGoToCard(card.id)}
              >
                {t.goToCard}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Counter({ tracker, game }: { tracker: CounterTracker; game: GameProgress }) {
  const { t } = useLocale();
  const value = game.progress.counters[tracker.id] ?? 0;
  const set = (next: number) => game.setCounter(tracker.id, next);

  return (
    <Panel title={tracker.title} badge={<CountBadge done={value} total={tracker.target} />}>
      {tracker.description && <p className="text-sm text-gray-400">{tracker.description}</p>}
      <div className="mt-3 flex items-center justify-center gap-6">
        <button
          type="button"
          className="size-12 rounded-full bg-obsidian-700 text-2xl hover:bg-obsidian-600 disabled:opacity-40"
          onClick={() => set(value - 1)}
          disabled={value === 0}
          aria-label={t.decrease(tracker.title)}
        >
          −
        </button>
        <output className="min-w-20 text-center text-3xl font-bold tabular-nums" aria-live="polite">
          {value}
          <span className="text-lg text-gray-500">/{tracker.target}</span>
        </output>
        <button
          type="button"
          className="size-12 rounded-full bg-obsidian-700 text-2xl hover:bg-obsidian-600"
          onClick={() => set(value + 1)}
          aria-label={t.increase(tracker.title)}
        >
          +
        </button>
      </div>
      {tracker.note && <p className="mt-3 rounded-lg bg-obsidian-700/60 p-2 text-sm text-accent">💡 {tracker.note}</p>}
    </Panel>
  );
}

function Checklist({ tracker, game }: { tracker: ChecklistTracker; game: GameProgress }) {
  const done = tracker.items.filter((i) => game.progress.checklist[i.id]).length;

  return (
    <Panel title={tracker.title} badge={<CountBadge done={done} total={tracker.items.length} />}>
      {tracker.description && <p className="mb-2 text-sm text-gray-400">{tracker.description}</p>}
      <ul className="space-y-1">
        {tracker.items.map((item) => {
          const checked = !!game.progress.checklist[item.id];
          return (
            <li key={item.id}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-obsidian-700">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-emerald-done"
                  checked={checked}
                  onChange={() => game.toggleChecklistItem(item.id)}
                  aria-label={item.label}
                />
                <span>
                  <span className={`block text-sm ${checked ? "text-gray-400 line-through" : ""}`}>{item.label}</span>
                  {item.hint && <span className="block text-xs text-gray-500">{item.hint}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Notes({ tracker }: { tracker: NotesTracker }) {
  return (
    <Panel title={tracker.title}>
      {tracker.description && <p className="mb-2 text-sm text-gray-400">{tracker.description}</p>}
      <ul className="space-y-2">
        {tracker.entries.map((entry) => (
          <li key={entry.title} className="rounded-lg bg-obsidian-700/60 p-3">
            <p className="text-sm font-medium text-accent">{entry.title}</p>
            <p className="text-sm text-gray-200">{entry.body}</p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
