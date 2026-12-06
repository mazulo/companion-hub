import { describe, expect, it } from "vitest";
import { extractJson } from "@/core/extractJson.ts";
import demo from "@/data/games/example-demo.pt-BR.json";
import { guideSchema } from "@/types/guide.schema.ts";
import { emptyProgress, exportFileSchema } from "@/types/progress.schema.ts";
import { setCounter, toggleSubtask } from "./actions.ts";
import { newEnvelope } from "./envelope.ts";
import { type KeyValueStorage, readProgress, storageKey, writeProgress } from "./repository.ts";
import { applyImport, buildExport } from "./transfer.ts";

// Pinned so these tests do not change when the demo guide gets a new version.
const guide = guideSchema.parse({ ...demo, meta: { ...demo.meta, version: "1.0.0" } });
const key = "example-demo.pt-BR";
const lantern = guide.sections[0]!.cards[2]!;

function memory(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("progressStore", () => {
  it("starts empty when nothing is saved", () => {
    expect(readProgress(guide, key, memory()).data).toEqual(emptyProgress());
  });

  it("round-trips saved progress", () => {
    const s = memory();
    const env = newEnvelope("1.0.0", { ...emptyProgress(), cards: { "c-first-bench": true } });
    writeProgress(key, env, s);
    expect(readProgress(guide, key, s).data.cards).toEqual({ "c-first-bench": true });
  });

  it("backs up corrupt data and starts fresh", () => {
    const s = memory();
    s.setItem(storageKey(key), "{not json");
    expect(readProgress(guide, key, s).data).toEqual(emptyProgress());
    expect(s.map.get(`${storageKey(key)}:corrupt`)).toBe("{not json");
  });

  it("drops removed ids when the guide version changes", () => {
    const s = memory();
    const env = newEnvelope("0.9.0", { ...emptyProgress(), cards: { "c-first-bench": true, "c-gone": true } });
    writeProgress(key, env, s);
    const loaded = readProgress(guide, key, s);
    expect(loaded.guideVersion).toBe("1.0.0");
    expect(loaded.data.cards).toEqual({ "c-first-bench": true });
  });

  it("survives storage that throws", () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {},
    };
    expect(readProgress(guide, key, broken).data).toEqual(emptyProgress());
    expect(writeProgress(key, newEnvelope("1.0.0"), broken)).toBe(false);
  });

  it("exports and imports, skipping unknown games", () => {
    const from = memory();
    writeProgress(key, newEnvelope("1.0.0", { ...emptyProgress(), cards: { "c-elevator": true } }), from);
    const file = buildExport([key], from);
    file.games["other-game.en"] = newEnvelope("1.0.0");

    const to = memory();
    const result = applyImport(exportFileSchema.parse(file), new Set([key]), to);
    expect(result).toEqual({ imported: [key], skipped: ["other-game.en"] });
    expect(readProgress(guide, key, to).data.cards).toEqual({ "c-elevator": true });
  });
});

describe("progressActions", () => {
  it("auto-completes the parent once all subtasks are done, and keeps it reversible", () => {
    let data = emptyProgress();
    for (const sub of lantern.subtasks!) data = toggleSubtask(data, lantern, sub.id);
    expect(data.cards[lantern.id]).toBe(true);

    data = { ...data, cards: { ...data.cards, [lantern.id]: false } };
    data = toggleSubtask(data, lantern, "st-market-map");
    data = toggleSubtask(data, lantern, "st-market-map");
    expect(data.cards[lantern.id]).toBe(true);
  });

  it("does not touch the parent while subtasks are partial", () => {
    const data = toggleSubtask(emptyProgress(), lantern, "st-market-lantern");
    expect(data.cards[lantern.id]).toBeUndefined();
  });

  it("clamps counters at zero", () => {
    expect(setCounter(emptyProgress(), "t-mask-shards", -3).counters["t-mask-shards"]).toBe(0);
  });
});

describe("extractJson", () => {
  const accept = (v: unknown) => {
    const r = exportFileSchema.safeParse(v);
    return r.success ? r.data : null;
  };

  it("finds the export inside surrounding text", () => {
    const file = buildExport([], memory());
    const text = `Meu progresso {lixo} aqui:\n${JSON.stringify(file)}\nvaleu "}"`;
    expect(extractJson(text, accept)?.app).toBe("companion-hub");
  });

  it("returns null when nothing matches", () => {
    expect(extractJson("sem json { aqui", accept)).toBeNull();
  });
});
