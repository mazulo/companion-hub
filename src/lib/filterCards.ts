import type { Card, Guide, Section } from "../types/guide.schema.ts";
import type { ProgressData } from "../types/progress.schema.ts";

export type CardFilters = { query: string; hideCompleted: boolean; onlyMissables: boolean };

/** Lowercases and strips accents so "relíquia" matches "reliquia". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function haystack(card: Card): string {
  return normalize([card.title, card.summary, card.areaLabel, ...(card.aliases ?? [])].join(" "));
}

export function cardMatches(card: Card, filters: CardFilters, progress: ProgressData): boolean {
  if (filters.hideCompleted && progress.cards[card.id]) return false;
  if (filters.onlyMissables && !card.missable) return false;
  const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const text = haystack(card);
  return terms.every((term) => text.includes(term));
}

/** Sections in display order, each with only its matching cards. Empty sections are dropped. */
export function filterGuide(
  guide: Guide,
  filters: CardFilters,
  progress: ProgressData,
): Array<{ section: Section; cards: Card[] }> {
  return [...guide.sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => ({ section, cards: section.cards.filter((c) => cardMatches(c, filters, progress)) }))
    .filter((group) => group.cards.length > 0);
}
