import { describe, expect, it } from "vitest";
import demo from "@/data/games/example-demo.en.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { emptyProgress } from "@/types/progress.schema.ts";
import { setUi, subtaskProgress, toggleCard, toggleChecklistItem, toggleSubtask } from "./actions.ts";

const guide = guideSchema.parse(demo);
const lantern = guide.sections[0]!.cards[2]!;

describe("progress actions", () => {
  it("toggles a checklist item on and off", () => {
    const on = toggleChecklistItem(emptyProgress(), "ci-painting-gate");
    expect(on.checklist["ci-painting-gate"]).toBe(true);
    expect(toggleChecklistItem(on, "ci-painting-gate").checklist["ci-painting-gate"]).toBe(false);
  });

  it("merges UI preferences without touching the rest", () => {
    const data = setUi(emptyProgress(), { hideCompleted: true });
    expect(data.ui).toEqual({ hideCompleted: true, onlyMissables: false, onboarded: false });
    expect(setUi(data, { activeSection: "s2-descent" }).ui.hideCompleted).toBe(true);
  });

  it("counts done subtasks of a card", () => {
    const data = toggleSubtask(emptyProgress(), lantern, "st-market-key");
    expect(subtaskProgress(data, lantern)).toEqual({ done: 1, total: 3 });
    expect(subtaskProgress(data, guide.sections[0]!.cards[0]!)).toEqual({ done: 0, total: 0 });
  });

  it("checks all subtasks when checking the parent card, and clears them when unchecking a full card", () => {
    const checked = toggleCard(emptyProgress(), lantern);
    expect(checked.cards[lantern.id]).toBe(true);
    expect(subtaskProgress(checked, lantern)).toEqual({ done: 3, total: 3 });

    const unchecked = toggleCard(checked, lantern);
    expect(unchecked.cards[lantern.id]).toBe(false);
    expect(subtaskProgress(unchecked, lantern)).toEqual({ done: 0, total: 3 });
  });

  it("preserves partial subtasks when unchecking a done parent card", () => {
    const legacyDone = {
      ...emptyProgress(),
      cards: { [lantern.id]: true },
      subtasks: { "st-market-lantern": true },
    };
    const unchecked = toggleCard(legacyDone, lantern);
    expect(unchecked.cards[lantern.id]).toBe(false);
    expect(unchecked.subtasks).toEqual({ "st-market-lantern": true });
  });

  it("unchecks the parent card when a subtask is unchecked, and handles cards without subtasks", () => {
    const checked = toggleCard(emptyProgress(), lantern);
    const partial = toggleSubtask(checked, lantern, "st-market-key");
    expect(partial.cards[lantern.id]).toBe(false);
    expect(subtaskProgress(partial, lantern)).toEqual({ done: 2, total: 3 });

    const bench = guide.sections[0]!.cards[0]!;
    expect(toggleCard(emptyProgress(), bench).cards[bench.id]).toBe(true);
    expect(toggleSubtask(emptyProgress(), bench, "ghost").subtasks.ghost).toBe(true);
  });
});
