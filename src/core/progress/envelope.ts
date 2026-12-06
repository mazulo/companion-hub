import type { Guide } from "@/types/guide.schema.ts";
import {
  emptyProgress,
  PROGRESS_SCHEMA_VERSION,
  type ProgressData,
  type ProgressEnvelope,
  progressEnvelopeSchema,
} from "@/types/progress.schema.ts";

// Each entry upgrades an envelope from version N to N + 1. Empty until the format changes.
const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

export function migrate(raw: unknown): ProgressEnvelope | null {
  if (typeof raw !== "object" || raw === null) return null;
  let current = raw as Record<string, unknown>;
  let version = typeof current.schemaVersion === "number" ? current.schemaVersion : 0;
  while (version < PROGRESS_SCHEMA_VERSION) {
    const step = migrations[version];
    if (!step) return null;
    current = step(current);
    version += 1;
  }
  const parsed = progressEnvelopeSchema.safeParse(current);
  return parsed.success ? parsed.data : null;
}

export function newEnvelope(guideVersion: string, data: ProgressData = emptyProgress()): ProgressEnvelope {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    guideVersion,
    updatedAt: new Date().toISOString(),
    data,
  };
}

/** Drops progress for IDs the guide no longer has. */
export function pruneToGuide(data: ProgressData, guide: Guide): ProgressData {
  const cards = guide.sections.flatMap((s) => s.cards);
  const cardIds = new Set(cards.map((c) => c.id));
  const subtaskIds = new Set(cards.flatMap((c) => c.subtasks?.map((t) => t.id) ?? []));
  const counterIds = new Set(guide.trackers.filter((t) => t.type === "counter").map((t) => t.id));
  const itemIds = new Set(guide.trackers.flatMap((t) => (t.type === "checklist" ? t.items.map((i) => i.id) : [])));
  const keep = <T>(record: Record<string, T>, ids: Set<string>) =>
    Object.fromEntries(Object.entries(record).filter(([key]) => ids.has(key)));
  const sectionIds = new Set(guide.sections.map((s) => s.id));

  return {
    cards: keep(data.cards, cardIds),
    subtasks: keep(data.subtasks, subtaskIds),
    counters: keep(data.counters, counterIds),
    checklist: keep(data.checklist, itemIds),
    ui: {
      ...data.ui,
      activeSection: data.ui.activeSection && sectionIds.has(data.ui.activeSection) ? data.ui.activeSection : undefined,
    },
  };
}
