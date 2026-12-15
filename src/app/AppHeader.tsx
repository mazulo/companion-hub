import { type ComponentType, useLayoutEffect, useMemo, useRef } from "react";
import { cardTotals } from "@/core/guide/summary.ts";
import type { Tab } from "@/core/routes.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { cn } from "@/ui/cn.ts";
import { ArrowLeftIcon, GuideIcon, type IconProps, MapIcon, SyncIcon, TargetIcon } from "@/ui/icons.tsx";

type Props = {
  activeTab: Tab;
  onChangeTab: (tab: Tab) => void;
  onSwitchGame: () => void;
  onOpenSync: () => void;
  onOpenAiExport: () => void;
};

export function AppHeader({ activeTab, onChangeTab, onSwitchGame, onOpenSync, onOpenAiExport }: Props) {
  const { t } = useLocale();
  const { guide } = useProgressStore();
  const data = useProgress((s) => s.data);
  const saveFailed = useProgress((s) => s.saveFailed);
  const totals = useMemo(() => cardTotals(guide, data), [guide, data]);
  const ref = useRef<HTMLElement>(null);

  const tabs: Array<{ id: Tab; Icon: ComponentType<IconProps>; label: string }> = [
    { id: "guide", Icon: GuideIcon, label: t.tabGuide },
    { id: "trackers", Icon: TargetIcon, label: t.tabTrackers },
    { id: "atlas", Icon: MapIcon, label: t.tabAtlas },
  ];

  // Publish the header height so sticky toolbars and scroll targets can sit right below it.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const publish = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <header ref={ref} className="sticky top-0 z-30 border-b border-obsidian-700 bg-obsidian-900/95 backdrop-blur">
      <div className="mx-auto max-w-xl px-4 pb-3 pt-2 lg:max-w-7xl lg:px-6 lg:py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:flex-nowrap">
          <Button variant="ghost" className="order-1 -ml-2 shrink-0 px-2" onClick={onSwitchGame}>
            <ArrowLeftIcon />
            {t.switchGame}
          </Button>

          <h1 className="order-3 w-full truncate text-lg font-bold leading-tight lg:order-2 lg:w-auto lg:min-w-0 lg:shrink">
            {guide.meta.title}
          </h1>

          <nav className="order-3 hidden shrink-0 items-center gap-1 rounded-xl border border-obsidian-700 bg-obsidian-800/80 p-1 lg:mx-auto lg:flex">
            {tabs.map(({ id, Icon, label }) => {
              const current = id === activeTab;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
                    current ? "bg-accent text-obsidian-950" : "text-gray-300 hover:bg-obsidian-700 hover:text-gray-100",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="order-4 flex w-full items-center gap-3 lg:w-auto lg:shrink-0">
            <div
              className="h-2 flex-1 overflow-hidden rounded-full bg-obsidian-700 lg:w-28 lg:flex-none xl:w-36"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totals.total}
              aria-valuenow={totals.done}
              aria-label={t.progressLabel(totals.done, totals.total, totals.percent)}
            >
              <div className="h-full bg-emerald-done transition-all" style={{ width: `${totals.percent}%` }} />
            </div>
            <span className="shrink-0 text-xs tabular-nums text-gray-400">
              {t.progressLabel(totals.done, totals.total, totals.percent)}
            </span>
          </div>

          <div className="order-2 flex shrink-0 items-center gap-2 lg:order-5">
            <span className="text-xs text-gray-500">{guide.meta.language}</span>
            <Button variant="outline" onClick={onOpenAiExport} aria-label={t.ai.headerLabel}>
              <GuideIcon className="text-accent" />
              {t.ai.headerButton}
            </Button>
            <Button variant="outline" onClick={onOpenSync}>
              <SyncIcon />
              {t.syncJson}
            </Button>
          </div>
        </div>
        {saveFailed && <p className="mt-1 text-xs text-missable">{t.saveFailed}</p>}
      </div>
    </header>
  );
}
