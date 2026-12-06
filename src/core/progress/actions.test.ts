import { describe, expect, it } from "vitest";
import demo from "@/data/games/example-demo.en.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { emptyProgress } from "@/types/progress.schema.ts";
import { setUi, subtaskProgress, toggleChecklistItem, toggleSubtask } from "./actions.ts";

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
});
