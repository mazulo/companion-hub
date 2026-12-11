import { en } from "./en.ts";
import { ptBR, type Strings } from "./pt-BR.ts";

export const LOCALES = ["pt-BR", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type { Strings };

export const STRINGS: Record<Locale, Strings> = { "pt-BR": ptBR, en };

export function matchLocale(tag: string): Locale | undefined {
  const exact = LOCALES.find((l) => l.toLowerCase() === tag.toLowerCase());
  if (exact) return exact;
  const base = tag.split("-")[0]?.toLowerCase();
  return LOCALES.find((l) => l.split("-")[0]?.toLowerCase() === base);
}

export function pickLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const match = matchLocale(tag);
    if (match) return match;
  }
  return "en";
}
