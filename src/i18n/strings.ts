export const LOCALES = ["pt-BR", "en"] as const;
export type Locale = (typeof LOCALES)[number];

const ptBR = {
  appName: "Companion Hub",
  chooseGame: "Escolha um jogo",
  switchGame: "Trocar jogo",
  guideLanguage: "Idioma do guia",
  uiLanguage: "Idioma do app",
  demoBadge: "Demo",
  loading: "Carregando…",
  loadFailed: "Não deu pra carregar este guia.",
  unknownGame: "Jogo não encontrado. Voltando pra lista.",
  saveFailed: "Não deu pra salvar o progresso. O armazenamento pode estar cheio.",
  progressLabel: (done: number, total: number, percent: number) => `${done}/${total} tarefas (${percent}%)`,
  tabGuide: "Guia",
  tabTrackers: "Trackers",
  tabAtlas: "Atlas",
  syncJson: "Sync JSON",
  comingSoon: "Em construção.",
};

export type Strings = typeof ptBR;

const en: Strings = {
  appName: "Companion Hub",
  chooseGame: "Choose a game",
  switchGame: "Switch game",
  guideLanguage: "Guide language",
  uiLanguage: "App language",
  demoBadge: "Demo",
  loading: "Loading…",
  loadFailed: "Could not load this guide.",
  unknownGame: "Game not found. Going back to the list.",
  saveFailed: "Could not save progress. Storage may be full.",
  progressLabel: (done, total, percent) => `${done}/${total} tasks (${percent}%)`,
  tabGuide: "Guide",
  tabTrackers: "Trackers",
  tabAtlas: "Atlas",
  syncJson: "Sync JSON",
  comingSoon: "Under construction.",
};

export const STRINGS: Record<Locale, Strings> = { "pt-BR": ptBR, en };

export function pickLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const exact = LOCALES.find((l) => l.toLowerCase() === tag.toLowerCase());
    if (exact) return exact;
    const base = tag.split("-")[0]?.toLowerCase();
    const partial = LOCALES.find((l) => l.split("-")[0]?.toLowerCase() === base);
    if (partial) return partial;
  }
  return "en";
}
