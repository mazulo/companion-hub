import { useEffect, useRef, useState } from "react";
import { AtlasTab } from "@/components/AtlasTab.tsx";
import { GuideTab } from "@/components/GuideTab.tsx";
import { SyncJsonModal } from "@/components/SyncJsonModal.tsx";
import { TrackersTab } from "@/components/TrackersTab.tsx";
import type { Route, Tab } from "@/core/routes.ts";
import { useGameProgress } from "@/hooks/useGameProgress.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Guide } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { AppHeader } from "./AppHeader.tsx";
import { ProgressStoreProvider } from "./ProgressStoreContext.tsx";
import { TabBar } from "./TabBar.tsx";
import { accentStyle } from "./theme.ts";
import { useGuide } from "./useGuide.ts";

type GameRoute = Extract<Route, { name: "game" }>;
type Props = { route: GameRoute; navigate: (route: Route) => void };

export function GameView({ route, navigate }: Props) {
  const { t } = useLocale();
  const loaded = useGuide(route.key);

  if (loaded.status === "error") {
    return (
      <main className="mx-auto max-w-xl p-6 text-center">
        <p className="text-missable">{t.loadFailed}</p>
        <Button variant="secondary" className="mt-4 px-4 text-accent" onClick={() => navigate({ name: "home" })}>
          {t.backToList}
        </Button>
      </main>
    );
  }
  if (loaded.status === "loading") {
    return <p className="p-6 text-center text-gray-400">{t.loading}</p>;
  }
  return (
    <ProgressStoreProvider guide={loaded.guide}>
      <LoadedGame guide={loaded.guide} route={route} navigate={navigate} />
    </ProgressStoreProvider>
  );
}

function LoadedGame({ guide, route, navigate }: Props & { guide: Guide }) {
  const { t } = useLocale();
  const game = useGameProgress(guide);
  const [syncOpen, setSyncOpen] = useState(false);
  const previousTab = useRef(route.tab);
  const go = (tab: Tab, extra: Partial<GameRoute> = {}) => navigate({ name: "game", key: route.key, tab, ...extra });

  // A tab switch starts at the top. Deep links handle their own scrolling.
  useEffect(() => {
    if (previousTab.current === route.tab) return;
    previousTab.current = route.tab;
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
      <AppHeader onSwitchGame={() => navigate({ name: "home" })} onOpenSync={() => setSyncOpen(true)} />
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
