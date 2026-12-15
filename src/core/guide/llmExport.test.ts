import { describe, expect, it } from "vitest";
import demo from "@/data/games/example-demo.en.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { emptyProgress } from "@/types/progress.schema.ts";
import { exportCardForLlm, exportGuideForLlm } from "./llmExport.ts";
import { publicMapUrl } from "./llmFormat.ts";

const guide = guideSchema.parse(demo);

describe("publicMapUrl", () => {
  it("builds absolute URLs only for public https origins", () => {
    expect(publicMapUrl("demo", "town.webp", "https://hub.example.com")).toBe(
      "https://hub.example.com/maps/demo/town.webp",
    );
    expect(publicMapUrl("demo", "town.webp", "http://localhost:5173")).toBeNull();
    expect(publicMapUrl("demo", "town.webp", "https://localhost:5173")).toBeNull();
    expect(publicMapUrl("demo", "town.webp", "https://127.0.0.1")).toBeNull();
    expect(publicMapUrl("demo", null, "https://hub.example.com")).toBeNull();
    expect(publicMapUrl("demo", "town.webp", "not-a-url")).toBeNull();
  });
});

describe("exportGuideForLlm", () => {
  it("spoiler-safe mode stops at the active card, hides future cards and areas, and includes active walkthrough", () => {
    const progress = {
      ...emptyProgress(),
      cards: { "c-first-bench": true, "c-dash-cloak": true },
      subtasks: { "st-market-lantern": true },
      counters: { "t-mask-shards": 2 },
      checklist: { "ci-painting-gate": true },
    };

    const md = exportGuideForLlm(guide, progress, { mode: "spoiler-safe", origin: "https://hub.example.com" });

    expect(md).toContain("STRICT NO SPOILERS (zero)");
    expect(md).toContain("Progress: **2/6 cards (33%)**");
    expect(md).toContain("Current / next card: **Buy the merchant's lantern**");
    // Includes active card's full walkthrough and live subtask state.
    expect(md).toContain("#### Full walkthrough");
    expect(md).toContain("- [x] Lantern");
    expect(md).toContain("- [ ] Area map (Optional, 40 coins)");
    // Includes live tracker counter and checklist states.
    expect(md).toContain("Progress: **2/4**");
    expect(md).toContain("- [x] Gate painting");
    // Does NOT leak Stage 2 future cards.
    expect(md).not.toContain("Take the elevator down");
    expect(md).not.toContain("Help the relic hunter");
    // Includes public https map URL for reached area.
    expect(md).toContain("https://hub.example.com/maps/example-demo/hollow-market.svg");
  });

  it("compact mode includes all cards and atlas without walkthroughs; full mode includes walkthroughs", () => {
    const compact = exportGuideForLlm(guide, emptyProgress(), { mode: "compact" });
    expect(compact).toContain("Take the elevator down");
    expect(compact).toContain("Help the relic hunter");
    expect(compact).not.toContain("#### Full walkthrough");
    expect(compact).not.toContain("http://localhost");

    const full = exportGuideForLlm(guide, emptyProgress(), { mode: "full", origin: "https://hub.example.com" });
    expect(full).toContain("Take the elevator down");
    expect(full).toContain("#### Full walkthrough");
    expect(full).toContain("Start at the **Sunken Gate** bench");
    expect(full).toContain("## Sources");
  });

  it("handles minimal/full spoiler policies and cardinal/landmarks navigation styles", () => {
    const custom = {
      ...guide,
      meta: { ...guide.meta, spoilerPolicy: "minimal" as const, navigationStyle: "cardinal" as const },
    };
    const md = exportGuideForLlm(custom, emptyProgress(), { mode: "compact" });
    expect(md).toContain("MINIMAL SPOILERS");
    expect(md).toContain("cardinal directions");

    const customFull = {
      ...guide,
      meta: { ...guide.meta, spoilerPolicy: "full" as const, navigationStyle: "landmarks" as const },
    };
    const mdFull = exportGuideForLlm(customFull, emptyProgress(), { mode: "compact" });
    expect(mdFull).toContain("FULL CONTEXT ALLOWED");
    expect(mdFull).toContain("3D visual landmarks");
  });
});

describe("exportCardForLlm", () => {
  it("exports one card with unfiltered previous-card continuity, walkthrough, and linked atlas", () => {
    const progress = {
      ...emptyProgress(),
      cards: { "c-first-bench": true, "c-dash-cloak": true },
      subtasks: { "st-market-lantern": true },
    };

    const md = exportCardForLlm(guide, progress, "c-merchant-lantern", { origin: "https://hub.example.com" });
    expect(md).not.toBeNull();
    expect(md).toContain("# Crypt Echoes (Demo) — Buy the merchant's lantern");
    expect(md).toContain("Previous card: [x] Get the Dash Cloak (Ember Halls)");
    expect(md).toContain("#### Full walkthrough");
    expect(md).toContain("- [x] Lantern");
    expect(md).toContain("## Linked area (Atlas)");
    expect(md).toContain("Hollow Market");
    expect(md).toContain("https://hub.example.com/maps/example-demo/hollow-market.svg");
    // Does not leak future cards.
    expect(md).not.toContain("Take the elevator down");
  });

  it("returns null for unknown card IDs and omits previous card on the first card", () => {
    expect(exportCardForLlm(guide, emptyProgress(), "c-does-not-exist")).toBeNull();
    const first = exportCardForLlm(guide, emptyProgress(), "c-first-bench");
    expect(first).not.toBeNull();
    expect(first).not.toContain("Previous card:");
  });
});
