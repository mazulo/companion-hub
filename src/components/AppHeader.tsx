import { useLayoutEffect, useRef } from "react";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import type { GuideMeta } from "../types/guide.schema.ts";

type Props = {
  meta: GuideMeta;
  totals: { done: number; total: number; percent: number };
  saveFailed: boolean;
  onSwitchGame: () => void;
  onOpenSync: () => void;
};

export function AppHeader({ meta, totals, saveFailed, onSwitchGame, onOpenSync }: Props) {
  const { t } = useLocale();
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
        <button
          type="button"
          className="-ml-2 min-h-11 rounded-lg px-2 text-sm text-accent hover:bg-obsidian-800"
          onClick={onSwitchGame}
        >
          ← {t.switchGame}
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">{meta.language}</span>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-obsidian-600 px-3 text-sm hover:bg-obsidian-800"
            onClick={onOpenSync}
          >
            ⇄ {t.syncJson}
          </button>
        </div>
      </div>
      <h1 className="truncate text-lg font-bold leading-tight">{meta.title}</h1>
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
