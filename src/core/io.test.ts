import { afterEach, describe, expect, it, vi } from "vitest";
import { canNativeShare, copyText, downloadTextFile, exportFilename, markdownFilename, shareTextFile } from "./io.ts";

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

  it("exportFilename and markdownFilename include scope and ISO date", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    expect(exportFilename("example-demo.en", now)).toBe("companion-hub-example-demo.en-2026-12-06.json");
    expect(exportFilename("all", now)).toBe("companion-hub-all-2026-12-06.json");
    expect(markdownFilename("example-demo.en", now)).toBe("companion-hub-example-demo.en-2026-12-06.md");
  });

  it("shareTextFile prefers markdown file, falls back to text/plain on iOS-like canShare, and handles AbortError", async () => {
    expect(canNativeShare(undefined)).toBe(false);
    expect(await shareTextFile("guide.md", "# Hi", "Guide", undefined)).toBe("unsupported");

    const shareMd = vi.fn().mockResolvedValue(undefined);
    const canShareMd = vi.fn((d?: ShareData) => d?.files?.[0]?.type === "text/markdown");
    expect(canNativeShare({ share: shareMd })).toBe(true);
    expect(await shareTextFile("guide.md", "# Hi", "Guide", { share: shareMd, canShare: canShareMd })).toBe("shared");
    expect(shareMd).toHaveBeenCalledWith(expect.objectContaining({ title: "guide.md" }));

    // Simulate iOS Safari rejecting text/markdown but accepting text/plain.
    const shareTxt = vi.fn().mockResolvedValue(undefined);
    const canShareTxt = vi.fn((d?: ShareData) => d?.files?.[0]?.type === "text/plain");
    expect(await shareTextFile("guide.md", "# Hi", "Guide", { share: shareTxt, canShare: canShareTxt })).toBe("shared");
    expect(shareTxt).toHaveBeenCalledWith(expect.objectContaining({ title: "guide.txt" }));

    // Fallback to inline text share for short payloads when files are unsupported.
    const shareInline = vi.fn().mockResolvedValue(undefined);
    expect(await shareTextFile("guide.md", "# Short", "Guide", { share: shareInline })).toBe("shared");
    expect(shareInline).toHaveBeenCalledWith({ title: "Guide", text: "# Short" });

    // Large payload when file share is unsupported returns unsupported instead of freezing text share.
    expect(await shareTextFile("guide.md", "x".repeat(31_000), "Guide", { share: shareInline })).toBe("unsupported");

    // User cancellation (AbortError) returns cancelled silently.
    const abort = Object.assign(new Error("cancelled"), { name: "AbortError" });
    const shareAbort = vi.fn().mockRejectedValue(abort);
    expect(await shareTextFile("guide.md", "# Short", "Guide", { share: shareAbort })).toBe("cancelled");

    // Non-abort errors return unsupported.
    const shareFail = vi.fn().mockRejectedValue(new Error("boom"));
    expect(await shareTextFile("guide.md", "# Short", "Guide", { share: shareFail })).toBe("unsupported");
  });
});
