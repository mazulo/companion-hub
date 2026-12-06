import type { Strings } from "@/i18n/strings.ts";
import type { Card, Guide } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";

export function missableCards(guide: Guide): Array<{ card: Card; sectionTitle: string }> {
  return [...guide.sections]
    .sort((a, b) => a.order - b.order)
    .flatMap((section) =>
      section.cards.filter((c) => c.missable).map((card) => ({ card, sectionTitle: section.title })),
    );
}

export function cardTotals(guide: Guide, progress: ProgressData) {
  const cards = guide.sections.flatMap((s) => s.cards);
  const done = cards.filter((c) => progress.cards[c.id]).length;
  return { done, total: cards.length, percent: cards.length ? Math.round((done / cards.length) * 100) : 0 };
}

/** Short human-readable status, put above the JSON when sharing progress. */
export function buildSummary(guide: Guide, progress: ProgressData, t: Strings): string {
  const { done, total, percent } = cardTotals(guide, progress);
  const pending = missableCards(guide).filter(({ card }) => !progress.cards[card.id]);
  const lines = [t.sync.summaryLine(guide.meta.title, guide.meta.language, done, total, percent)];
  if (pending.length) {
    lines.push(t.sync.summaryMissables(pending.length));
    for (const { card } of pending) lines.push(`- ${card.title}`);
  }
  return lines.join("\n");
}
