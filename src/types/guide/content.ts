import { z } from "zod";
import { id, nonEmpty, source } from "./primitives.ts";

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
  /** Side content the player may skip. "Continue here" never stops on it. */
  optional: z.boolean().optional(),
  details: z
    .object({
      whereToGo: z.string().optional(),
      steps: z.array(nonEmpty).optional(),
      tips: z.array(nonEmpty).optional(),
      walkthrough: nonEmpty.optional(),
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
