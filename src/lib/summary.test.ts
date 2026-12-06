import { describe, expect, it } from "vitest";
import demo from "../data/games/example-demo.en.json";
import { STRINGS } from "../i18n/strings.ts";
import { guideSchema } from "../types/guide.schema.ts";
import { emptyProgress } from "../types/progress.schema.ts";
import { buildSummary, missableCards } from "./summary.ts";

const guide = guideSchema.parse(demo);

describe("summary", () => {
  it("lists missables in section order", () => {
    expect(missableCards(guide).map(({ card }) => card.id)).toEqual(["c-merchant-lantern", "c-relic-hunter"]);
  });

  it("builds a summary with pending missables", () => {
    const progress = { ...emptyProgress(), cards: { "c-merchant-lantern": true, "c-first-bench": true } };
    expect(buildSummary(guide, progress, STRINGS.en)).toBe(
      ["Crypt Echoes (Demo) [en]: 2/6 tasks (33%)", "Pending missables: 1", "- Help the relic hunter"].join("\n"),
    );
  });
});
