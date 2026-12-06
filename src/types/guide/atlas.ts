import { z } from "zod";
import { id, nonEmpty } from "./primitives.ts";

export const HIGHLIGHT_KINDS = ["save", "npc", "item", "boss", "shop", "other"] as const;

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
