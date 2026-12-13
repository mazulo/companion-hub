import { guidesBySlug } from "@/data/games/index.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { LOCALES, type Locale } from "@/i18n/strings.ts";
import { guideKey } from "@/types/guide.schema.ts";
import { Badge } from "@/ui/Badge.tsx";
import { Button } from "@/ui/Button.tsx";
import { Card } from "@/ui/Card.tsx";

export function GameSelector({ onOpen }: { onOpen: (key: string) => void }) {
  const { t, locale, setLocale } = useLocale();
  const games = [...guidesBySlug()];

  return (
    <main className="mx-auto max-w-xl px-4 pb-10 pt-6 md:max-w-3xl lg:max-w-5xl lg:px-6">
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

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {games.map(([slug, metas]) => {
          const first = metas[0]!;
          return (
            <Card as="li" key={slug} className="flex flex-col p-4">
              <p className="font-semibold">
                {first.title}
                {first.isDemo && (
                  <Badge tone="muted" className="ml-2 px-2 align-middle">
                    {t.demoBadge}
                  </Badge>
                )}
              </p>
              {first.subtitle && <p className="mt-0.5 text-sm text-gray-400">{first.subtitle}</p>}
              <div className="mt-auto pt-3">
                <p className="text-xs text-gray-500">{t.guideLanguage}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {metas.map((m) => (
                    <Button key={m.language} variant="secondary" className="px-4" onClick={() => onOpen(guideKey(m))}>
                      {m.language}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>
          );
        })}
      </ul>
    </main>
  );
}
