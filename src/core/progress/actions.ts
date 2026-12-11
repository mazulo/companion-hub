import type { Card } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";

/**
 * Toggles a card. Checking a card with subtasks marks all its subtasks done.
 * Unchecking it clears its subtasks only when all of them were checked;
 * partial subtask progress is kept as-is.
 */
export function toggleCard(data: ProgressData, card: string | Card): ProgressData {
  const cardId = typeof card === "string" ? card : card.id;
  const nextDone = !data.cards[cardId];
  const cards = { ...data.cards, [cardId]: nextDone };
  const ids = typeof card === "string" ? [] : (card.subtasks?.map((t) => t.id) ?? []);
  if (ids.length === 0) return { ...data, cards };

  if (nextDone) {
    const subtasks = { ...data.subtasks };
    for (const id of ids) subtasks[id] = true;
    return { ...data, cards, subtasks };
  }

  if (ids.every((id) => data.subtasks[id])) {
    const subtasks = { ...data.subtasks };
    for (const id of ids) subtasks[id] = false;
    return { ...data, cards, subtasks };
  }

  return { ...data, cards };
}

/**
 * Toggles a subtask. Completing the last open subtask marks the parent card done;
 * unchecking any subtask on a done card unchecks the parent card too.
 */
export function toggleSubtask(data: ProgressData, card: Card, subtaskId: string): ProgressData {
  const nextChecked = !data.subtasks[subtaskId];
  const subtasks = { ...data.subtasks, [subtaskId]: nextChecked };
  const ids = card.subtasks?.map((t) => t.id) ?? [];
  if (ids.length === 0) return { ...data, subtasks };

  if (nextChecked && ids.every((id) => subtasks[id])) {
    return { ...data, subtasks, cards: { ...data.cards, [card.id]: true } };
  }
  if (!nextChecked && data.cards[card.id]) {
    return { ...data, subtasks, cards: { ...data.cards, [card.id]: false } };
  }
  return { ...data, subtasks };
}

export function setCounter(data: ProgressData, trackerId: string, value: number): ProgressData {
  const safe = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return { ...data, counters: { ...data.counters, [trackerId]: safe } };
}

export function toggleChecklistItem(data: ProgressData, itemId: string): ProgressData {
  return { ...data, checklist: { ...data.checklist, [itemId]: !data.checklist[itemId] } };
}

export function setUi(data: ProgressData, patch: Partial<ProgressData["ui"]>): ProgressData {
  return { ...data, ui: { ...data.ui, ...patch } };
}

export function subtaskProgress(data: ProgressData, card: Card): { done: number; total: number } {
  const ids = card.subtasks?.map((t) => t.id) ?? [];
  return { done: ids.filter((id) => data.subtasks[id]).length, total: ids.length };
}
