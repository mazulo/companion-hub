import { useLayoutEffect, useMemo, useRef } from "react";
import { cardTotals } from "@/core/guide/summary.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { ArrowLeftIcon, SyncIcon } from "@/ui/icons.tsx";

type Props = {
  onSwitchGame: () => void;
  onOpenSync: () => void;
};

export function AppHeader({ onSwitchGame, onOpenSync }: Props) {
  const { t } = useLocale();
  const { guide } = useProgressStore();
  const data = useProgress((s) => s.data);
  const saveFailed = useProgress((s) => s.saveFailed);
  const totals = useMemo(() => cardTotals(guide, data), [guide, data]);
  const ref = useRef<HTMLElement>(null);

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
    <header
      ref={ref}
      className="sticky top-0 z-30 border-b border-obsidian-700 bg-obsidian-900/95 px-4 pb-3 pt-2 backdrop-blur"
    >
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" className="-ml-2 px-2" onClick={onSwitchGame}>
          <ArrowLeftIcon />
          {t.switchGame}
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">{guide.meta.language}</span>
          <Button variant="outline" onClick={onOpenSync}>
            <SyncIcon />
            {t.syncJson}
          </Button>
        </div>
      </div>
      <h1 className="truncate text-lg font-bold leading-tight">{guide.meta.title}</h1>
      <div className="mt-2 flex items-center gap-3">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-obsidian-700"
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
      {saveFailed && <p className="mt-1 text-xs text-missable">{t.saveFailed}</p>}
    </header>
  );
}
