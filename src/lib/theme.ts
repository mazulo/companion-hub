import type { CSSProperties } from "react";
import type { GuideMeta } from "../types/guide.schema.ts";

const ACCENTS: Record<NonNullable<GuideMeta["themeAccent"]>, string> = {
  amber: "#f2b544",
  emerald: "#34c38f",
  sky: "#5fb4f0",
  violet: "#a78bfa",
  rose: "#f47fa4",
};

/** Overrides the Tailwind `accent` color for one guide. */
export function accentStyle(meta: GuideMeta): CSSProperties {
  return { "--color-accent": ACCENTS[meta.themeAccent ?? "amber"] } as CSSProperties;
}
