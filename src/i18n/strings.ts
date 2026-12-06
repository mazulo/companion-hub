export const LOCALES = ["pt-BR", "en"] as const;
export type Locale = (typeof LOCALES)[number];

const ptBR = {
  appName: "Companion Hub",
  chooseGame: "Escolha um jogo",
  switchGame: "Trocar jogo",
  guideLanguage: "Idioma do guia",
  uiLanguage: "Idioma do app",
  demoBadge: "Demo",
  noGames: "Nenhum guia encontrado.",
  loading: "Carregando…",
  loadFailed: "Não deu pra carregar este guia.",
  backToList: "Voltar pra lista",
  saveFailed: "Não deu pra salvar o progresso. O armazenamento pode estar cheio.",
  progressLabel: (done: number, total: number, percent: number) => `${done}/${total} tarefas (${percent}%)`,
  tabGuide: "Guia",
  tabTrackers: "Trackers",
  tabAtlas: "Atlas",
  syncJson: "Sync JSON",
  comingSoon: "Em construção.",
  sections: "Seções",
  searchPlaceholder: "Buscar card, área ou nome em inglês",
  hideCompleted: "Esconder concluídos",
  onlyMissables: "Só perdíveis",
  noResults: "Nenhum card com esses filtros.",
  clearFilters: "Limpar filtros",
  missable: "Perdível",
  needsVerification: "A conferir",
  details: "Detalhes",
  hideDetails: "Fechar",
  whereToGo: "Onde ir",
  steps: "Passo a passo",
  tips: "Dica / Pegadinha",
  subtasks: "Checklist",
  markDone: (title: string) => `Marcar "${title}" como feito`,
  viewMap: (area: string) => `Ver mapa: ${area}`,
};

export type Strings = typeof ptBR;

const en: Strings = {
  appName: "Companion Hub",
  chooseGame: "Choose a game",
  switchGame: "Switch game",
  guideLanguage: "Guide language",
  uiLanguage: "App language",
  demoBadge: "Demo",
  noGames: "No guides found.",
  loading: "Loading…",
  loadFailed: "Could not load this guide.",
  backToList: "Back to the list",
  saveFailed: "Could not save progress. Storage may be full.",
  progressLabel: (done, total, percent) => `${done}/${total} tasks (${percent}%)`,
  tabGuide: "Guide",
  tabTrackers: "Trackers",
  tabAtlas: "Atlas",
  syncJson: "Sync JSON",
  comingSoon: "Under construction.",
  sections: "Sections",
  searchPlaceholder: "Search card, area or alias",
  hideCompleted: "Hide completed",
  onlyMissables: "Missables only",
  noResults: "No cards match these filters.",
  clearFilters: "Clear filters",
  missable: "Missable",
  needsVerification: "Unverified",
  details: "Details",
  hideDetails: "Close",
  whereToGo: "Where to go",
  steps: "Step by step",
  tips: "Tip / Gotcha",
  subtasks: "Checklist",
  markDone: (title) => `Mark "${title}" as done`,
  viewMap: (area) => `View map: ${area}`,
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
