import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import {
  blockReason,
  extractImageUrl,
  fullSizeUrl,
  listImages,
  MAX_WIDTH,
  mediaWikiApiUrl,
  parseArgs,
  runFetchMaps,
  toWebp,
} from "./fetch-maps.ts";

async function tinyPng(width = 64, height = 32): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: "#123456" } })
    .png()
    .toBuffer();
}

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

  it("strips Fandom scale-to-width-down suffixes", () => {
    expect(
      fullSizeUrl(
        "https://static.wikia.nocookie.net/sh/images/a/ab/Map.png/revision/latest/scale-to-width-down/400?cb=1",
      ),
    ).toBe("https://static.wikia.nocookie.net/sh/images/a/ab/Map.png/revision/latest");
  });
});

describe("mediaWikiApiUrl", () => {
  it("builds Action API URLs for /wiki/ pages and ignores non-wiki pages", () => {
    const api = mediaWikiApiUrl("https://silenthill.fandom.com/wiki/Ebisugaoka");
    expect(api).toContain("https://silenthill.fandom.com/api.php?");
    expect(api).toContain("generator=images");
    expect(api).toContain("titles=Ebisugaoka");
    expect(mediaWikiApiUrl("https://example.com/guides/area-1")).toBeNull();
  });
});

describe("toWebp", () => {
  it("shrinks wide images to the max width", async () => {
    const meta = await sharp(await toWebp(await tinyPng(3200, 800))).metadata();
    expect(meta).toMatchObject({ format: "webp", width: MAX_WIDTH, height: 400 });
  });
});

describe("runFetchMaps network path", () => {
  it("downloads direct images and HTML-resolved maps and converts them to WebP", async () => {
    const root = mkdtempSync(join(tmpdir(), "fetch-maps-"));
    try {
      const png = await tinyPng(100, 50);
      const fakeFetch = vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url === "https://wiki.test/page") {
          return new Response('<img alt="Dirtmouth map" src="/img/dirtmouth.png" width="800">', {
            status: 200,
            headers: { "content-type": "text/html" },
          });
        }
        return new Response(new Uint8Array(png), { status: 200, headers: { "content-type": "image/png" } });
      });

      const code = await runFetchMaps(
        ["--slug", "hollow-knight", "https://cdn.test/direct.png=direct.webp", "https://wiki.test/page=dirtmouth.webp"],
        { fetch: fakeFetch, root, sleep: async () => {}, log: () => {}, error: () => {} },
      );

      expect(code).toBe(0);
      expect(existsSync(join(root, "public/maps/hollow-knight/direct.webp"))).toBe(true);
      expect(existsSync(join(root, "public/maps/hollow-knight/dirtmouth.webp"))).toBe(true);
      expect(fakeFetch).toHaveBeenCalledWith("https://wiki.test/img/dirtmouth.png", expect.anything());
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("writes missing-maps checklist and returns exit code 2 when blocked by Cloudflare", async () => {
    const root = mkdtempSync(join(tmpdir(), "fetch-maps-blocked-"));
    try {
      const fakeFetch = vi.fn(async () => new Response("blocked", { status: 403, headers: { server: "cloudflare" } }));

      const code = await runFetchMaps(["--slug", "demo", "https://blocked.test/map.png=area.webp"], {
        fetch: fakeFetch,
        root,
        sleep: async () => {},
        log: () => {},
        error: () => {},
      });

      expect(code).toBe(2);
      const checklist = readFileSync(join(root, "tasks/missing-maps-demo.md"), "utf8");
      expect(checklist).toContain("`area.webp`");
      expect(checklist).toContain("Cloudflare HTTP 403");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("lists page images with --list and returns exit code 1 on missing URL or bad args", async () => {
    const lines: string[] = [];
    const fakeFetch = vi.fn(
      async () =>
        new Response('<img alt="Zone map" src="/zone.png" width="1200">', {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
    );

    expect(
      await runFetchMaps(["--list", "https://wiki.test/maps"], {
        fetch: fakeFetch,
        log: (l) => lines.push(l),
        error: () => {},
      }),
    ).toBe(0);
    expect(lines).toEqual([" 1200  https://wiki.test/zone.png  (Zone map)"]);

    expect(await runFetchMaps(["--list"], { fetch: fakeFetch, log: () => {}, error: () => {} })).toBe(1);
    expect(await runFetchMaps(["--slug", "BAD"], { fetch: fakeFetch, log: () => {}, error: () => {} })).toBe(1);
  });

  it("falls back to MediaWiki api.php when --list hits Cloudflare 403 on a /wiki/ page", async () => {
    const lines: string[] = [];
    const fakeFetch = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes("/api.php?")) {
        return new Response(
          JSON.stringify({
            query: {
              pages: {
                "1": {
                  title: "File:Town_Map.png",
                  imageinfo: [{ url: "https://static.wikia.nocookie.net/g/images/Town_Map.png", width: 1400 }],
                },
              },
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("blocked", { status: 403, headers: { server: "cloudflare" } });
    });

    const code = await runFetchMaps(["--list", "https://game.fandom.com/wiki/Town"], {
      fetch: fakeFetch,
      log: (l) => lines.push(l),
      error: () => {},
    });
    expect(code).toBe(0);
    expect(lines).toEqual([" 1400  https://static.wikia.nocookie.net/g/images/Town_Map.png  (Town_Map.png)"]);
  });

  it("imports and converts local images from --from-dir without network calls", async () => {
    const root = mkdtempSync(join(tmpdir(), "fetch-maps-local-"));
    const rawDir = join(root, "raw");
    try {
      const png = await tinyPng(120, 60);
      writeFileSync(join(root, "ignore.txt"), "not an image");
      const { mkdirSync } = await import("node:fs");
      mkdirSync(rawDir, { recursive: true });
      writeFileSync(join(rawDir, "Town Square.png"), png);

      const fakeFetch = vi.fn();
      const code = await runFetchMaps(["--slug", "demo", "--from-dir", rawDir], {
        fetch: fakeFetch,
        root,
        log: () => {},
        error: () => {},
      });

      expect(code).toBe(0);
      expect(fakeFetch).not.toHaveBeenCalled();
      expect(existsSync(join(root, "public/maps/demo/town-square.webp"))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
