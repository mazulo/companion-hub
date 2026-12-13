import { type ReactNode, useEffect, useState } from "react";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Card as GuideCardData } from "@/types/guide.schema.ts";
import { Badge } from "@/ui/Badge.tsx";
import { Button } from "@/ui/Button.tsx";
import { AlertIcon, CloseIcon, MapIcon } from "@/ui/icons.tsx";
import { Sheet } from "@/ui/Sheet.tsx";

type Props = {
  card: GuideCardData;
  open: boolean;
  mapAreaName?: string | undefined;
  onClose: () => void;
  onOpenMap?: (() => void) | undefined;
};

function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(min-width: 1024px)").matches,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return desktop;
}

/** Splits **bold** spans without pulling a markdown parser into the bundle. */
function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/\*\*([^*]+)\*\*/g)) {
    const start = match.index ?? 0;
    if (start > cursor) out.push(text.slice(cursor, start));
    out.push(
      <strong key={`b-${start}`} className="font-semibold text-gray-100">
        {match[1]}
      </strong>,
    );
    cursor = start + match[0].length;
  }
  if (cursor < text.length) out.push(text.slice(cursor));
  return out;
}

function renderBodyBlock(body: string, keyPrefix: string): ReactNode {
  const lines = body
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l))) {
    let lineOffset = 0;
    return (
      <ul key={keyPrefix} className="list-disc space-y-1.5 pl-5">
        {lines.map((line) => {
          const itemKey = `${keyPrefix}-${lineOffset}`;
          lineOffset += line.length + 1;
          return <li key={itemKey}>{renderInline(line.replace(/^[-*]\s+/, ""))}</li>;
        })}
      </ul>
    );
  }
  return (
    <p key={keyPrefix} className="whitespace-pre-line">
      {renderInline(body)}
    </p>
  );
}

function renderBlocks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let offset = 0;
  for (const raw of text.split(/\n{2,}/)) {
    const start = offset;
    offset += raw.length + 2;
    const block = raw.trim();
    if (!block) continue;
    const heading = block.match(/^#{2,3}\s+([^\n]+)(?:\n([\s\S]+))?$/);
    if (heading?.[1]) {
      out.push(
        <h4 key={`h-${start}`} className="pt-2 text-xs font-semibold uppercase tracking-wide text-accent">
          {heading[1].trim()}
        </h4>,
      );
      if (heading[2]?.trim()) out.push(renderBodyBlock(heading[2].trim(), `hp-${start}`));
      continue;
    }
    out.push(renderBodyBlock(block, `p-${start}`));
  }
  return out;
}

export function WalkthroughSheet({ card, open, mapAreaName, onClose, onOpenMap }: Props) {
  const { t } = useLocale();
  const isDesktop = useIsDesktop();
  const walkthrough = card.details.walkthrough ?? "";

  const content = (
    <>
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-obsidian-700 bg-obsidian-900/95 px-5 py-4 backdrop-blur">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-accent">{t.guide.walkthrough}</span>
            <Badge className="text-[11px]">{card.areaLabel}</Badge>
            {card.missable && (
              <Badge tone="missable" className="text-[11px]">
                <AlertIcon className="size-3" />
                {t.guide.missable}
              </Badge>
            )}
          </div>
          <h2 id="walkthrough-sheet-title" className="mt-1 text-base font-semibold text-gray-100">
            {card.title}
          </h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label={t.close}>
          <CloseIcon />
        </Button>
      </div>

      <div className="space-y-4 px-5 py-4 text-[15px] leading-relaxed text-gray-200">
        {card.missable && card.missableWarning && (
          <p className="flex items-start gap-2 rounded-lg bg-missable/10 p-3 text-sm text-missable">
            <AlertIcon className="mt-0.5 shrink-0" />
            <span>{card.missableWarning}</span>
          </p>
        )}
        {renderBlocks(walkthrough)}
      </div>

      {onOpenMap && mapAreaName && (
        <div className="sticky bottom-0 border-t border-obsidian-700 bg-obsidian-900/95 px-5 py-3 backdrop-blur">
          <Button
            variant="secondary"
            className="w-full text-accent"
            onClick={() => {
              onClose();
              onOpenMap();
            }}
          >
            <MapIcon />
            {t.guide.viewMap(mapAreaName)}
          </Button>
        </div>
      )}
    </>
  );

  if (isDesktop) {
    if (!open) return null;
    return (
      <aside
        aria-labelledby="walkthrough-sheet-title"
        className="sticky top-[calc(var(--header-h,72px)+24px)] max-h-[calc(100dvh-var(--header-h,72px)-48px)] overflow-y-auto rounded-2xl border border-obsidian-700 bg-obsidian-900"
      >
        {content}
      </aside>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} labelledBy="walkthrough-sheet-title" className="sm:max-w-xl">
      {content}
    </Sheet>
  );
}
