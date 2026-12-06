import type { Checkpoint, Guide } from "@/types/guide.schema.ts";
import { guideKey } from "@/types/guide.schema.ts";

/**
 * A resume code the skill hands to the player, pasted into Sync or opened as a link:
 * `CH1_<guideKey>_<checkpointId>` plus `_<cardId>.<cardId>` for extra cards.
 * Guide keys never contain "_" and IDs never contain "_" or ".", so the parts split cleanly.
 */
export type ResumeCode = { key: string; checkpointId: string; extraCardIds: string[] };

const PREFIX = "CH1";
const PATTERN = /CH1_([a-z0-9][a-z0-9-]*\.[A-Za-z-]+)_([a-z0-9][a-z0-9-]*)(?:_([a-z0-9][a-z0-9.-]*))?/;

export function encodeResumeCode(code: ResumeCode): string {
  const parts = [PREFIX, code.key, code.checkpointId];
  if (code.extraCardIds.length) parts.push(code.extraCardIds.join("."));
  return parts.join("_");
}

/** Finds a resume code anywhere in pasted text, so a whole chat message works too. */
export function decodeResumeCode(text: string): ResumeCode | null {
  const match = PATTERN.exec(text);
  if (!match?.[1] || !match[2]) return null;
  return { key: match[1], checkpointId: match[2], extraCardIds: match[3]?.split(".").filter(Boolean) ?? [] };
}

export type ResolvedResume =
  | { ok: true; checkpoint: Checkpoint; extraCardIds: string[]; unknownIds: string[] }
  | { ok: false; reason: "wrong-guide" | "unknown-checkpoint" };

/** Checks a code against the guide that is open. Unknown extra cards are dropped and reported. */
export function resolveResumeCode(guide: Guide, code: ResumeCode): ResolvedResume {
  if (code.key !== guideKey(guide.meta)) return { ok: false, reason: "wrong-guide" };
  const checkpoint = guide.checkpoints.find((c) => c.id === code.checkpointId);
  if (!checkpoint) return { ok: false, reason: "unknown-checkpoint" };
  const cardIds = new Set(guide.sections.flatMap((s) => s.cards.map((c) => c.id)));
  return {
    ok: true,
    checkpoint,
    extraCardIds: code.extraCardIds.filter((id) => cardIds.has(id)),
    unknownIds: code.extraCardIds.filter((id) => !cardIds.has(id)),
  };
}
