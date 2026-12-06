import { z } from "zod";

export const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "IDs use lowercase letters, digits and hyphens");

export const nonEmpty = z.string().trim().min(1);

export const source = z.object({
  label: nonEmpty,
  url: z.url(),
});
