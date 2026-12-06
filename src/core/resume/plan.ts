import { coveredCardIds } from "@/core/guide/checkpoints.ts";
import type { Card, Checkpoint, Guide } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";

export type MissableAnswer = "done" | "missed" | "unsure";

export type ResumePlan = {
  checkpoint: Checkpoint;
  /** Non-missable cards that will be checked. */
  toMark: string[];
  /** Missable cards the player must confirm one by one. */
  missables: Card[];
  /** Covered cards that were already checked. */
  alreadyDone: number;
};

/** What applying a checkpoint would change, before anything is written. */
export function planResume(
  guide: Guide,
  data: ProgressData,
  checkpoint: Checkpoint,
  extraCardIds: readonly string[] = [],
): ResumePlan {
  const covered = new Set([...coveredCardIds(guide, checkpoint), ...extraCardIds]);
  const cards = guide.sections.flatMap((s) => s.cards).filter((c) => covered.has(c.id));
  const open = cards.filter((c) => !data.cards[c.id]);
  return {
    checkpoint,
    toMark: open.filter((c) => !c.missable).map((c) => c.id),
    missables: open.filter((c) => c.missable),
    alreadyDone: cards.length - open.length,
  };
}

/**
 * Merges a plan into progress. Never unchecks anything, so applying twice is harmless.
 * Done and missed missables are both checked, so the radar stops asking about them.
 */
export function applyResume(
  guide: Guide,
  data: ProgressData,
  plan: ResumePlan,
  answers: Readonly<Record<string, MissableAnswer>>,
): ProgressData {
  const confirmed = plan.missables.filter((c) => answers[c.id] === "done" || answers[c.id] === "missed");
  const ids = new Set([...plan.toMark, ...confirmed.map((c) => c.id)]);
  const cards = guide.sections.flatMap((s) => s.cards).filter((c) => ids.has(c.id));

  const doneCards = { ...data.cards };
  const doneSubtasks = { ...data.subtasks };
  for (const card of cards) {
    doneCards[card.id] = true;
    for (const subtask of card.subtasks ?? []) doneSubtasks[subtask.id] = true;
  }
  return { ...data, cards: doneCards, subtasks: doneSubtasks };
}

/** True once the player has ticked any card, subtask, counter or checklist item. */
export function hasAnyProgress(data: ProgressData): boolean {
  return (
    Object.values(data.cards).some(Boolean) ||
    Object.values(data.subtasks).some(Boolean) ||
    Object.values(data.counters).some((count) => count > 0) ||
    Object.values(data.checklist).some(Boolean)
  );
}
