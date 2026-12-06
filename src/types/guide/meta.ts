import { z } from "zod";
import { id, nonEmpty, source } from "./primitives.ts";

export const SPOILER_POLICIES = ["zero", "minimal", "full"] as const;
export const NAVIGATION_STYLES = ["relative-2d", "cardinal", "landmarks"] as const;
export const THEME_ACCENTS = ["amber", "emerald", "sky", "violet", "rose"] as const;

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
