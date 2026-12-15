import type { ReactNode } from "react";
import { toggleCard, toggleSubtask } from "@/core/progress/actions.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Card as GuideCardData } from "@/types/guide.schema.ts";
import { Badge } from "@/ui/Badge.tsx";
import { Button } from "@/ui/Button.tsx";
import { Card } from "@/ui/Card.tsx";
import { cn } from "@/ui/cn.ts";
import { AlertIcon, ChevronDownIcon, GuideIcon, MapIcon } from "@/ui/icons.tsx";
import { CardAiCopyButton } from "./CardAiCopyButton.tsx";

type Props = {
  card: GuideCardData;
  open: boolean;
  highlighted: boolean;
  mapAreaName?: string | undefined;
  onToggleOpen: () => void;
  onOpenWalkthrough?: (() => void) | undefined;
  onOpenMap?: (() => void) | undefined;
};

export function GuideCard({ card, open, highlighted, mapAreaName, onToggleOpen, onOpenWalkthrough, onOpenMap }: Props) {
  const { t } = useLocale();
  const store = useProgressStore();
  const done = useProgress((s) => !!s.data.cards[card.id]);
  const subtasksDone = useProgress((s) => s.data.subtasks);
  const drawerId = `drawer-${card.id}`;
  const subtasks = card.subtasks ?? [];
  const subDone = subtasks.filter((s) => subtasksDone[s.id]).length;
  const { whereToGo, steps, tips, walkthrough } = card.details;

  return (
    <Card
      as="article"
      id={`card-${card.id}`}
      tone={highlighted ? "accent" : card.missable && !done ? "missable" : "default"}
      className={cn("scroll-mt-[calc(var(--header-h,96px)+64px)] transition-colors", done && "opacity-70")}
    >
      <div className="flex gap-3 p-3">
        <input
          type="checkbox"
          className="mt-0.5 size-6 shrink-0 cursor-pointer accent-emerald-done"
          checked={done}
          onChange={() => store.update((d) => toggleCard(d, card))}
          aria-label={t.guide.markDone(card.title)}
        />
        <button
          type="button"
          className="min-w-0 flex-1 cursor-pointer text-left"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={drawerId}
        >
          <span className="flex flex-wrap items-center gap-1.5">
            <span className={cn("font-semibold", done && "text-gray-400 line-through")}>{card.title}</span>
            <Badge className="text-[11px]">{card.areaLabel}</Badge>
            {card.missable && (
              <Badge tone="missable" className="text-[11px]">
                <AlertIcon className="size-3" />
                {t.guide.missable}
              </Badge>
            )}
            {card.needsVerification && (
              <Badge tone="muted" className="text-[11px]">
                {t.guide.needsVerification}
              </Badge>
            )}
          </span>
          <span className="mt-1 block truncate text-sm text-gray-400">{card.summary}</span>
          <span className="mt-2 flex items-center gap-2 text-xs">
            {subtasks.length > 0 && (
              <Badge pill tone={subDone === subtasks.length ? "done" : "neutral"}>
                {subDone}/{subtasks.length}
              </Badge>
            )}
            <span className="ml-auto inline-flex items-center gap-1 text-accent">
              <ChevronDownIcon className={cn("size-3.5 transition-transform", open && "rotate-180")} />
              {open ? t.guide.hideDetails : t.guide.details}
            </span>
          </span>
        </button>
      </div>

      <div id={drawerId} className="drawer" data-open={open}>
        <div>
          <div className="space-y-4 border-t border-obsidian-700 px-4 pb-4 pt-3 text-sm" inert={!open}>
            {card.missable && card.missableWarning && (
              <p className="flex items-start gap-2 rounded-lg bg-missable/10 p-3 text-missable">
                <AlertIcon className="mt-0.5 shrink-0" />
                <span>{card.missableWarning}</span>
              </p>
            )}
            {whereToGo && (
              <DetailBlock title={t.guide.whereToGo}>
                <p className="text-gray-200">{whereToGo}</p>
              </DetailBlock>
            )}
            {steps && steps.length > 0 && (
              <DetailBlock title={t.guide.steps}>
                <ol className="list-decimal space-y-1 pl-5 text-gray-200">
                  {steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </DetailBlock>
            )}
            {tips && tips.length > 0 && (
              <DetailBlock title={t.guide.tips}>
                <ul className="list-disc space-y-1 pl-5 text-gray-200">
                  {tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </DetailBlock>
            )}
            {subtasks.length > 0 && (
              <DetailBlock title={t.guide.subtasks}>
                <ul className="space-y-1">
                  {subtasks.map((sub) => (
                    <li key={sub.id}>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-obsidian-700">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0 accent-emerald-done"
                          checked={!!subtasksDone[sub.id]}
                          onChange={() => store.update((d) => toggleSubtask(d, card, sub.id))}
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
            {walkthrough && onOpenWalkthrough && (
              <Button variant="outline" className="w-full text-gray-100" onClick={onOpenWalkthrough}>
                <GuideIcon className="text-accent" />
                {t.guide.readWalkthrough}
              </Button>
            )}
            <div className="flex gap-2">
              {onOpenMap && mapAreaName && (
                <Button variant="secondary" className="min-w-0 flex-1 text-accent" onClick={onOpenMap}>
                  <MapIcon />
                  <span className="truncate">{t.guide.viewMap(mapAreaName)}</span>
                </Button>
              )}
              <CardAiCopyButton
                cardId={card.id}
                preload={open}
                className={onOpenMap && mapAreaName ? "shrink-0" : "w-full"}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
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
