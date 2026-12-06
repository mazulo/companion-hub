import { describe, expect, it } from "vitest";
import demo from "@/data/games/example-demo.en.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { emptyProgress } from "@/types/progress.schema.ts";
import { decodeResumeCode, encodeResumeCode, resolveResumeCode } from "./code.ts";
import { continueTarget } from "./continue.ts";
import { applyResume, hasAnyProgress, planResume } from "./plan.ts";

const guide = guideSchema.parse(demo);
const checkpoint = (id: string) => guide.checkpoints.find((c) => c.id === id)!;

describe("planResume and applyResume", () => {
  it("splits covered cards into ones to mark and missables to confirm", () => {
    const plan = planResume(guide, emptyProgress(), checkpoint("cp-lantern"));
    expect(plan.toMark).toEqual(["c-first-bench", "c-dash-cloak"]);
    expect(plan.missables.map((c) => c.id)).toEqual(["c-merchant-lantern"]);
    expect(plan.alreadyDone).toBe(0);
  });

  it("counts what the player already has", () => {
    const data = { ...emptyProgress(), cards: { "c-first-bench": true } };
    const plan = planResume(guide, data, checkpoint("cp-lantern"));
    expect(plan.alreadyDone).toBe(1);
    expect(plan.toMark).toEqual(["c-dash-cloak"]);
  });

  it("checks done and missed missables, leaves unsure ones open, and marks subtasks", () => {
    const plan = planResume(guide, emptyProgress(), checkpoint("cp-lantern"));
    const missed = applyResume(guide, emptyProgress(), plan, { "c-merchant-lantern": "missed" });
    expect(missed.cards["c-merchant-lantern"]).toBe(true);
    expect(missed.subtasks).toMatchObject({ "st-market-lantern": true, "st-market-key": true });

    const unsure = applyResume(guide, emptyProgress(), plan, { "c-merchant-lantern": "unsure" });
    expect(unsure.cards["c-merchant-lantern"]).toBeUndefined();
    expect(unsure.cards["c-dash-cloak"]).toBe(true);
  });

  it("never unchecks anything, so applying twice is harmless", () => {
    const data = { ...emptyProgress(), cards: { "c-relic-hunter": true } };
    const plan = planResume(guide, data, checkpoint("cp-got-dash"));
    const once = applyResume(guide, data, plan, {});
    expect(applyResume(guide, once, planResume(guide, once, checkpoint("cp-got-dash")), {})).toEqual(once);
    expect(once.cards["c-relic-hunter"]).toBe(true);
  });

  it("includes extra cards from a resume code", () => {
    const plan = planResume(guide, emptyProgress(), checkpoint("cp-got-dash"), ["c-gate-chest"]);
    expect(plan.toMark).toContain("c-gate-chest");
  });
});

describe("resume code", () => {
  const code = { key: "example-demo.en", checkpointId: "cp-lantern", extraCardIds: ["c-gate-chest"] };

  it("round-trips and is found inside pasted text", () => {
    const text = encodeResumeCode(code);
    expect(text).toBe("CH1_example-demo.en_cp-lantern_c-gate-chest");
    expect(decodeResumeCode(`Here is your code: ${text}. Have fun!`)).toEqual(code);
    expect(decodeResumeCode(encodeResumeCode({ ...code, key: "x.pt-BR", extraCardIds: [] }))).toEqual({
      ...code,
      key: "x.pt-BR",
      extraCardIds: [],
    });
  });

  it("rejects text without a code", () => {
    expect(decodeResumeCode("no code here")).toBeNull();
  });

  it("resolves against the open guide and reports what is out of date", () => {
    expect(resolveResumeCode(guide, { ...code, key: "other.en" })).toEqual({ ok: false, reason: "wrong-guide" });
    expect(resolveResumeCode(guide, { ...code, checkpointId: "cp-gone" })).toEqual({
      ok: false,
      reason: "unknown-checkpoint",
    });
    const resolved = resolveResumeCode(guide, { ...code, extraCardIds: ["c-gate-chest", "c-gone"] });
    expect(resolved).toMatchObject({ ok: true, extraCardIds: ["c-gate-chest"], unknownIds: ["c-gone"] });
  });
});

describe("continueTarget", () => {
  it("starts at the first open card", () => {
    expect(continueTarget(guide, emptyProgress())?.card.id).toBe("c-first-bench");
  });

  it("starts from the last used section and skips optional cards", () => {
    const data = {
      ...emptyProgress(),
      ui: { ...emptyProgress().ui, activeSection: "s2-descent" },
    };
    expect(continueTarget(guide, data)?.card.id).toBe("c-elevator");
  });

  it("wraps to earlier sections, then returns null when everything required is done", () => {
    const allButFirst = { ...emptyProgress(), cards: { "c-elevator": true, "c-relic-hunter": true } };
    const data = { ...allButFirst, ui: { ...emptyProgress().ui, activeSection: "s2-descent" } };
    expect(continueTarget(guide, data)?.card.id).toBe("c-first-bench");

    const ids = guide.sections.flatMap((s) => s.cards.filter((c) => !c.optional).map((c) => c.id));
    const done = { ...emptyProgress(), cards: Object.fromEntries(ids.map((id) => [id, true])) };
    expect(continueTarget(guide, done)).toBeNull();
  });

  it("detects whether a profile has any saved progress", () => {
    expect(hasAnyProgress(emptyProgress())).toBe(false);
    expect(hasAnyProgress({ ...emptyProgress(), cards: { "c-first-bench": true } })).toBe(true);
    expect(hasAnyProgress({ ...emptyProgress(), counters: { "t-mask-shards": 1 } })).toBe(true);
  });
});
