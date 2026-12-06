import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { collectGuideMetas, GUIDE_METAS_ID, guideMetas } from "./guide-metas.ts";

let dir = "";
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function fixture(files: Record<string, unknown>): string {
  dir = mkdtempSync(join(tmpdir(), "guide-metas-"));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(body));
  return dir;
}

describe("guide-metas", () => {
  it("keeps only the meta block of each JSON file, keyed like import.meta.glob", () => {
    const path = fixture({
      "a.en.json": { meta: { slug: "a" }, sections: [{ big: true }] },
      "notes.txt": "ignored",
    });
    expect(collectGuideMetas(path)).toEqual({ "./a.en.json": { slug: "a" } });
  });

  it("reports every file it reads so Vite can watch it", () => {
    const path = fixture({ "a.en.json": { meta: {} }, "b.en.json": { meta: {} } });
    const seen: string[] = [];
    collectGuideMetas(path, (file) => seen.push(file));
    expect(seen.sort()).toEqual([join(path, "a.en.json"), join(path, "b.en.json")]);
  });

  it("resolves only its own virtual module", () => {
    const plugin = guideMetas(fixture({}));
    const resolve = plugin.resolveId as (id: string) => string | undefined;
    expect(resolve(GUIDE_METAS_ID)).toBe(`\0${GUIDE_METAS_ID}`);
    expect(resolve("react")).toBeUndefined();
  });
});
