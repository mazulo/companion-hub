import { describe, expect, it } from "vitest";
import demo from "@/data/games/example-demo.pt-BR.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { exportFileSchema } from "@/types/progress.schema.ts";
import savedV1 from "./__fixtures__/progress-v1.json";
import { type KeyValueStorage, readProgress, storageKey } from "./repository.ts";
import { applyImport, buildExport } from "./transfer.ts";

// Pins how real saved progress behaves. These must keep passing unchanged through the refactor.
// Pinned so these tests do not change when the demo guide gets a new version.
const guide = guideSchema.parse({ ...demo, meta: { ...demo.meta, version: "1.0.0" } });
const key = "example-demo.pt-BR";
const raw = JSON.stringify(savedV1);

function memory(seed?: string): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  if (seed) map.set(storageKey(key), seed);
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("saved progress v1, golden", () => {
  it("uses the storage key format users already have", () => {
    expect(storageKey(key)).toBe("companion_hub:v1:progress:example-demo.pt-BR");
  });

  it("loads exactly as saved when the guide version matches", () => {
    expect(readProgress(guide, key, memory(raw))).toEqual(savedV1);
  });

  it("exports the saved envelope unchanged", () => {
    const file = buildExport([key], memory(raw));
    expect(file.app).toBe("companion-hub");
    expect(file.schemaVersion).toBe(1);
    expect(file.games[key]).toEqual(savedV1);
  });

  it("round-trips through export and import", () => {
    const exported = JSON.parse(JSON.stringify(buildExport([key], memory(raw))));
    const target = memory();
    applyImport(exportFileSchema.parse(exported), new Set([key]), target);
    expect(JSON.parse(target.map.get(storageKey(key)) ?? "null")).toEqual(savedV1);
  });

  it("keeps every known ID when the guide version changes", () => {
    const older = JSON.stringify({ ...savedV1, guideVersion: "0.9.0" });
    const loaded = readProgress(guide, key, memory(older));
    expect(loaded.guideVersion).toBe("1.0.0");
    expect(loaded.data).toEqual(savedV1.data);
  });
});
