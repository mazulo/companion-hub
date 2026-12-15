/** Copies plain text to the clipboard. Returns false if clipboard access is unavailable or rejected. */
export async function copyText(
  text: string,
  clipboard: Pick<Clipboard, "writeText"> | undefined = navigator.clipboard,
): Promise<boolean> {
  if (!clipboard?.writeText) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Triggers a browser download for a text file and immediately revokes the object URL. */
export function downloadTextFile(filename: string, content: string, mimeType = "application/json"): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Builds a dated filename for a Companion Hub JSON export. */
export function exportFilename(scope: string, now: Date = new Date()): string {
  return `companion-hub-${scope}-${now.toISOString().slice(0, 10)}.json`;
}

/** Builds a dated Markdown filename for LLM guide exports. */
export function markdownFilename(scope: string, now: Date = new Date()): string {
  return `companion-hub-${scope}-${now.toISOString().slice(0, 10)}.md`;
}

export type ShareLike = {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data?: ShareData) => boolean;
};

export type ShareOutcome = "shared" | "cancelled" | "unsupported";

const MAX_INLINE_SHARE_CHARS = 30_000;

function tryFileShare(nav: ShareLike, filename: string, content: string, mimeType: string): ShareData | null {
  if (typeof File === "undefined" || !nav.canShare) return null;
  try {
    const file = new File([content], filename, { type: mimeType });
    const data: ShareData = { files: [file], title: filename };
    return nav.canShare(data) ? data : null;
  } catch {
    return null;
  }
}

/** Returns true when the platform exposes a usable Web Share API (file or text). */
export function canNativeShare(
  nav: ShareLike | undefined = typeof navigator !== "undefined" ? navigator : undefined,
): boolean {
  return typeof nav?.share === "function";
}

/**
 * Shares Markdown via the OS share sheet: tries text/markdown file, then text/plain file (iOS Safari
 * often rejects text/markdown in canShare), then plain text when short. Treats AbortError as cancelled.
 */
export async function shareTextFile(
  filename: string,
  content: string,
  title: string,
  nav: ShareLike | undefined = typeof navigator !== "undefined" ? navigator : undefined,
): Promise<ShareOutcome> {
  if (!nav?.share) return "unsupported";

  const payload =
    tryFileShare(nav, filename, content, "text/markdown") ??
    tryFileShare(nav, filename.replace(/\.md$/i, ".txt"), content, "text/plain") ??
    (content.length <= MAX_INLINE_SHARE_CHARS ? { title, text: content } : null);

  if (!payload) return "unsupported";

  try {
    await nav.share(payload);
    return "shared";
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") return "cancelled";
    return "unsupported";
  }
}
