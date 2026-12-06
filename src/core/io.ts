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
