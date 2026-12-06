import type { Card } from "../types/guide.schema.ts";
import type { ProgressData } from "../types/progress.schema.ts";

export function toggleCard(data: ProgressData, cardId: string): ProgressData {
  return { ...data, cards: { ...data.cards, [cardId]: !data.cards[cardId] } };
}

/**
 * Toggles a subtask. When this click completes the last open subtask, the parent card
 * is marked done too. The parent stays independent after that, so the user can uncheck it.
 */
export function toggleSubtask(data: ProgressData, card: Card, subtaskId: string): ProgressData {
  const subtasks = { ...data.subtasks, [subtaskId]: !data.subtasks[subtaskId] };
  const ids = card.subtasks?.map((t) => t.id) ?? [];
  const wasComplete = ids.every((id) => data.subtasks[id]);
  const isComplete = ids.length > 0 && ids.every((id) => subtasks[id]);
  const cards = !wasComplete && isComplete ? { ...data.cards, [card.id]: true } : data.cards;
  return { ...data, subtasks, cards };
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
