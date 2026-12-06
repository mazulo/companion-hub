import { describe, expect, it } from "vitest";
import demo from "../data/games/example-demo.en.json";
import { guideSchema } from "../types/guide.schema.ts";
import { checkpointWarnings, coveredCardIds } from "./checkpoints.ts";

const guide = guideSchema.parse(demo);
const parse = (checkpoints: unknown[]) => guideSchema.safeParse({ ...demo, checkpoints });

describe("checkpoints", () => {
  it("covers every card of its sections plus its extra cards", () => {
    const descended = guide.checkpoints.find((c) => c.id === "cp-descended");
    expect(descended).toBeDefined();
    expect([...coveredCardIds(guide, descended!)].sort()).toEqual(
      ["c-dash-cloak", "c-elevator", "c-first-bench", "c-gate-chest", "c-merchant-lantern"].sort(),
    );
  });

  it("the demo checkpoints grow without warnings", () => {
    expect(checkpointWarnings(guide)).toEqual([]);
  });

  it("warns when a checkpoint drops cards from the previous one", () => {
    const shrinking = guideSchema.parse({
      ...demo,
      checkpoints: [
        { id: "cp-a", title: "A", doneSections: ["s1-awakening"] },
        { id: "cp-b", title: "B", doneCards: ["c-elevator"] },
      ],
    });
    expect(checkpointWarnings(shrinking)[0]).toMatch(/"cp-b" drops 3 card/);
  });

  it("does not warn for a declared branch", () => {
    const branching = guideSchema.parse({
      ...demo,
      checkpoints: [
        { id: "cp-a", title: "A", doneSections: ["s1-awakening"] },
        { id: "cp-b", title: "B", doneCards: ["c-elevator"], branch: true },
      ],
    });
    expect(checkpointWarnings(branching)).toEqual([]);
  });

  it("rejects unknown IDs, duplicates and empty checkpoints", () => {
    const messages = (input: unknown[]) => {
      const result = parse(input);
      return result.success ? [] : result.error.issues.map((i) => i.message).join(" | ");
    };
    expect(messages([{ id: "cp-x", title: "X", doneSections: ["nope"] }])).toMatch(/unknown section "nope"/);
    expect(messages([{ id: "cp-x", title: "X", doneCards: ["nope"] }])).toMatch(/unknown card "nope"/);
    expect(
      messages([
        { id: "cp-x", title: "X", doneCards: ["c-elevator"] },
        { id: "cp-x", title: "Y", doneCards: ["c-elevator"] },
      ]),
    ).toMatch(/Duplicate checkpoint id "cp-x"/);
    expect(messages([{ id: "cp-x", title: "X" }])).toMatch(/at least one section or card/);
  });

  it("keeps guides without checkpoints valid", () => {
    const { checkpoints: _, ...withoutCheckpoints } = demo;
    expect(guideSchema.safeParse(withoutCheckpoints).success).toBe(true);
  });
});
