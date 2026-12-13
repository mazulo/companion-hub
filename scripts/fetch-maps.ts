import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import sharp from "sharp";
import { downloadImage, type FetchLike, fetchPageImages } from "./map-pages.ts";

/**
 * Downloads or imports map images and saves them as optimized WebP in public/maps/<slug>/.
 *
 *   bun scripts/fetch-maps.ts --slug hollow-knight <url-or-file>=<file.webp> [...]
 *   bun scripts/fetch-maps.ts --slug hollow-knight --manifest maps.json
 *   bun scripts/fetch-maps.ts --slug hollow-knight --from-dir ./raw-maps
 *   bun scripts/fetch-maps.ts --list <pageUrl>   (prints the images on a page)
 *
 * The manifest is a JSON array of { "url": "...", "file": "dirtmouth.webp" }.
 * A source can be a direct image URL, an HTML page, or a local image path.
 * Blocked downloads are never retried around protections. They go to a checklist
 * in tasks/missing-maps-<slug>.md so the user can drop the files in by hand.
 *
 * Exit codes: 0 all saved, 1 bad arguments, 2 some maps missing.
 */

export {
  blockReason,
  extractImageUrl,
  fullSizeUrl,
  type ImageCandidate,
  listImages,
  mediaWikiApiUrl,
} from "./map-pages.ts";

export const MAX_WIDTH = 1600;
export const WEBP_QUALITY = 82;
const DELAY_MS = 1000;
const LOCAL_IMAGE_EXT = /\.(webp|png|jpe?g|avif|gif)$/i;

export type MapJob = { url: string; file: string };
export type JobResult = { job: MapJob; ok: true; bytes: number } | { job: MapJob; ok: false; reason: string };

export type RunOptions = {
  fetch?: FetchLike;
  root?: string;
  sleep?: (ms: number) => Promise<void>;
  log?: (line: string) => void;
  error?: (line: string) => void;
};

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function jobsFromDir(dir: string): MapJob[] {
  return readdirSync(dir)
    .filter((name) => LOCAL_IMAGE_EXT.test(name))
    .sort()
    .map((name) => {
      const stem = basename(name, extname(name))
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      return { url: resolve(dir, name), file: `${stem}.webp` };
    });
}

export function parseArgs(argv: string[]): { slug: string; jobs: MapJob[] } {
  let slug = "";
  const jobs: MapJob[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--slug") slug = argv[++i] ?? "";
    else if (arg === "--manifest") {
      const path = argv[++i];
      if (!path) throw new Error("--manifest needs a file path");
      jobs.push(...(JSON.parse(readFileSync(path, "utf8")) as MapJob[]));
    } else if (arg === "--from-dir") {
      const dir = argv[++i];
      if (!dir) throw new Error("--from-dir needs a directory path");
      jobs.push(...jobsFromDir(dir));
    } else {
      const split = arg.lastIndexOf("=");
      if (split <= 0) throw new Error(`Expected <url>=<file.webp>, got "${arg}"`);
      jobs.push({ url: arg.slice(0, split), file: arg.slice(split + 1) });
    }
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("--slug is required, lowercase with hyphens");
  if (jobs.length === 0) throw new Error("No maps given");
  for (const job of jobs) {
    if (!/^[\w.-]+\.webp$/i.test(job.file)) throw new Error(`File must be a plain name ending in .webp: "${job.file}"`);
    if (isHttpUrl(job.url)) new URL(job.url);
    else if (!existsSync(job.url)) throw new Error(`Invalid URL or missing local file: "${job.url}"`);
  }
  return { slug, jobs };
}

export async function toWebp(input: Buffer): Promise<Buffer> {
  return sharp(input, { density: 300 })
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, smartSubsample: true })
    .toBuffer();
}

function writeMissing(root: string, slug: string, failed: Extract<JobResult, { ok: false }>[]): string {
  const path = join(root, "tasks", `missing-maps-${slug}.md`);
  const lines = [
    `# Missing maps for ${slug}`,
    "",
    `Save each image as WebP in \`public/maps/${slug}/\` (or drop PNG/JPG files in a folder and run \`bun run fetch-maps --slug ${slug} --from-dir <folder>\`), then run \`bun run validate-guides\`.`,
    "",
    ...failed.map(({ job, reason }) => `- [ ] \`${job.file}\` from ${job.url} (${reason})`),
    "",
  ];
  mkdirSync(join(root, "tasks"), { recursive: true });
  writeFileSync(path, lines.join("\n"));
  return path;
}

export async function runFetchMaps(argv: string[], options: RunOptions = {}): Promise<number> {
  const fetchImpl = options.fetch ?? fetch;
  const root = options.root ?? (import.meta.dir ? resolve(import.meta.dir, "..") : process.cwd());
  const sleep = options.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  const log = options.log ?? console.log;
  const error = options.error ?? console.error;

  if (argv[0] === "--list") {
    if (!argv[1]) {
      error("--list needs a page URL");
      return 1;
    }
    const page = await fetchPageImages(argv[1], fetchImpl);
    if ("reason" in page) {
      error(`Could not read ${argv[1]}: ${page.reason}`);
      return 2;
    }
    for (const image of page.images) {
      log(`${String(image.width || "?").padStart(5)}  ${image.url}${image.alt ? `  (${image.alt})` : ""}`);
    }
    return 0;
  }

  let args: ReturnType<typeof parseArgs>;
  try {
    args = parseArgs(argv);
  } catch (err) {
    error((err as Error).message);
    return 1;
  }

  const outDir = join(root, "public/maps", args.slug);
  mkdirSync(outDir, { recursive: true });

  const results: JobResult[] = [];
  for (const [i, job] of args.jobs.entries()) {
    const remote = isHttpUrl(job.url);
    if (i > 0 && remote) await sleep(DELAY_MS);
    try {
      const got = remote ? await downloadImage(job.url, fetchImpl) : { buffer: readFileSync(job.url) };
      if ("reason" in got) {
        results.push({ job, ok: false, reason: got.reason });
      } else {
        const webp = await toWebp(got.buffer);
        writeFileSync(join(outDir, job.file), webp);
        results.push({ job, ok: true, bytes: webp.length });
      }
    } catch (err) {
      results.push({ job, ok: false, reason: (err as Error).message });
    }
    const last = results.at(-1)!;
    log(last.ok ? `SAVED  ${job.file} (${Math.round(last.bytes / 1024)} KB)` : `MISSED ${job.file}: ${last.reason}`);
  }

  const failed = results.filter((r): r is Extract<JobResult, { ok: false }> => !r.ok);
  log(`\n${results.length - failed.length}/${results.length} maps saved to public/maps/${args.slug}/`);
  if (failed.length) {
    log(`Checklist for the rest: ${writeMissing(root, args.slug, failed)}`);
    return 2;
  }
  return 0;
}

if (import.meta.main) process.exit(await runFetchMaps(process.argv.slice(2)));
