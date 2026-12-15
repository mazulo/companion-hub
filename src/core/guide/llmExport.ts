import { continueTarget } from "@/core/resume/continue.ts";
import type { AtlasArea, Card, Guide, Section } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";
import { formatAiHeader, formatArea, formatCard, formatTracker, publicMapUrl } from "./llmFormat.ts";
import { cardTotals, missableCards } from "./summary.ts";

export type LlmExportMode = "spoiler-safe" | "compact" | "full";

export type LlmGuideExportOptions = {
  mode: LlmExportMode;
  origin?: string | undefined;
};

export type LlmCardExportOptions = {
  origin?: string | undefined;
};

/** Ordered sections with cards matching the chosen export mode. */
function selectSections(
  guide: Guide,
  progress: ProgressData,
  mode: LlmExportMode,
): { groups: Array<{ section: Section; cards: Card[] }>; activeCardId: string | null } {
  const ordered = [...guide.sections].sort((a, b) => a.order - b.order);
  const next = continueTarget(guide, progress);
  const activeCardId = next?.card.id ?? null;

  if (mode !== "spoiler-safe" || !next) {
    return { groups: ordered.map((section) => ({ section, cards: section.cards })), activeCardId };
  }

  // Include every card up through the active card (plus any card already marked done out of order).
  let reachedActive = false;
  const groups: Array<{ section: Section; cards: Card[] }> = [];
  for (const section of ordered) {
    const cards: Card[] = [];
    for (const card of section.cards) {
      if (!reachedActive || progress.cards[card.id]) cards.push(card);
      if (card.id === next.card.id) reachedActive = true;
    }
    if (cards.length) groups.push({ section, cards });
  }
  return { groups, activeCardId };
}

/** Exports the guide and current player progress as structured Markdown ready for chat LLMs. */
export function exportGuideForLlm(guide: Guide, progress: ProgressData, options: LlmGuideExportOptions): string {
  const { mode, origin } = options;
  const { done, total, percent } = cardTotals(guide, progress);
  const { groups, activeCardId } = selectSections(guide, progress, mode);
  const includedIds = new Set(groups.flatMap((g) => g.cards.map((c) => c.id)));
  const areaById = new Map<string, AtlasArea>(guide.atlas.map((a) => [a.id, a]));

  const lines: string[] = [
    `# ${guide.meta.title}`,
    ...(guide.meta.subtitle ? [guide.meta.subtitle] : []),
    "",
    ...formatAiHeader(guide),
    "",
    "## Current progress",
    `- Export scope: \`${mode}\``,
    `- Guide version: ${guide.meta.version} · Language: ${guide.meta.language}`,
    `- Progress: **${done}/${total} cards (${percent}%)**`,
  ];

  const next = continueTarget(guide, progress);
  if (next)
    lines.push(`- Current / next card: **${next.card.title}** (${guide.meta.sectionTerm} ${next.section.order})`);

  const pendingMissables = missableCards(guide).filter(
    ({ card }) => !progress.cards[card.id] && (mode !== "spoiler-safe" || includedIds.has(card.id)),
  );
  if (pendingMissables.length) {
    lines.push(
      `- Pending missables (${pendingMissables.length}): ${pendingMissables.map((m) => m.card.title).join(", ")}`,
    );
  }

  if (guide.trackers.length) {
    lines.push("", "## Trackers");
    for (const tracker of guide.trackers) {
      lines.push("", ...formatTracker(tracker, progress));
    }
  }

  lines.push("", "## Guide");
  for (const { section, cards } of groups) {
    lines.push("", `## ${guide.meta.sectionTerm} ${section.order}: ${section.title}`);
    if (section.subtitle) lines.push(section.subtitle);
    if (section.description) lines.push(section.description);
    for (const card of cards) {
      const area = card.areaId ? areaById.get(card.areaId) : undefined;
      const includeWalkthrough = mode === "full" || (mode === "spoiler-safe" && card.id === activeCardId);
      lines.push(
        "",
        ...formatCard(card, progress, {
          includeWalkthrough,
          mapUrl: area ? publicMapUrl(guide.meta.slug, area.image, origin) : null,
        }),
      );
    }
  }

  const areasToExport =
    mode === "spoiler-safe"
      ? guide.atlas.filter((a) => groups.some((g) => g.cards.some((c) => c.areaId === a.id)))
      : guide.atlas;

  if (areasToExport.length) {
    lines.push("", "## Atlas");
    for (const area of areasToExport) {
      lines.push("", ...formatArea(area, guide.meta.slug, origin));
    }
  }

  if (guide.meta.sources.length) {
    lines.push("", "## Sources");
    for (const src of guide.meta.sources) lines.push(`- [${src.label}](${src.url})`);
  }

  return `${lines.join("\n")}\n`;
}

/** Exports one card with unfiltered previous-card continuity, full walkthrough, and linked Atlas area. */
export function exportCardForLlm(
  guide: Guide,
  progress: ProgressData,
  cardId: string,
  options: LlmCardExportOptions = {},
): string | null {
  const ordered = [...guide.sections].sort((a, b) => a.order - b.order);
  let found: { section: Section; card: Card; previousCard: Card | null } | null = null;
  let prev: Card | null = null;

  for (const section of ordered) {
    for (const card of section.cards) {
      if (card.id === cardId) {
        found = { section, card, previousCard: prev };
        break;
      }
      prev = card;
    }
    if (found) break;
  }
  if (!found) return null;

  const { section, card, previousCard } = found;
  const { done, total, percent } = cardTotals(guide, progress);
  const area = card.areaId ? guide.atlas.find((a) => a.id === card.areaId) : undefined;
  const mapHref = area ? publicMapUrl(guide.meta.slug, area.image, options.origin) : null;

  const lines: string[] = [
    `# ${guide.meta.title} — ${card.title}`,
    "",
    ...formatAiHeader(guide),
    "",
    "## Context",
    `- Overall progress: **${done}/${total} cards (${percent}%)**`,
    `- Section: ${guide.meta.sectionTerm} ${section.order}: ${section.title}`,
    ...(previousCard
      ? [
          `- Previous card: [${progress.cards[previousCard.id] ? "x" : " "}] ${previousCard.title} (${previousCard.areaLabel})`,
        ]
      : []),
    "",
    ...formatCard(card, progress, { includeWalkthrough: true, mapUrl: mapHref }),
  ];

  if (area) {
    lines.push("", "## Linked area (Atlas)", "", ...formatArea(area, guide.meta.slug, options.origin));
  }

  return `${lines.join("\n")}\n`;
}
