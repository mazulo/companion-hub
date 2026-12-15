import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { hasAnyProgress } from "@/core/resume/plan.ts";
import type { Route, Tab } from "@/core/routes.ts";
import { GuideTab } from "@/features/guide/GuideTab.tsx";
import { ProgressStoreProvider, useProgress } from "@/hooks/ProgressStoreContext.tsx";
import { LocaleOverride, useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Guide } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { AppHeader } from "./AppHeader.tsx";
import { TabBar } from "./TabBar.tsx";
import { accentStyle } from "./theme.ts";
import { useGuide } from "./useGuide.ts";

const AtlasTab = lazy(() => import("@/features/atlas/AtlasTab.tsx").then((m) => ({ default: m.AtlasTab })));
const TrackersTab = lazy(() => import("@/features/trackers/TrackersTab.tsx").then((m) => ({ default: m.TrackersTab })));
const SyncDialog = lazy(() => import("@/features/sync/SyncDialog.tsx").then((m) => ({ default: m.SyncDialog })));
const LlmExportSheet = lazy(() =>
  import("@/features/sync/LlmExportSheet.tsx").then((m) => ({ default: m.LlmExportSheet })),
);
const ResumeSheet = lazy(() => import("@/features/resume/ResumeSheet.tsx").then((m) => ({ default: m.ResumeSheet })));

type GameRoute = Extract<Route, { name: "game" }>;
type Props = { route: GameRoute; navigate: (route: Route, options?: { replace?: boolean }) => void };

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
    <LocaleOverride language={loaded.guide.meta.language}>
      <ProgressStoreProvider guide={loaded.guide}>
        <LoadedGame guide={loaded.guide} route={route} navigate={navigate} />
      </ProgressStoreProvider>
    </LocaleOverride>
  );
}

function LoadedGame({ guide, route, navigate }: Props & { guide: Guide }) {
  const { t } = useLocale();
  const onboarded = useProgress((s) => s.data.ui.onboarded);
  const hasProgress = useProgress((s) => hasAnyProgress(s.data));
  const [syncOpen, setSyncOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [pastedCode, setPastedCode] = useState<string | undefined>(undefined);
  const previousTab = useRef(route.tab);
  const go = (tab: Tab, extra: Partial<GameRoute> = {}) => navigate({ name: "game", key: route.key, tab, ...extra });

  const activeCode = pastedCode ?? route.resume;
  const showFirstOpen =
    !activeCode && !route.card && !route.area && guide.checkpoints.length > 0 && !onboarded && !hasProgress;
  const resumeOpen = Boolean(activeCode) || showFirstOpen;

  const closeResume = () => {
    setPastedCode(undefined);
    if (route.resume) navigate({ name: "game", key: route.key, tab: route.tab }, { replace: true });
  };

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
    <div className="min-h-dvh" style={accentStyle(guide.meta)}>
      <AppHeader
        activeTab={route.tab}
        onChangeTab={(tab) => go(tab)}
        onSwitchGame={() => navigate({ name: "home" })}
        onOpenSync={() => setSyncOpen(true)}
        onOpenAiExport={() => setAiOpen(true)}
      />
      <div className="mx-auto max-w-xl lg:max-w-7xl">
        {route.tab === "guide" && (
          <GuideTab
            key={route.card ?? "guide"}
            focusCardId={route.card}
            onOpenMap={(areaId) => go("atlas", { area: areaId })}
          />
        )}
        {route.tab === "trackers" && (
          <Suspense fallback={null}>
            <TrackersTab onGoToCard={(cardId) => go("guide", { card: cardId })} />
          </Suspense>
        )}
        {route.tab === "atlas" && (
          <Suspense fallback={null}>
            <AtlasTab key={route.area ?? "atlas"} guide={guide} focusAreaId={route.area} />
          </Suspense>
        )}
      </div>
      <TabBar active={route.tab} onChange={(tab) => go(tab)} />
      {syncOpen && (
        <Suspense fallback={null}>
          <SyncDialog
            open={syncOpen}
            onClose={() => setSyncOpen(false)}
            onResumeCode={(code) => {
              setSyncOpen(false);
              setPastedCode(code);
            }}
          />
        </Suspense>
      )}
      {aiOpen && (
        <Suspense fallback={null}>
          <LlmExportSheet open={aiOpen} onClose={() => setAiOpen(false)} />
        </Suspense>
      )}
      {resumeOpen && (
        <Suspense fallback={null}>
          <ResumeSheet
            open={resumeOpen}
            initialMode={activeCode ? "pick" : "welcome"}
            initialCode={activeCode}
            onClose={closeResume}
          />
        </Suspense>
      )}
    </div>
  );
}
