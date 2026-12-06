import { useEffect, useState } from "react";
import type { Route, Tab } from "@/core/routes.ts";
import { loadGuide } from "../data/games/index.ts";
import { useGameProgress } from "../hooks/useGameProgress.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import { accentStyle } from "../lib/theme.ts";
import type { Guide } from "../types/guide.schema.ts";
import { AppHeader } from "./AppHeader.tsx";
import { AtlasTab } from "./AtlasTab.tsx";
import { GuideTab } from "./GuideTab.tsx";
import { SyncJsonModal } from "./SyncJsonModal.tsx";
import { TabBar } from "./TabBar.tsx";
import { TrackersTab } from "./TrackersTab.tsx";

type GameRoute = Extract<Route, { name: "game" }>;
type Props = { route: GameRoute; navigate: (route: Route) => void };

export function GameView({ route, navigate }: Props) {
  const { t } = useLocale();
  const [state, setState] = useState<{ key: string; guide?: Guide; failed?: boolean }>({ key: route.key });

  useEffect(() => {
    let cancelled = false;
    setState({ key: route.key });
    loadGuide(route.key)
      .then((guide) => !cancelled && setState({ key: route.key, guide }))
      .catch(() => !cancelled && setState({ key: route.key, failed: true }));
    return () => {
      cancelled = true;
    };
  }, [route.key]);

  if (state.failed) {
    return (
      <main className="mx-auto max-w-xl p-6 text-center">
        <p className="text-missable">{t.loadFailed}</p>
        <button
          type="button"
          className="mt-4 min-h-11 rounded-lg bg-obsidian-800 px-4 text-accent"
          onClick={() => navigate({ name: "home" })}
        >
          {t.backToList}
        </button>
      </main>
    );
  }
  if (!state.guide || state.key !== route.key) {
    return <p className="p-6 text-center text-gray-400">{t.loading}</p>;
  }
  return <LoadedGame guide={state.guide} route={route} navigate={navigate} />;
}

function LoadedGame({ guide, route, navigate }: Props & { guide: Guide }) {
  const { t } = useLocale();
  const game = useGameProgress(guide);
  const [syncOpen, setSyncOpen] = useState(false);
  const go = (tab: Tab, extra: Partial<GameRoute> = {}) => navigate({ name: "game", key: route.key, tab, ...extra });

  // A tab switch starts at the top. Deep links handle their own scrolling.
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll to top on every tab or deep link change.
  useEffect(() => {
    if (!route.card && !route.area) window.scrollTo(0, 0);
  }, [route.tab, route.card, route.area]);

  useEffect(() => {
    document.title = `${guide.meta.title} · ${t.appName}`;
    return () => {
      document.title = t.appName;
    };
  }, [guide.meta.title, t.appName]);

  return (
    <div className="mx-auto min-h-dvh max-w-xl" style={accentStyle(guide.meta)}>
      <AppHeader
        meta={guide.meta}
        totals={game.totals}
        saveFailed={game.saveFailed}
        onSwitchGame={() => navigate({ name: "home" })}
        onOpenSync={() => setSyncOpen(true)}
      />
      {route.tab === "guide" && (
        <GuideTab
          key={route.card ?? "guide"}
          guide={guide}
          game={game}
          focusCardId={route.card}
          onOpenMap={(areaId) => go("atlas", { area: areaId })}
        />
      )}
      {route.tab === "trackers" && (
        <TrackersTab guide={guide} game={game} onGoToCard={(cardId) => go("guide", { card: cardId })} />
      )}
      {route.tab === "atlas" && <AtlasTab key={route.area ?? "atlas"} guide={guide} focusAreaId={route.area} />}
      <TabBar active={route.tab} onChange={(tab) => go(tab)} />
      <SyncJsonModal guide={guide} game={game} open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
}
