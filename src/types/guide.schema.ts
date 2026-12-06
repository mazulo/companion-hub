import { z } from "zod";
import { atlasAreaSchema } from "./guide/atlas.ts";
import { checkpointSchema } from "./guide/checkpoints.ts";
import { type cardSchema, sectionSchema, type subtaskSchema } from "./guide/content.ts";
import { metaSchema } from "./guide/meta.ts";
import { guideRules } from "./guide/rules.ts";
import {
  type checklistTrackerSchema,
  type counterTrackerSchema,
  type notesTrackerSchema,
  trackerSchema,
} from "./guide/trackers.ts";

// The guide JSON contract. Agents writing guides read this file, so its path never moves.
// Field schemas live in ./guide/, cross-reference rules in ./guide/rules.ts.

export { atlasAreaSchema, HIGHLIGHT_KINDS } from "./guide/atlas.ts";
export { checkpointSchema } from "./guide/checkpoints.ts";
export { cardSchema, sectionSchema, subtaskSchema } from "./guide/content.ts";
export { metaSchema, NAVIGATION_STYLES, SPOILER_POLICIES, THEME_ACCENTS } from "./guide/meta.ts";
export { checklistTrackerSchema, counterTrackerSchema, notesTrackerSchema, trackerSchema } from "./guide/trackers.ts";

export const guideSchema = z
  .object({
    meta: metaSchema,
    sections: z.array(sectionSchema).min(1),
    trackers: z.array(trackerSchema).default([]),
    atlas: z.array(atlasAreaSchema).default([]),
    /** Optional milestones for players who start mid-game. See ./guide/checkpoints.ts. */
    checkpoints: z.array(checkpointSchema).default([]),
  })
  .superRefine(guideRules);

export type GuideMeta = z.infer<typeof metaSchema>;
export type Subtask = z.infer<typeof subtaskSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type Tracker = z.infer<typeof trackerSchema>;
export type CounterTracker = z.infer<typeof counterTrackerSchema>;
export type ChecklistTracker = z.infer<typeof checklistTrackerSchema>;
export type NotesTracker = z.infer<typeof notesTrackerSchema>;
export type AtlasArea = z.infer<typeof atlasAreaSchema>;
export type Checkpoint = z.infer<typeof checkpointSchema>;
export type Guide = z.infer<typeof guideSchema>;

/** Progress and file names are keyed by slug plus language, e.g. "hollow-knight.pt-BR". */
export function guideKey(meta: Pick<GuideMeta, "slug" | "language">): string {
  return `${meta.slug}.${meta.language}`;
}

export function mapUrl(slug: string, image: string): string {
  return `/maps/${slug}/${image}`;
}
