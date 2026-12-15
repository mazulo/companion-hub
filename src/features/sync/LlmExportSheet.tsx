import { useMemo, useState } from "react";
import { exportGuideForLlm, type LlmExportMode } from "@/core/guide/llmExport.ts";
import { canNativeShare, copyText, downloadTextFile, markdownFilename, shareTextFile } from "@/core/io.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { cn } from "@/ui/cn.ts";
import { AlertIcon, CopyIcon, DownloadIcon, GuideIcon, UploadIcon } from "@/ui/icons.tsx";
import { Sheet } from "@/ui/Sheet.tsx";

type Props = { open: boolean; onClose: () => void };

const LARGE_KB = 30;

export function LlmExportSheet({ open, onClose }: Props) {
  const { t } = useLocale();
  const store = useProgressStore();
  const progress = useProgress((s) => s.data);
  const { guide } = store;

  const [mode, setMode] = useState<LlmExportMode>(() =>
    guide.meta.spoilerPolicy === "zero" ? "spoiler-safe" : "compact",
  );
  const [status, setStatus] = useState("");
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;

  const markdown = useMemo(() => exportGuideForLlm(guide, progress, { mode, origin }), [guide, progress, mode, origin]);
  const sizeKb = Math.max(1, Math.round(new Blob([markdown]).size / 1024));
  const isLarge = sizeKb >= LARGE_KB;
  const showSpoilerWarn = guide.meta.spoilerPolicy === "zero" && mode !== "spoiler-safe";
  const showShare = canNativeShare();

  const modes: Array<{ id: LlmExportMode; label: string; desc: string }> = [
    { id: "spoiler-safe", label: t.ai.modeSafe, desc: t.ai.modeSafeDesc },
    { id: "compact", label: t.ai.modeCompact, desc: t.ai.modeCompactDesc },
    { id: "full", label: t.ai.modeFull, desc: t.ai.modeFullDesc },
  ];

  const handleCopy = async () => {
    const ok = await copyText(markdown);
    setStatus(ok ? t.sync.copied : t.sync.copyFailed);
  };

  const handleDownload = () => {
    downloadTextFile(markdownFilename(`${store.key}-${mode}`), markdown, "text/markdown;charset=utf-8");
    setStatus("");
  };

  const handleShare = async () => {
    const outcome = await shareTextFile(markdownFilename(`${store.key}-${mode}`), markdown, guide.meta.title);
    if (outcome === "shared") setStatus(t.ai.shared);
    else if (outcome === "unsupported") setStatus(t.ai.shareFailed);
  };

  return (
    <Sheet open={open} onClose={onClose} labelledBy="llm-export-title">
      <div className="space-y-4 p-5" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="llm-export-title" className="flex items-center gap-2 text-lg font-bold">
            <GuideIcon className="size-5 text-accent" />
            {t.ai.title}
          </h2>
          <Button variant="ghost" onClick={onClose}>
            {t.close}
          </Button>
        </div>

        <p className="text-sm text-gray-400">{t.ai.hint}</p>

        <fieldset className="space-y-2">
          <legend className="sr-only">{t.ai.title}</legend>
          {modes.map((item) => {
            const active = mode === item.id;
            return (
              <label
                key={item.id}
                className={cn(
                  "block w-full cursor-pointer rounded-xl border p-3 text-left transition-colors focus-within:ring-2 focus-within:ring-accent",
                  active
                    ? "border-accent bg-accent/10 text-gray-100"
                    : "border-obsidian-700 bg-obsidian-800/70 text-gray-300 hover:bg-obsidian-800",
                )}
              >
                <input
                  type="radio"
                  name="llm-export-mode"
                  value={item.id}
                  checked={active}
                  onChange={() => {
                    setMode(item.id);
                    setStatus("");
                  }}
                  className="sr-only"
                />
                <span className="block text-sm font-semibold">{item.label}</span>
                <span className="mt-0.5 block text-xs text-gray-400">{item.desc}</span>
              </label>
            );
          })}
        </fieldset>

        <p className="text-xs text-gray-400">{t.ai.sizeLabel(sizeKb)}</p>

        {showSpoilerWarn && (
          <p className="flex items-start gap-2 rounded-lg bg-missable/10 p-3 text-xs text-missable">
            <AlertIcon className="mt-0.5 shrink-0" />
            <span>{t.ai.spoilerWarn}</span>
          </p>
        )}

        {isLarge && (
          <p className="flex items-start gap-2 rounded-lg border border-obsidian-700 bg-obsidian-800 p-3 text-xs text-gray-300">
            <AlertIcon className="mt-0.5 shrink-0 text-accent" />
            <span>{t.ai.largeWarn(sizeKb)}</span>
          </p>
        )}

        <div className="grid gap-2">
          {showShare && (
            <Button variant={isLarge ? "primary" : "secondary"} onClick={handleShare}>
              <UploadIcon />
              {t.ai.shareMarkdown}
            </Button>
          )}
          <Button variant={isLarge && !showShare ? "primary" : "secondary"} onClick={handleDownload}>
            <DownloadIcon />
            {t.ai.downloadMarkdown}
          </Button>
          <Button variant={isLarge ? "outline" : "primary"} onClick={handleCopy}>
            <CopyIcon />
            {t.ai.copyMarkdown}
          </Button>
        </div>

        <p className="min-h-5 text-sm text-emerald-done" aria-live="polite">
          {status}
        </p>
      </div>
    </Sheet>
  );
}
