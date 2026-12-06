import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

// Main chunk gzip size, measured 2026-12-06 before the refactor, plus 5 KB of headroom.
// Lower it when the bundle shrinks. Raise it only with a reason in the commit message.
export const MAIN_CHUNK_BUDGET_BYTES = 109_527 + 5 * 1024;

const assets = join(resolve(import.meta.dir, ".."), "dist/assets");
const main = readdirSync(assets).filter((f) => /^index-.*\.js$/.test(f));

if (main.length !== 1) {
  console.error(`Expected one main chunk in dist/assets, found ${main.length}. Run bun run build first.`);
  process.exit(1);
}

const file = main[0] as string;
const size = gzipSync(readFileSync(join(assets, file))).length;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

console.log(`Main chunk ${file}: ${kb(size)} gzip, budget ${kb(MAIN_CHUNK_BUDGET_BYTES)}`);
if (size > MAIN_CHUNK_BUDGET_BYTES) {
  console.error(`Over budget by ${kb(size - MAIN_CHUNK_BUDGET_BYTES)}.`);
  process.exit(1);
}
