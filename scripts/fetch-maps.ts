import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

/**
 * Downloads map images and saves them as optimized WebP in public/maps/<slug>/.
 *
 *   bun scripts/fetch-maps.ts --slug hollow-knight <url>=<file.webp> [...]
 *   bun scripts/fetch-maps.ts --slug hollow-knight --manifest maps.json
 *   bun scripts/fetch-maps.ts --list <pageUrl>   (prints the images on a page)
 *
 * The manifest is a JSON array of { "url": "...", "file": "dirtmouth.webp" }.
 * A URL can be a direct image or an HTML page with an og:image or a large <img>.
 * Blocked downloads are never retried around protections. They go to a checklist
 * in tasks/missing-maps-<slug>.md so the user can drop the files in by hand.
 *
 * Exit codes: 0 all saved, 1 bad arguments, 2 some maps missing.
 */

export const MAX_WIDTH = 1600;
export const WEBP_QUALITY = 82;
const MAX_BYTES = 30 * 1024 * 1024;
const DELAY_MS = 1000;
const USER_AGENT = "CompanionHub-MapFetcher/0.1";

export type MapJob = { url: string; file: string };
export type JobResult = { job: MapJob; ok: true; bytes: number } | { job: MapJob; ok: false; reason: string };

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
    new URL(job.url); // Throws on invalid URLs.
  }
  return { slug, jobs };
}

/** Detects bot walls such as Cloudflare challenges, so we report them instead of fighting them. */
export function blockReason(status: number, headers: Headers, body = ""): string | null {
  if (status === 403 || status === 429 || status === 503) {
    const cf = headers.get("server")?.toLowerCase().includes("cloudflare") || headers.has("cf-mitigated");
    return `${cf ? "Cloudflare " : ""}HTTP ${status}`;
  }
  if (/cf-browser-verification|challenge-platform|Just a moment\.\.\./i.test(body)) return "bot challenge page";
  return null;
}

export type ImageCandidate = { url: string; alt: string; width: number };

/** MediaWiki serves resized thumbs at /thumb/<path>/<N>px-<name>. The original lives at /<path>. */
export function fullSizeUrl(url: string): string {
  return url.replace(/\/thumb\/(.+?)\/\d+px-[^/]+$/, "/$1");
}

/** Every <img> on a page with its best-resolution URL, widest first. */
export function listImages(html: string, pageUrl: string): ImageCandidate[] {
  const out: ImageCandidate[] = [];
  const seen = new Set<string>();
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}=["']([^"']+)["']`, "i"))?.[1];
    const srcset = attr("srcset")
      ?.split(",")
      .map((s) => s.trim().split(/\s+/)[0])
      .filter(Boolean);
    const src = srcset?.at(-1) ?? attr("data-src") ?? attr("src");
    if (!src || src.startsWith("data:")) continue;
    const url = fullSizeUrl(new URL(src, pageUrl).href);
    if (seen.has(url)) continue;
    seen.add(url);
    out.push({ url, alt: attr("alt") ?? "", width: Number(tag.match(/\bwidth=["']?(\d+)/i)?.[1] ?? 0) });
  }
  return out.sort((a, b) => b.width - a.width);
}

/**
 * Best guess at the map on a page: the widest image that mentions "map", then og:image,
 * then the widest image. Pages with many maps should use --list and pass direct URLs.
 */
export function extractImageUrl(html: string, pageUrl: string): string | null {
  const images = listImages(html, pageUrl);
  const map = images.find((i) => /map|mapa/i.test(`${i.alt} ${i.url}`));
  if (map) return map.url;
  const og =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];
  if (og) return new URL(og, pageUrl).href;
  return images[0]?.url ?? null;
}

async function download(url: string): Promise<{ buffer: Buffer } | { reason: string }> {
  const res = await fetch(url, { headers: { "user-agent": USER_AGENT, accept: "image/*,text/html;q=0.8" } });
  const type = res.headers.get("content-type") ?? "";

  if (type.includes("text/html")) {
    const body = await res.text();
    const blocked = blockReason(res.status, res.headers, body);
    if (blocked) return { reason: blocked };
    if (!res.ok) return { reason: `HTTP ${res.status}` };
    const image = extractImageUrl(body, res.url || url);
    if (!image) return { reason: "page has no image to download, pass the direct image URL" };
    return download(image);
  }

  const blocked = blockReason(res.status, res.headers);
  if (blocked) return { reason: blocked };
  if (!res.ok) return { reason: `HTTP ${res.status}` };
  if (!type.startsWith("image/")) return { reason: `not an image (${type || "unknown type"})` };
  const size = Number(res.headers.get("content-length") ?? 0);
  if (size > MAX_BYTES) return { reason: `too large (${size} bytes)` };

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > MAX_BYTES) return { reason: `too large (${buffer.length} bytes)` };
  return { buffer };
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
    `Save each image as WebP in \`public/maps/${slug}/\` with the file name below, then run \`bun run validate-guides\`.`,
    "",
    ...failed.map(({ job, reason }) => `- [ ] \`${job.file}\` from ${job.url} (${reason})`),
    "",
  ];
  mkdirSync(join(root, "tasks"), { recursive: true });
  writeFileSync(path, lines.join("\n"));
  return path;
}

/** `--list <pageUrl>`: prints the images on a page so the agent can pick direct map URLs. */
async function listPage(pageUrl: string): Promise<number> {
  const res = await fetch(pageUrl, { headers: { "user-agent": USER_AGENT } });
  const body = await res.text();
  const blocked = blockReason(res.status, res.headers, body);
  if (blocked || !res.ok) {
    console.error(`Could not read ${pageUrl}: ${blocked ?? `HTTP ${res.status}`}`);
    return 2;
  }
  for (const image of listImages(body, res.url || pageUrl)) {
    console.log(`${String(image.width || "?").padStart(5)}  ${image.url}${image.alt ? `  (${image.alt})` : ""}`);
  }
  return 0;
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  if (argv[0] === "--list") {
    if (!argv[1]) {
      console.error("--list needs a page URL");
      return 1;
    }
    return listPage(argv[1]);
  }

  let args: ReturnType<typeof parseArgs>;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }

  const root = resolve(import.meta.dir, "..");
  const outDir = join(root, "public/maps", args.slug);
  mkdirSync(outDir, { recursive: true });

  const results: JobResult[] = [];
  for (const [i, job] of args.jobs.entries()) {
    if (i > 0) await Bun.sleep(DELAY_MS);
    try {
      const got = await download(job.url);
      if ("reason" in got) {
        results.push({ job, ok: false, reason: got.reason });
      } else {
        const webp = await toWebp(got.buffer);
        writeFileSync(join(outDir, job.file), webp);
        results.push({ job, ok: true, bytes: webp.length });
      }
    } catch (error) {
      results.push({ job, ok: false, reason: (error as Error).message });
    }
    const last = results.at(-1)!;
    console.log(
      last.ok ? `SAVED  ${job.file} (${Math.round(last.bytes / 1024)} KB)` : `MISSED ${job.file}: ${last.reason}`,
    );
  }

  const failed = results.filter((r): r is Extract<JobResult, { ok: false }> => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} maps saved to public/maps/${args.slug}/`);
  if (failed.length) {
    console.log(`Checklist for the rest: ${writeMissing(root, args.slug, failed)}`);
    return 2;
  }
  return 0;
}

if (import.meta.main) process.exit(await main());
