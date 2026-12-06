import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { blockReason, extractImageUrl, listImages, MAX_WIDTH, parseArgs, toWebp } from "./fetch-maps.ts";

describe("parseArgs", () => {
  it("reads slug and url=file pairs, keeping = inside the URL", () => {
    const { slug, jobs } = parseArgs(["--slug", "demo", "https://x.test/a.png?v=2=dirtmouth.webp"]);
    expect(slug).toBe("demo");
    expect(jobs).toEqual([{ url: "https://x.test/a.png?v=2", file: "dirtmouth.webp" }]);
  });

  it("rejects missing slug, bad file names and empty input", () => {
    expect(() => parseArgs(["https://x.test/a.png=a.webp"])).toThrow(/slug/);
    expect(() => parseArgs(["--slug", "demo", "https://x.test/a.png=../a.webp"])).toThrow(/plain name/);
    expect(() => parseArgs(["--slug", "demo"])).toThrow(/No maps/);
  });
});

describe("blockReason", () => {
  it("flags Cloudflare and challenge pages", () => {
    expect(blockReason(403, new Headers({ server: "cloudflare" }))).toBe("Cloudflare HTTP 403");
    expect(blockReason(200, new Headers(), "<title>Just a moment...</title>")).toBe("bot challenge page");
    expect(blockReason(200, new Headers(), "<html>ok</html>")).toBeNull();
  });
});

describe("extractImageUrl", () => {
  it("prefers the widest image that mentions a map over og:image", () => {
    const html = `<meta property="og:image" content="/img/logo.png">
      <img alt="quill icon" src="/q.png" width="900">
      <img alt="ancient basin map" src="/basin.png" width="300">
      <img alt="hallownest map" src="/hallownest.png" width="600">`;
    expect(extractImageUrl(html, "https://wiki.test/page")).toBe("https://wiki.test/hallownest.png");
  });

  it("uses og:image when no image mentions a map", () => {
    const html = `<meta property="og:image" content="/img/cover.png"><img src="small.png" width="10">`;
    expect(extractImageUrl(html, "https://wiki.test/page")).toBe("https://wiki.test/img/cover.png");
  });

  it("falls back to the widest img and skips data URLs", () => {
    const html = `<img src="icon.png" width="32"><img data-src="big.jpg" width="2000"><img src="data:image/png;base64,x">`;
    expect(extractImageUrl(html, "https://wiki.test/a/")).toBe("https://wiki.test/a/big.jpg");
  });
});

describe("listImages", () => {
  it("picks the largest srcset entry and un-thumbs MediaWiki URLs", () => {
    const html = `<img alt="m" src="https://w.test/f/thumb/5/51/Map.png/125px-Map.png" width="125"
      srcset="https://w.test/f/thumb/5/51/Map.png/190px-Map.png 1.5x, https://w.test/f/thumb/5/51/Map.png/250px-Map.png 2x">`;
    expect(listImages(html, "https://w.test/")).toEqual([
      { url: "https://w.test/f/5/51/Map.png", alt: "m", width: 125 },
    ]);
  });
});

describe("toWebp", () => {
  it("shrinks wide images to the max width", async () => {
    const png = await sharp({ create: { width: 3200, height: 800, channels: 3, background: "#123456" } })
      .png()
      .toBuffer();
    const meta = await sharp(await toWebp(png)).metadata();
    expect(meta).toMatchObject({ format: "webp", width: MAX_WIDTH, height: 400 });
  });
});
