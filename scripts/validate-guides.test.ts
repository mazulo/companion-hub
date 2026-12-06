import { describe, expect, it } from "vitest";
import demo from "../src/data/games/example-demo.en.json";
import { validateGuideFile } from "./validate-guides.ts";

const raw = JSON.stringify(demo);
const allMaps = () => true;

describe("validateGuideFile", () => {
  it("passes the demo guide with its maps present", () => {
    const report = validateGuideFile("example-demo.en.json", raw, allMaps);
    expect(report.errors).toEqual([]);
    expect(report.stats).toEqual({ sections: 2, cards: 6, trackers: 3, areas: 3, maps: 3, checkpoints: 3 });
  });

  it("fails when the file name does not match slug and language", () => {
    const report = validateGuideFile("demo.json", raw, allMaps);
    expect(report.errors.join()).toMatch(/example-demo\.en\.json/);
  });

  it("fails when a map file is missing", () => {
    const report = validateGuideFile("example-demo.en.json", raw, (_, image) => image !== "ember-halls.svg");
    expect(report.errors.join()).toMatch(/public\/maps\/example-demo\/ember-halls\.svg/);
  });

  it("warns when a guide has no checkpoints", () => {
    const report = validateGuideFile("example-demo.en.json", JSON.stringify({ ...demo, checkpoints: [] }), allMaps);
    expect(report.errors).toEqual([]);
    expect(report.warnings.join()).toMatch(/No checkpoints/);
  });

  it("fails on broken JSON", () => {
    expect(validateGuideFile("x.json", "{", allMaps).errors[0]).toMatch(/Invalid JSON/);
  });
});
