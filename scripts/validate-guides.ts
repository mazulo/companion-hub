import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkpointWarnings } from "../src/core/guide/checkpoints.ts";
import { guideKey, guideSchema } from "../src/types/guide.schema.ts";

export type FileReport = {
  file: string;
  errors: string[];
  warnings: string[];
  stats?: { sections: number; cards: number; trackers: number; areas: number; maps: number; checkpoints: number };
};

export function validateGuideFile(
  file: string,
  raw: string,
  mapExists: (slug: string, image: string) => boolean,
): FileReport {
  const report: FileReport = { file, errors: [], warnings: [] };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    report.errors.push(`Invalid JSON: ${(error as Error).message}`);
    return report;
  }

  const parsed = guideSchema.safeParse(json);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.length ? issue.path.join(".") : "(root)";
      report.errors.push(`${path}: ${issue.message}`);
    }
    return report;
  }

  const guide = parsed.data;
  const expected = `${guideKey(guide.meta)}.json`;
  if (file !== expected) {
    report.errors.push(`File must be named "${expected}" to match meta.slug and meta.language`);
  }

  let maps = 0;
  for (const area of guide.atlas) {
    if (area.image === null) {
      report.warnings.push(`Atlas area "${area.id}" has no map image yet`);
      continue;
    }
    if (!mapExists(guide.meta.slug, area.image)) {
      report.errors.push(`Atlas area "${area.id}" points to missing file public/maps/${guide.meta.slug}/${area.image}`);
      continue;
    }
    maps += 1;
  }

  const cards = guide.sections.flatMap((s) => s.cards);
  for (const card of cards) {
    if (card.needsVerification) report.warnings.push(`Card "${card.id}" is flagged needsVerification`);
  }
  if (guide.checkpoints.length === 0) {
    report.warnings.push("No checkpoints, so players already mid-game must tick cards by hand");
  }
  report.warnings.push(...checkpointWarnings(guide));

  report.stats = {
    sections: guide.sections.length,
    cards: cards.length,
    trackers: guide.trackers.length,
    areas: guide.atlas.length,
    maps,
    checkpoints: guide.checkpoints.length,
  };
  return report;
}

function main(): number {
  const root = resolve(import.meta.dir, "..");
  const gamesDir = join(root, "src/data/games");
  const files = readdirSync(gamesDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  if (files.length === 0) {
    console.error(`No guide files found in ${gamesDir}`);
    return 1;
  }

  const mapExists = (slug: string, image: string) => existsSync(join(root, "public/maps", slug, image));

  let failed = 0;
  for (const file of files) {
    const report = validateGuideFile(file, readFileSync(join(gamesDir, file), "utf8"), mapExists);
    const ok = report.errors.length === 0;
    if (!ok) failed += 1;

    const s = report.stats;
    const summary = s
      ? ` ${s.sections} sections, ${s.cards} cards, ${s.trackers} trackers, ${s.areas} areas, ${s.maps} maps, ${s.checkpoints} checkpoints`
      : "";
    console.log(`${ok ? "PASS" : "FAIL"} ${file}${summary}`);
    for (const error of report.errors) console.log(`  error: ${error}`);
    for (const warning of report.warnings) console.log(`  warn:  ${warning}`);
  }

  console.log(`\n${files.length - failed}/${files.length} guide files valid`);
  return failed === 0 ? 0 : 1;
}

if (import.meta.main) process.exit(main());
