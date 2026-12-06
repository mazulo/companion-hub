export const MAX_BYTES = 30 * 1024 * 1024;
export const USER_AGENT = "CompanionHub-MapFetcher/0.1";

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;
export type ImageCandidate = { url: string; alt: string; width: number };
export type DownloadResult = { buffer: Buffer } | { reason: string };

/** Detects bot walls such as Cloudflare challenges, so we report them instead of fighting them. */
export function blockReason(status: number, headers: Headers, body = ""): string | null {
  if (status === 403 || status === 429 || status === 503) {
    const cf = headers.get("server")?.toLowerCase().includes("cloudflare") || headers.has("cf-mitigated");
    return `${cf ? "Cloudflare " : ""}HTTP ${status}`;
  }
  if (/cf-browser-verification|challenge-platform|Just a moment\.\.\./i.test(body)) return "bot challenge page";
  return null;
}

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

/** Downloads an image from a direct image URL or resolves the best candidate from an HTML page. */
export async function downloadImage(url: string, fetchImpl: FetchLike = fetch, depth = 0): Promise<DownloadResult> {
  const res = await fetchImpl(url, { headers: { "user-agent": USER_AGENT, accept: "image/*,text/html;q=0.8" } });
  const type = res.headers.get("content-type") ?? "";

  if (type.includes("text/html")) {
    const body = await res.text();
    const blocked = blockReason(res.status, res.headers, body);
    if (blocked) return { reason: blocked };
    if (!res.ok) return { reason: `HTTP ${res.status}` };
    if (depth > 0) return { reason: "redirected to another HTML page" };
    const image = extractImageUrl(body, res.url || url);
    if (!image) return { reason: "page has no image to download, pass the direct image URL" };
    return downloadImage(image, fetchImpl, depth + 1);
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

/** Fetches an HTML page and lists all candidate images, or reports why the page could not be read. */
export async function fetchPageImages(
  pageUrl: string,
  fetchImpl: FetchLike = fetch,
): Promise<{ images: ImageCandidate[] } | { reason: string }> {
  const res = await fetchImpl(pageUrl, { headers: { "user-agent": USER_AGENT } });
  const body = await res.text();
  const blocked = blockReason(res.status, res.headers, body);
  if (blocked || !res.ok) return { reason: blocked ?? `HTTP ${res.status}` };
  return { images: listImages(body, res.url || pageUrl) };
}
