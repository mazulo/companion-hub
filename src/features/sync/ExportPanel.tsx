import { useState } from "react";
import { buildSummary } from "@/core/guide/summary.ts";
import { copyText, downloadTextFile, exportFilename } from "@/core/io.ts";
import { appStorage, type KeyValueStorage } from "@/core/progress/repository.ts";
import { buildExport } from "@/core/progress/transfer.ts";
import { guideMetas } from "@/data/games/index.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { guideKey } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { cn } from "@/ui/cn.ts";
import { CopyIcon, DownloadIcon, GuideIcon } from "@/ui/icons.tsx";
import { SyncPanel } from "./SyncPanel.tsx";

type Props = {
  storage?: KeyValueStorage;
  installedKeys?: string[];
};

export function ExportPanel({ storage = appStorage(), installedKeys }: Props) {
  const { t } = useLocale();
  const store = useProgressStore();
  const progress = useProgress((s) => s.data);
  const [scope, setScope] = useState<"current" | "all">("current");
  const [status, setStatus] = useState("");

  const serialize = () => {
    store.flush();
    const keys = scope === "current" ? [store.key] : (installedKeys ?? guideMetas.map(guideKey));
    return JSON.stringify(buildExport(keys, storage), null, 2);
  };

  const copy = async (text: string) => {
    const ok = await copyText(text);
    setStatus(ok ? t.sync.copied : t.sync.copyFailed);
  };

  const download = () => {
    downloadTextFile(exportFilename(scope === "current" ? store.key : "all"), serialize());
  };

  return (
    <SyncPanel title={t.sync.exportHeading}>
      <div className="mb-3 flex gap-2">
        {(["current", "all"] as const).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={scope === value}
            onClick={() => setScope(value)}
            className={cn(
              "min-h-9 flex-1 cursor-pointer rounded-full border px-3 text-sm transition-colors",
              scope === value ? "border-accent bg-accent/15 text-accent" : "border-obsidian-600 text-gray-300",
            )}
          >
            {value === "current" ? t.sync.exportScopeCurrent : t.sync.exportScopeAll}
          </button>
        ))}
      </div>
      <div className="grid gap-2">
        <Button onClick={() => copy(serialize())}>
          <CopyIcon />
          {t.sync.copyJson}
        </Button>
        <Button onClick={download}>
          <DownloadIcon />
          {t.sync.downloadJson}
        </Button>
        <Button onClick={() => copy(`${buildSummary(store.guide, progress, t)}\n\n${serialize()}`)}>
          <GuideIcon />
          {t.sync.copySummary}
        </Button>
      </div>
      <p className="mt-2 min-h-5 text-sm text-emerald-done" aria-live="polite">
        {status}
      </p>
    </SyncPanel>
  );
}
