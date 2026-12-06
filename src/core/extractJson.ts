/**
 * Finds the first balanced `{...}` block in free text that parses as JSON and passes `accept`.
 * Lets users paste a whole chat message or note that has the export JSON somewhere inside.
 */
export function extractJson<T>(text: string, accept: (value: unknown) => T | null): T | null {
  for (let start = text.indexOf("{"); start !== -1; start = text.indexOf("{", start + 1)) {
    const end = findBlockEnd(text, start);
    if (end === -1) continue;
    try {
      const result = accept(JSON.parse(text.slice(start, end + 1)));
      if (result !== null) return result;
    } catch {
      // Not valid JSON from this brace. Try the next one.
    }
  }
  return null;
}

function findBlockEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}
