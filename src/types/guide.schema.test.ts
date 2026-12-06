import { describe, expect, it } from "vitest";
import demo from "../data/games/example-demo.pt-BR.json";
import { guideSchema } from "./guide.schema.ts";

const clone = () => structuredClone(demo) as any;

const messages = (input: unknown) => {
  const result = guideSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe("guideSchema", () => {
  it("accepts the demo guide", () => {
    expect(messages(demo)).toEqual([]);
  });

  it("rejects duplicate card ids", () => {
    const g = clone();
    g.sections[1].cards[0].id = g.sections[0].cards[0].id;
    expect(messages(g)).toContain(`Duplicate card id "${g.sections[0].cards[0].id}"`);
  });

  it("rejects a card pointing to an unknown atlas area", () => {
    const g = clone();
    g.sections[0].cards[0].areaId = "nowhere";
    expect(messages(g).join()).toMatch(/unknown atlas area "nowhere"/);
  });

  it("requires a warning on missable cards", () => {
    const g = clone();
    delete g.sections[0].cards[2].missableWarning;
    expect(messages(g).join()).toMatch(/needs a missableWarning/);
  });

  it("rejects an unknown tracker type", () => {
    const g = clone();
    g.trackers.push({ id: "t-x", type: "missables", title: "x" });
    expect(messages(g).length).toBeGreaterThan(0);
  });

  it("rejects a summary longer than one line", () => {
    const g = clone();
    g.sections[0].cards[0].summary = "x".repeat(141);
    expect(messages(g).join()).toMatch(/one line/);
  });
});
