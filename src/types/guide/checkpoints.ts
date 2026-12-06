import { z } from "zod";
import { id, nonEmpty } from "./primitives.ts";

/**
 * A milestone a player can say they reached, like "Beat Mantis Lords".
 * It lists exactly what counts as done by then, so it works for non-linear games too.
 */
export const checkpointSchema = z
  .object({
    id,
    title: nonEmpty,
    hint: z.string().optional(),
    /** Every card in these sections counts as done. */
    doneSections: z.array(id).default([]),
    /** Extra cards done by this point, outside the sections above. */
    doneCards: z.array(id).default([]),
    /** Set when this checkpoint sits on a parallel route and does not include the previous one. */
    branch: z.boolean().optional(),
  })
  .refine((c) => c.doneSections.length + c.doneCards.length > 0, {
    message: "A checkpoint must cover at least one section or card",
  });
