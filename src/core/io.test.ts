import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText, downloadTextFile, exportFilename } from "./io.ts";

describe("io helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("copyText returns true when clipboard write succeeds", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await copyText("hello", { writeText })).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("copyText returns false when clipboard is unavailable or rejects", async () => {
    expect(await copyText("hello", undefined)).toBe(false);
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    expect(await copyText("hello", { writeText })).toBe(false);
  });

  it("downloadTextFile creates an object URL, clicks a download link, and revokes it", () => {
    const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:test");
    const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const click = vi.fn();
    const link = { href: "", download: "", click } as unknown as HTMLAnchorElement;
    vi.spyOn(document, "createElement").mockReturnValue(link);

    downloadTextFile("backup.json", '{"ok":true}');

    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(link.href).toBe("blob:test");
    expect(link.download).toBe("backup.json");
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith("blob:test");
  });

  it("exportFilename includes scope and ISO date", () => {
    expect(exportFilename("example-demo.en", new Date("2026-12-06T12:00:00Z"))).toBe(
      "companion-hub-example-demo.en-2026-12-06.json",
    );
    expect(exportFilename("all", new Date("2026-12-06T12:00:00Z"))).toBe("companion-hub-all-2026-12-06.json");
  });
});
