export const MAX_BYTES = 30 * 1024 * 1024;
export const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;
export type ImageCandidate = { url: string; alt: string; width: number };
export type DownloadResult = { buffer: Buffer } | { reason: string };

function requestHeaders(accept: string, referer?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "user-agent": USER_AGENT,
    accept,
    "accept-language": "en-US,en;q=0.9",
  };
  if (referer) headers.referer = referer;
  return headers;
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

/** Strips MediaWiki thumb and Fandom/Wikia resize segments to fetch full-resolution originals. */
export function fullSizeUrl(url: string): string {
  return url
    .replace(/\/thumb\/(.+?)\/\d+px-[^/]+$/, "/$1")
    .replace(
      /\/revision\/latest\/(?:scale-to-width-down\/\d+|smart\/width\/\d+\/height\/\d+)(?:\?[^#]*)?$/i,
      "/revision/latest",
    );
}

/** Converts a MediaWiki /wiki/<Title> URL into its Action API imageinfo endpoint, or null if not MediaWiki. */
export function mediaWikiApiUrl(pageUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(pageUrl);
  } catch {
    return null;
  }
  const match = parsed.pathname.match(/^(.*)\/wiki\/(.+)$/);
  if (!match?.[2]) return null;
  const prefix = match[1] ?? "";
  const title = decodeURIComponent(match[2]).replace(/#.*$/, "");
  const api = new URL(`${prefix}/api.php`, parsed.origin);
  api.searchParams.set("action", "query");
  api.searchParams.set("generator", "images");
  api.searchParams.set("gimlimit", "50");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|size");
  api.searchParams.set("format", "json");
  return api.href;
}

type MediaWikiQueryResponse = {
  query?: {
    pages?: Record<string, { title?: string; imageinfo?: Array<{ url?: string; width?: number }> }>;
  };
};

async function fetchMediaWikiImages(apiUrl: string, fetchImpl: FetchLike): Promise<ImageCandidate[] | null> {
  const res = await fetchImpl(apiUrl, { headers: requestHeaders("application/json") });
  if (!res.ok) return null;
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) return null;
  const data = (await res.json()) as MediaWikiQueryResponse;
  const pages = Object.values(data.query?.pages ?? {});
  const images: ImageCandidate[] = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info?.url) continue;
    images.push({
      url: fullSizeUrl(info.url),
      alt: (page.title ?? "").replace(/^File:/i, ""),
      width: info.width ?? 0,
    });
  }
  return images.sort((a, b) => b.width - a.width);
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
export async function downloadImage(
  url: string,
  fetchImpl: FetchLike = fetch,
  depth = 0,
  referer?: string,
): Promise<DownloadResult> {
  const target = fullSizeUrl(url);
  const res = await fetchImpl(target, { headers: requestHeaders("image/webp,image/*,*/*;q=0.8", referer) });
  const type = res.headers.get("content-type") ?? "";

  if (type.includes("text/html")) {
    const body = await res.text();
    const blocked = blockReason(res.status, res.headers, body);
    if (blocked) return { reason: blocked };
    if (!res.ok) return { reason: `HTTP ${res.status}` };
    if (depth > 0) return { reason: "redirected to another HTML page" };
    const resolvedPage = res.url || target;
    const image = extractImageUrl(body, resolvedPage);
    if (!image) return { reason: "page has no image to download, pass the direct image URL" };
    return downloadImage(image, fetchImpl, depth + 1, resolvedPage);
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

/** Fetches an HTML page and lists all candidate images, falling back to MediaWiki api.php when available. */
export async function fetchPageImages(
  pageUrl: string,
  fetchImpl: FetchLike = fetch,
): Promise<{ images: ImageCandidate[] } | { reason: string }> {
  const res = await fetchImpl(pageUrl, { headers: requestHeaders("text/html,application/xhtml+xml,*/*;q=0.8") });
  const body = await res.text();
  const blocked = blockReason(res.status, res.headers, body);
  if (!blocked && res.ok) return { images: listImages(body, res.url || pageUrl) };

  const apiUrl = mediaWikiApiUrl(pageUrl);
  if (apiUrl) {
    const apiImages = await fetchMediaWikiImages(apiUrl, fetchImpl);
    if (apiImages && apiImages.length > 0) return { images: apiImages };
  }
  return { reason: blocked ?? `HTTP ${res.status}` };
}
