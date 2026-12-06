import { guidesBySlug } from "../data/games/index.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import { LOCALES, type Locale } from "../i18n/strings.ts";
import { guideKey } from "../types/guide.schema.ts";

export function GameSelector({ onOpen }: { onOpen: (key: string) => void }) {
  const { t, locale, setLocale } = useLocale();
  const games = [...guidesBySlug()];

  return (
    <main className="mx-auto max-w-xl px-4 pb-10 pt-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-500">{t.appName}</p>
          <h1 className="text-2xl font-bold text-accent">{t.chooseGame}</h1>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-400">
          <span>{t.uiLanguage}</span>
          <select
            className="min-h-11 rounded-lg bg-obsidian-800 px-2"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
          >
            {LOCALES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      </div>

      {games.length === 0 && <p className="text-gray-400">{t.noGames}</p>}

      <ul className="space-y-3">
        {games.map(([slug, metas]) => {
          const first = metas[0]!;
          return (
            <li key={slug} className="rounded-2xl border border-obsidian-700 bg-obsidian-800 p-4">
              <p className="font-semibold">
                {first.title}
                {first.isDemo && (
                  <span className="ml-2 rounded bg-obsidian-600 px-2 py-0.5 align-middle text-xs text-gray-300">
                    {t.demoBadge}
                  </span>
                )}
              </p>
              {first.subtitle && <p className="mt-0.5 text-sm text-gray-400">{first.subtitle}</p>}
              <p className="mt-3 text-xs text-gray-500">{t.guideLanguage}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {metas.map((m) => (
                  <button
                    type="button"
                    key={m.language}
                    className="min-h-11 rounded-lg bg-obsidian-700 px-4 font-medium hover:bg-obsidian-600"
                    onClick={() => onOpen(guideKey(m))}
                  >
                    {m.language}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
