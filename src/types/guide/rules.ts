import type { z } from "zod";

type Issue = { message: string; path?: (string | number)[] };

type GuideShape = {
  sections: {
    id: string;
    cards: {
      id: string;
      areaId?: string | undefined;
      missable: boolean;
      missableWarning?: string | undefined;
      subtasks?: { id: string }[] | undefined;
    }[];
  }[];
  trackers: ({ id: string; type: "checklist"; items: { id: string }[] } | { id: string; type: "counter" | "notes" })[];
  atlas: { id: string }[];
  checkpoints: { id: string; doneSections: string[]; doneCards: string[] }[];
};

function duplicates(kind: string, ids: string[]): Issue[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const value of ids) {
    if (seen.has(value)) dups.add(value);
    seen.add(value);
  }
  return [...dups].map((value) => ({ message: `Duplicate ${kind} id "${value}"` }));
}

function uniqueIds(guide: GuideShape): Issue[] {
  const cards = guide.sections.flatMap((s) => s.cards);
  const idsByKind: Record<string, string[]> = {
    section: guide.sections.map((s) => s.id),
    card: cards.map((c) => c.id),
    subtask: cards.flatMap((c) => c.subtasks?.map((t) => t.id) ?? []),
    tracker: guide.trackers.map((t) => t.id),
    "checklist item": guide.trackers.flatMap((t) => (t.type === "checklist" ? t.items.map((i) => i.id) : [])),
    "atlas area": guide.atlas.map((a) => a.id),
    checkpoint: guide.checkpoints.map((c) => c.id),
  };
  return Object.entries(idsByKind).flatMap(([kind, ids]) => duplicates(kind, ids));
}

function cardRules(guide: GuideShape): Issue[] {
  const areaIds = new Set(guide.atlas.map((a) => a.id));
  return guide.sections.flatMap((section, si) =>
    section.cards.flatMap((card, ci): Issue[] => {
      const path = ["sections", si, "cards", ci];
      const issues: Issue[] = [];
      if (card.areaId && !areaIds.has(card.areaId)) {
        issues.push({
          path: [...path, "areaId"],
          message: `Card "${card.id}" points to unknown atlas area "${card.areaId}"`,
        });
      }
      if (card.missable && !card.missableWarning) {
        issues.push({
          path: [...path, "missableWarning"],
          message: `Missable card "${card.id}" needs a missableWarning`,
        });
      }
      return issues;
    }),
  );
}

function checkpointRules(guide: GuideShape): Issue[] {
  const sectionIds = new Set(guide.sections.map((s) => s.id));
  const cardIds = new Set(guide.sections.flatMap((s) => s.cards.map((c) => c.id)));
  return guide.checkpoints.flatMap((checkpoint, i) => [
    ...checkpoint.doneSections
      .filter((sid) => !sectionIds.has(sid))
      .map((sid) => ({
        path: ["checkpoints", i, "doneSections"],
        message: `Checkpoint "${checkpoint.id}" lists unknown section "${sid}"`,
      })),
    ...checkpoint.doneCards
      .filter((cid) => !cardIds.has(cid))
      .map((cid) => ({
        path: ["checkpoints", i, "doneCards"],
        message: `Checkpoint "${checkpoint.id}" lists unknown card "${cid}"`,
      })),
  ]);
}

/** Cross-reference rules Zod cannot express field by field. */
export function guideRules(guide: GuideShape, ctx: z.RefinementCtx): void {
  for (const issue of [...uniqueIds(guide), ...cardRules(guide), ...checkpointRules(guide)]) {
    ctx.addIssue({ code: "custom", message: issue.message, ...(issue.path ? { path: issue.path } : {}) });
  }
}
