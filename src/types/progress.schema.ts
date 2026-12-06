import { z } from "zod";

export const PROGRESS_SCHEMA_VERSION = 1;
export const APP_ID = "companion-hub";

const doneMap = z.record(z.string(), z.boolean());

export const progressDataSchema = z.object({
  cards: doneMap.default({}),
  subtasks: doneMap.default({}),
  counters: z.record(z.string(), z.number().int().min(0)).default({}),
  checklist: doneMap.default({}),
  ui: z
    .object({
      hideCompleted: z.boolean().default(false),
      onlyMissables: z.boolean().default(false),
      activeSection: z.string().optional(),
      onboarded: z.boolean().default(false),
    })
    .default({ hideCompleted: false, onlyMissables: false, onboarded: false }),
});

export const progressEnvelopeSchema = z.object({
  schemaVersion: z.literal(PROGRESS_SCHEMA_VERSION),
  guideVersion: z.string(),
  updatedAt: z.string(),
  data: progressDataSchema,
});

export const exportFileSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.literal(PROGRESS_SCHEMA_VERSION),
  exportedAt: z.string(),
  games: z.record(z.string(), progressEnvelopeSchema),
});

export type ProgressData = z.infer<typeof progressDataSchema>;
export type ProgressEnvelope = z.infer<typeof progressEnvelopeSchema>;
export type ExportFile = z.infer<typeof exportFileSchema>;

export function emptyProgress(): ProgressData {
  return progressDataSchema.parse({});
}
