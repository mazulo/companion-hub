import { z } from "zod";

const id = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]*$/, "IDs use lowercase letters, digits and hyphens");

const nonEmpty = z.string().trim().min(1);

const source = z.object({
  label: nonEmpty,
  url: z.url(),
});

export const SPOILER_POLICIES = ["zero", "minimal", "full"] as const;
export const NAVIGATION_STYLES = ["relative-2d", "cardinal", "landmarks"] as const;
export const THEME_ACCENTS = ["amber", "emerald", "sky", "violet", "rose"] as const;
export const HIGHLIGHT_KINDS = ["save", "npc", "item", "boss", "shop", "other"] as const;

export const metaSchema = z.object({
  slug: id,
  title: nonEmpty,
  subtitle: z.string().optional(),
  language: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/, "Use a tag like pt-BR or en"),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, "Use semver like 1.0.0"),
  sectionTerm: nonEmpty,
  spoilerPolicy: z.enum(SPOILER_POLICIES),
  navigationStyle: z.enum(NAVIGATION_STYLES),
  themeAccent: z.enum(THEME_ACCENTS).optional(),
  isDemo: z.boolean().optional(),
  sources: z.array(source).default([]),
});

export const subtaskSchema = z.object({
  id,
  label: nonEmpty,
  note: z.string().optional(),
});

export const cardSchema = z.object({
  id,
  title: nonEmpty,
  areaId: id.optional(),
  areaLabel: nonEmpty,
  aliases: z.array(nonEmpty).optional(),
  summary: nonEmpty.max(140, "Summary must fit on one line"),
  missable: z.boolean().default(false),
  missableWarning: z.string().optional(),
  needsVerification: z.boolean().optional(),
  details: z
    .object({
      whereToGo: z.string().optional(),
      steps: z.array(nonEmpty).optional(),
      tips: z.array(nonEmpty).optional(),
    })
    .default({}),
  subtasks: z.array(subtaskSchema).optional(),
});

export const sectionSchema = z.object({
  id,
  order: z.number().int(),
  title: nonEmpty,
  subtitle: z.string().optional(),
  description: z.string().optional(),
  sources: z.array(source).optional(),
  cards: z.array(cardSchema).min(1),
});

const trackerBase = {
  id,
  title: nonEmpty,
  description: z.string().optional(),
};

export const counterTrackerSchema = z.object({
  ...trackerBase,
  type: z.literal("counter"),
  target: z.number().int().min(1),
  note: z.string().optional(),
});

export const checklistTrackerSchema = z.object({
  ...trackerBase,
  type: z.literal("checklist"),
  items: z
    .array(z.object({ id, label: nonEmpty, hint: z.string().optional() }))
    .min(1),
});

export const notesTrackerSchema = z.object({
  ...trackerBase,
  type: z.literal("notes"),
  entries: z.array(z.object({ title: nonEmpty, body: nonEmpty })).min(1),
});

export const trackerSchema = z.discriminatedUnion("type", [
  counterTrackerSchema,
  checklistTrackerSchema,
  notesTrackerSchema,
]);

export const atlasAreaSchema = z.object({
  id,
  name: nonEmpty,
  originalName: z.string().optional(),
  region: z.string().optional(),
  image: z
    .string()
    .regex(/^[\w.-]+\.(webp|png|jpg|jpeg|svg)$/i, "Use a file name inside public/maps/<slug>/")
    .nullable(),
  imageSource: z.url().optional(),
  connections: z
    .object({
      left: z.array(nonEmpty).optional(),
      right: z.array(nonEmpty).optional(),
      up: z.array(nonEmpty).optional(),
      down: z.array(nonEmpty).optional(),
      other: z.array(nonEmpty).optional(),
    })
    .default({}),
  highlights: z
    .array(
      z.object({
        kind: z.enum(HIGHLIGHT_KINDS),
        label: nonEmpty,
        note: z.string().optional(),
      }),
    )
    .default([]),
});

type DupCheck = { kind: string; ids: string[] };

function findDuplicates({ kind, ids }: DupCheck): string[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const value of ids) {
    if (seen.has(value)) dups.add(value);
    seen.add(value);
  }
  return [...dups].map((value) => `Duplicate ${kind} id "${value}"`);
}

export const guideSchema = z
  .object({
    meta: metaSchema,
    sections: z.array(sectionSchema).min(1),
    trackers: z.array(trackerSchema).default([]),
    atlas: z.array(atlasAreaSchema).default([]),
  })
  .superRefine((guide, ctx) => {
    const cards = guide.sections.flatMap((s) => s.cards);
    const checks: DupCheck[] = [
      { kind: "section", ids: guide.sections.map((s) => s.id) },
      { kind: "card", ids: cards.map((c) => c.id) },
      { kind: "subtask", ids: cards.flatMap((c) => c.subtasks?.map((t) => t.id) ?? []) },
      { kind: "tracker", ids: guide.trackers.map((t) => t.id) },
      {
        kind: "checklist item",
        ids: guide.trackers.flatMap((t) => (t.type === "checklist" ? t.items.map((i) => i.id) : [])),
      },
      { kind: "atlas area", ids: guide.atlas.map((a) => a.id) },
    ];
    for (const message of checks.flatMap(findDuplicates)) {
      ctx.addIssue({ code: "custom", message });
    }

    const areaIds = new Set(guide.atlas.map((a) => a.id));
    guide.sections.forEach((section, si) => {
      section.cards.forEach((card, ci) => {
        if (card.areaId && !areaIds.has(card.areaId)) {
          ctx.addIssue({
            code: "custom",
            path: ["sections", si, "cards", ci, "areaId"],
            message: `Card "${card.id}" points to unknown atlas area "${card.areaId}"`,
          });
        }
        if (card.missable && !card.missableWarning) {
          ctx.addIssue({
            code: "custom",
            path: ["sections", si, "cards", ci, "missableWarning"],
            message: `Missable card "${card.id}" needs a missableWarning`,
          });
        }
      });
    });
  });

export type GuideMeta = z.infer<typeof metaSchema>;
export type Subtask = z.infer<typeof subtaskSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type Tracker = z.infer<typeof trackerSchema>;
export type CounterTracker = z.infer<typeof counterTrackerSchema>;
export type ChecklistTracker = z.infer<typeof checklistTrackerSchema>;
export type NotesTracker = z.infer<typeof notesTrackerSchema>;
export type AtlasArea = z.infer<typeof atlasAreaSchema>;
export type Guide = z.infer<typeof guideSchema>;

/** Progress and file names are keyed by slug plus language, e.g. "hollow-knight.pt-BR". */
export function guideKey(meta: Pick<GuideMeta, "slug" | "language">): string {
  return `${meta.slug}.${meta.language}`;
}

export function mapUrl(slug: string, image: string): string {
  return `/maps/${slug}/${image}`;
}
