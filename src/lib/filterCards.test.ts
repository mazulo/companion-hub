import { describe, expect, it } from "vitest";
import demo from "../data/games/example-demo.pt-BR.json";
import { guideSchema } from "../types/guide.schema.ts";
import { emptyProgress } from "../types/progress.schema.ts";
import { filterGuide } from "./filterCards.ts";

const guide = guideSchema.parse(demo);
const none = { query: "", hideCompleted: false, onlyMissables: false };
const ids = (groups: ReturnType<typeof filterGuide>) => groups.flatMap((g) => g.cards.map((c) => c.id));

describe("filterGuide", () => {
  it("returns every card with no filters", () => {
    expect(ids(filterGuide(guide, none, emptyProgress()))).toHaveLength(6);
  });

  it("searches aliases ignoring accents and case", () => {
    expect(ids(filterGuide(guide, { ...none, query: "RELIC hunter" }, emptyProgress()))).toEqual(["c-relic-hunter"]);
    expect(ids(filterGuide(guide, { ...none, query: "reliquias" }, emptyProgress()))).toEqual(["c-relic-hunter"]);
  });

  it("searches the area label", () => {
    expect(ids(filterGuide(guide, { ...none, query: "mercado" }, emptyProgress()))).toEqual([
      "c-merchant-lantern",
      "c-elevator",
    ]);
  });

  it("keeps only missables", () => {
    expect(ids(filterGuide(guide, { ...none, onlyMissables: true }, emptyProgress()))).toEqual([
      "c-merchant-lantern",
      "c-relic-hunter",
    ]);
  });

  it("hides completed cards and drops empty sections", () => {
    const progress = {
      ...emptyProgress(),
      cards: { "c-gate-chest": true, "c-elevator": true, "c-relic-hunter": true },
    };
    const groups = filterGuide(guide, { ...none, hideCompleted: true }, progress);
    expect(groups.map((g) => g.section.id)).toEqual(["s1-awakening"]);
  });
});
