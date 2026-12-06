import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const MAX_LINES = 200;

// Files over the limit when the rule was introduced. Each may only shrink.
// Delete an entry once its file is back under MAX_LINES.
const RATCHET: Record<string, number> = {
  "src/components/SyncJsonModal.tsx": 270,
  "src/components/MapViewerModal.tsx": 266,
  "src/types/guide.schema.ts": 203,
  "src/i18n/strings.ts": 203,
  "src/components/GuideTab.tsx": 202,
  "scripts/fetch-maps.ts": 221,
};

const root = resolve(import.meta.dir, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const files = [...sourceFiles(join(root, "src")), ...sourceFiles(join(root, "scripts"))].map((p) => relative(root, p));
const problems: string[] = [];
for (const file of files) {
  const path = join(root, file);
  const lines = readFileSync(path, "utf8").split("\n").length - 1;
  const limit = RATCHET[file] ?? MAX_LINES;
  if (lines > limit) problems.push(`${file}: ${lines} lines, limit ${limit}`);
  else if (RATCHET[file] !== undefined && lines < RATCHET[file]) {
    problems.push(`${file}: shrank to ${lines} lines. Lower its RATCHET entry, or remove it if under ${MAX_LINES}.`);
  }
}

for (const file of Object.keys(RATCHET)) {
  if (!files.includes(file)) {
    problems.push(`${file}: no longer exists. Remove it from RATCHET.`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`All source files within ${MAX_LINES} lines or their ratchet.`);
