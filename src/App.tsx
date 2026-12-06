import { useEffect, useState } from "react";
import { guidesBySlug, loadGuide } from "./data/games/index.ts";
import { useGameProgress } from "./hooks/useGameProgress.ts";
import { useLocale } from "./i18n/LocaleProvider.tsx";
import { LOCALES } from "./i18n/strings.ts";
import { guideKey, type Guide } from "./types/guide.schema.ts";

// Phase 1 shell: picks a guide and proves loading plus progress work. Tabs arrive in phase 2.
export default function App() {
  const { t, locale, setLocale } = useLocale();
  const [selected, setSelected] = useState<string | null>(null);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setGuide(null);
    setError(false);
    loadGuide(selected)
      .then((g) => !cancelled && setGuide(g))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [selected]);

  if (!selected) {
    return (
      <main className="mx-auto max-w-xl p-4">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-amber-accent">{t.chooseGame}</h1>
          <label className="text-sm text-gray-400">
            <span className="sr-only">{t.uiLanguage}</span>
            <select
              className="rounded bg-obsidian-800 p-2"
              value={locale}
              onChange={(e) => setLocale(e.target.value as (typeof LOCALES)[number])}
            >
              {LOCALES.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
        </div>
        <ul className="space-y-3">
          {[...guidesBySlug()].map(([slug, metas]) => (
            <li key={slug} className="rounded-xl bg-obsidian-800 p-4">
              <p className="font-semibold">
                {metas[0]?.title}
                {metas[0]?.isDemo && (
                  <span className="ml-2 rounded bg-obsidian-600 px-2 py-0.5 text-xs">{t.demoBadge}</span>
                )}
              </p>
              <div className="mt-3 flex gap-2">
                {metas.map((m) => (
                  <button
                    key={m.language}
                    className="min-h-11 rounded-lg bg-obsidian-700 px-4 hover:bg-obsidian-600"
                    onClick={() => setSelected(guideKey(m))}
                  >
                    {m.language}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  if (error) return <p className="p-4 text-missable">{t.loadFailed}</p>;
  if (!guide) return <p className="p-4">{t.loading}</p>;
  return <GuideShell guide={guide} onBack={() => setSelected(null)} />;
}

function GuideShell({ guide, onBack }: { guide: Guide; onBack: () => void }) {
  const { t } = useLocale();
  const { totals, progress, toggleCard, saveFailed } = useGameProgress(guide);

  return (
    <main className="mx-auto max-w-xl p-4">
      <header className="mb-4">
        <button className="text-sm text-amber-accent" onClick={onBack}>
          ← {t.switchGame}
        </button>
        <h1 className="mt-2 text-xl font-bold">{guide.meta.title}</h1>
        <p className="text-sm text-gray-400">{t.progressLabel(totals.done, totals.total, totals.percent)}</p>
        {saveFailed && <p className="text-sm text-missable">{t.saveFailed}</p>}
      </header>
      {guide.sections.map((section) => (
        <section key={section.id} className="mb-6">
          <h2 className="mb-2 font-semibold text-amber-accent">
            {guide.meta.sectionTerm} {section.order}: {section.title}
          </h2>
          <ul className="space-y-2">
            {section.cards.map((card) => (
              <li key={card.id}>
                <label className="flex min-h-11 items-center gap-3 rounded-lg bg-obsidian-800 p-3">
                  <input
                    type="checkbox"
                    className="size-5 accent-emerald-done"
                    checked={!!progress.cards[card.id]}
                    onChange={() => toggleCard(card.id)}
                  />
                  <span>{card.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm text-gray-500">{t.comingSoon}</p>
    </main>
  );
}
