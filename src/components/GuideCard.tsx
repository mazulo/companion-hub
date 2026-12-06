import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import type { Card } from "../types/guide.schema.ts";

type Props = {
  card: Card;
  done: boolean;
  subtasksDone: Record<string, boolean>;
  open: boolean;
  highlighted: boolean;
  mapAreaName?: string | undefined;
  onToggleOpen: () => void;
  onToggleDone: () => void;
  onToggleSubtask: (subtaskId: string) => void;
  onOpenMap?: (() => void) | undefined;
};

export function GuideCard(props: Props) {
  const { card, done, subtasksDone, open, highlighted, mapAreaName } = props;
  const { t } = useLocale();
  const drawerId = `drawer-${card.id}`;
  const subtasks = card.subtasks ?? [];
  const subDone = subtasks.filter((s) => subtasksDone[s.id]).length;
  const { whereToGo, steps, tips } = card.details;

  return (
    <article
      id={`card-${card.id}`}
      className={`scroll-mt-[calc(var(--header-h,96px)+64px)] rounded-2xl border bg-obsidian-800 transition-colors ${
        highlighted ? "border-accent" : card.missable && !done ? "border-missable/40" : "border-obsidian-700"
      } ${done ? "opacity-70" : ""}`}
    >
      <div className="flex gap-3 p-3">
        <input
          type="checkbox"
          className="mt-0.5 size-6 shrink-0 cursor-pointer accent-emerald-done"
          checked={done}
          onChange={props.onToggleDone}
          aria-label={t.markDone(card.title)}
        />
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={props.onToggleOpen}
          aria-expanded={open}
          aria-controls={drawerId}
        >
          <span className="flex flex-wrap items-center gap-1.5">
            <span className={`font-semibold ${done ? "text-gray-400 line-through" : ""}`}>{card.title}</span>
            <span className="rounded bg-obsidian-700 px-1.5 py-0.5 text-[11px] text-gray-300">{card.areaLabel}</span>
            {card.missable && (
              <span className="rounded bg-missable/15 px-1.5 py-0.5 text-[11px] font-medium text-missable">
                ⚠️ {t.missable}
              </span>
            )}
            {card.needsVerification && (
              <span className="rounded bg-obsidian-600 px-1.5 py-0.5 text-[11px] text-gray-300">
                {t.needsVerification}
              </span>
            )}
          </span>
          <span className="mt-1 block truncate text-sm text-gray-400">{card.summary}</span>
          <span className="mt-2 flex items-center gap-2 text-xs">
            {subtasks.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 tabular-nums ${
                  subDone === subtasks.length ? "bg-emerald-done/20 text-emerald-done" : "bg-obsidian-700 text-gray-300"
                }`}
              >
                {subDone}/{subtasks.length}
              </span>
            )}
            <span className="ml-auto text-accent">{open ? `▴ ${t.hideDetails}` : `▾ ${t.details}`}</span>
          </span>
        </button>
      </div>

      <div id={drawerId} className="drawer" data-open={open}>
        <div>
          <div className="space-y-4 border-t border-obsidian-700 px-4 pb-4 pt-3 text-sm" inert={!open}>
            {card.missable && card.missableWarning && (
              <p className="rounded-lg bg-missable/10 p-3 text-missable">⚠️ {card.missableWarning}</p>
            )}
            {whereToGo && (
              <DetailBlock title={`📍 ${t.whereToGo}`}>
                <p className="text-gray-200">{whereToGo}</p>
              </DetailBlock>
            )}
            {steps && steps.length > 0 && (
              <DetailBlock title={`👣 ${t.steps}`}>
                <ol className="list-decimal space-y-1 pl-5 text-gray-200">
                  {steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </DetailBlock>
            )}
            {tips && tips.length > 0 && (
              <DetailBlock title={`💡 ${t.tips}`}>
                <ul className="list-disc space-y-1 pl-5 text-gray-200">
                  {tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </DetailBlock>
            )}
            {subtasks.length > 0 && (
              <DetailBlock title={`☑️ ${t.subtasks}`}>
                <ul className="space-y-1">
                  {subtasks.map((sub) => (
                    <li key={sub.id}>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-obsidian-700">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0 accent-emerald-done"
                          checked={!!subtasksDone[sub.id]}
                          onChange={() => props.onToggleSubtask(sub.id)}
                          aria-label={sub.label}
                        />
                        <span className={subtasksDone[sub.id] ? "text-gray-400 line-through" : "text-gray-200"}>
                          {sub.label}
                          {sub.note && <span className="ml-2 text-xs text-gray-500">{sub.note}</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </DetailBlock>
            )}
            {props.onOpenMap && mapAreaName && (
              <button
                type="button"
                className="min-h-11 w-full rounded-lg bg-obsidian-700 px-3 font-medium text-accent hover:bg-obsidian-600"
                onClick={props.onOpenMap}
              >
                🗺️ {t.viewMap(mapAreaName)}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function DetailBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">{title}</h3>
      {children}
    </section>
  );
}
