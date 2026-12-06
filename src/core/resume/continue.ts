import type { Card, Guide, Section } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";

export type ContinueTarget = { section: Section; card: Card };

/**
 * The next card to play: the first open, non-optional card from the section the player
 * last used onward, wrapping to the start. Optional side content never pins it backwards.
 */
export function continueTarget(guide: Guide, data: ProgressData): ContinueTarget | null {
  const sections = [...guide.sections].sort((a, b) => a.order - b.order);
  const start = Math.max(
    0,
    sections.findIndex((s) => s.id === data.ui.activeSection),
  );
  const ordered = [...sections.slice(start), ...sections.slice(0, start)];
  for (const section of ordered) {
    const card = section.cards.find((c) => !c.optional && !data.cards[c.id]);
    if (card) return { section, card };
  }
  return null;
}
