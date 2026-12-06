import { z } from "zod";
import { id, nonEmpty } from "./primitives.ts";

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
  items: z.array(z.object({ id, label: nonEmpty, hint: z.string().optional() })).min(1),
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
