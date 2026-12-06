import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import pkg from "../package.json";

// Agents follow SKILL.md to the letter. Every path and command it names must exist,
// so a refactor that moves one fails here instead of breaking guide generation.
const root = resolve(__dirname, "..");
const skillDir = join(root, ".claude/skills/add-game-guide");
const skill = readFileSync(join(skillDir, "SKILL.md"), "utf8");

/** Backticked repo paths, with `<placeholder>` segments cut off at the last concrete folder. */
function namedPaths(text: string): string[] {
  const paths = new Set<string>();
  for (const [, token] of text.matchAll(/`([^`\s]+)`/g)) {
    if (!token || !/^(src|public|scripts|tasks|references|\.claude)\//.test(token)) continue;
    paths.add(token.includes("<") ? (token.split("<")[0] ?? "").replace(/[^/]*$/, "") : token);
  }
  return [...paths];
}

describe("skill contract", () => {
  it("names at least the core paths", () => {
    const paths = namedPaths(skill);
    expect(paths).toContain("src/types/guide.schema.ts");
    expect(paths).toContain("src/data/games/");
  });

  // tasks/ is local working space, created by the workflow and never committed.
  it.each(namedPaths(skill).filter((p) => !p.startsWith("tasks/")))("path %s exists", (path) => {
    const base = path.startsWith("references/") ? skillDir : root;
    expect(existsSync(join(base, path)), `${path} is named in SKILL.md but missing`).toBe(true);
  });

  it("keeps tasks/ out of git, since the workflow writes local files there", () => {
    expect(readFileSync(join(root, ".gitignore"), "utf8")).toMatch(/^tasks\/$/m);
  });

  it.each(["validate-guides", "fetch-maps", "test", "build"])("bun run %s exists", (script) => {
    expect(pkg.scripts).toHaveProperty(script);
  });

  it("keeps the fetch-maps flags the skill uses", () => {
    const cli = readFileSync(join(root, "scripts/fetch-maps.ts"), "utf8");
    for (const flag of ["--slug", "--manifest", "--list"]) expect(cli).toContain(`"${flag}"`);
  });
});
