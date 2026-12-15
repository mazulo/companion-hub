import { type AtlasArea, type Card, type Guide, mapUrl, type Tracker } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";

const SPOILER_RULES: Record<Guide["meta"]["spoilerPolicy"], string> = {
  zero: "STRICT NO SPOILERS (zero): never reveal plot, lore, twists, endings, or unreached bosses/areas beyond the cards marked [x] or the active card.",
  minimal:
    "MINIMAL SPOILERS: you may mention upcoming area or boss names for routing, but never reveal plot twists, lore, or endings.",
  full: "FULL CONTEXT ALLOWED: story and lore context may be discussed freely.",
};

const NAV_RULES: Record<Guide["meta"]["navigationStyle"], string> = {
  "relative-2d":
    "Use 2D relative directions only (left, right, up, down + visual landmarks). Never use cardinal directions.",
  cardinal: "Use cardinal directions (north, south, east, west) matching the in-game compass/map.",
  landmarks: "Use concrete 3D visual landmarks and room transitions rather than compass directions.",
};

/** Returns an absolute map URL only when served over public HTTPS (never localhost or file://). */
export function publicMapUrl(slug: string, image: string | null, origin?: string | undefined): string | null {
  if (!image || !origin) return null;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      return null;
    }
    return new URL(mapUrl(slug, image), parsed.origin).href;
  } catch {
    return null;
  }
}

export function formatAiHeader(guide: Guide): string[] {
  const { meta } = guide;
  return [
    "> **Instructions for AI assistant:**",
    `> - Respond in \`${meta.language}\` using the exact in-game names from this guide.`,
    `> - ${SPOILER_RULES[meta.spoilerPolicy]}`,
    `> - ${NAV_RULES[meta.navigationStyle]}`,
    "> - Checkboxes `[x]` are already completed by the player; `[ ]` are still pending.",
  ];
}

export function formatTracker(tracker: Tracker, progress: ProgressData): string[] {
  const lines = [`### ${tracker.title}`];
  if (tracker.description) lines.push(tracker.description);

  if (tracker.type === "counter") {
    const current = progress.counters[tracker.id] ?? 0;
    lines.push(`- Progress: **${current}/${tracker.target}**${tracker.note ? ` (${tracker.note})` : ""}`);
  } else if (tracker.type === "checklist") {
    for (const item of tracker.items) {
      const mark = progress.checklist[item.id] ? "x" : " ";
      lines.push(`- [${mark}] ${item.label}${item.hint ? ` — ${item.hint}` : ""}`);
    }
  } else {
    for (const entry of tracker.entries) {
      lines.push(`- **${entry.title}:** ${entry.body}`);
    }
  }
  return lines;
}

export function formatArea(area: AtlasArea, slug: string, origin?: string | undefined): string[] {
  const heading = area.originalName ? `${area.name} (${area.originalName})` : area.name;
  const lines = [`### ${heading}${area.region ? ` — ${area.region}` : ""}`];

  const url = publicMapUrl(slug, area.image, origin);
  if (url) lines.push(`- Map image (reference URL for player): ${url}`);

  const dirs: Array<[keyof AtlasArea["connections"], string]> = [
    ["left", "Left"],
    ["right", "Right"],
    ["up", "Up"],
    ["down", "Down"],
    ["other", "Other"],
  ];
  const connParts: string[] = [];
  for (const [key, label] of dirs) {
    const list = area.connections[key];
    if (list?.length) connParts.push(`${label}: ${list.join(", ")}`);
  }
  if (connParts.length) lines.push(`- Connections: ${connParts.join(" | ")}`);

  if (area.highlights.length) {
    lines.push("- Highlights:");
    for (const h of area.highlights) {
      lines.push(`  - [${h.kind}] **${h.label}**${h.note ? `: ${h.note}` : ""}`);
    }
  }
  return lines;
}

export function formatCard(
  card: Card,
  progress: ProgressData,
  options: { includeWalkthrough: boolean; mapUrl?: string | null | undefined },
): string[] {
  const mark = progress.cards[card.id] ? "x" : " ";
  const flags: string[] = [];
  if (card.missable) flags.push("MISSABLE");
  if (card.optional) flags.push("OPTIONAL");
  if (card.needsVerification) flags.push("UNVERIFIED");

  const suffix = flags.length ? ` [${flags.join(", ")}]` : "";
  const lines = [`### [${mark}] ${card.title} (${card.areaLabel})${suffix}`];

  if (card.aliases?.length) lines.push(`- Aliases: ${card.aliases.join(", ")}`);
  lines.push(`- Summary: ${card.summary}`);
  if (card.missable && card.missableWarning) lines.push(`- **Missable warning:** ${card.missableWarning}`);
  if (card.details.whereToGo) lines.push(`- **Where to go:** ${card.details.whereToGo}`);

  if (card.details.steps?.length) {
    lines.push("- **Steps:**");
    for (const [i, step] of card.details.steps.entries()) {
      lines.push(`  ${i + 1}. ${step}`);
    }
  }
  if (card.details.tips?.length) {
    lines.push("- **Tips:**");
    for (const tip of card.details.tips) lines.push(`  - ${tip}`);
  }
  if (card.subtasks?.length) {
    lines.push("- **Checklist:**");
    for (const sub of card.subtasks) {
      const subMark = progress.subtasks[sub.id] ? "x" : " ";
      lines.push(`  - [${subMark}] ${sub.label}${sub.note ? ` (${sub.note})` : ""}`);
    }
  }
  if (options.mapUrl) lines.push(`- **Map image (reference URL):** ${options.mapUrl}`);

  if (options.includeWalkthrough && card.details.walkthrough) {
    lines.push("", "#### Full walkthrough", "", card.details.walkthrough);
  }
  return lines;
}
