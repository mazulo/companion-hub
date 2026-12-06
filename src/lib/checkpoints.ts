import type { Checkpoint, Guide } from "../types/guide.schema.ts";

/** Every card a checkpoint counts as done: all cards of its sections plus its extra cards. */
export function coveredCardIds(guide: Guide, checkpoint: Checkpoint): Set<string> {
  const sections = new Set(checkpoint.doneSections);
  const ids = guide.sections.filter((s) => sections.has(s.id)).flatMap((s) => s.cards.map((c) => c.id));
  return new Set([...ids, ...checkpoint.doneCards]);
}

/**
 * Checkpoints should grow: each one includes everything from the one before.
 * A checkpoint on a parallel route says so with `branch: true` and is exempt.
 */
export function checkpointWarnings(guide: Guide): string[] {
  const warnings: string[] = [];
  guide.checkpoints.forEach((checkpoint, i) => {
    const previous = guide.checkpoints[i - 1];
    if (!previous || checkpoint.branch) return;
    const current = coveredCardIds(guide, checkpoint);
    const missing = [...coveredCardIds(guide, previous)].filter((id) => !current.has(id));
    if (missing.length) {
      warnings.push(
        `Checkpoint "${checkpoint.id}" drops ${missing.length} card(s) covered by "${previous.id}": ${missing.join(", ")}. Add them, or set branch: true.`,
      );
    }
  });
  return warnings;
}
