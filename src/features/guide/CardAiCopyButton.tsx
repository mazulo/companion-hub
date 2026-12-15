import { useEffect, useRef, useState } from "react";
import { copyText } from "@/core/io.ts";
import { useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { cn } from "@/ui/cn.ts";
import { CopyIcon } from "@/ui/icons.tsx";

type Exporter = typeof import("@/core/guide/llmExport.ts")["exportCardForLlm"];
let cachedExporter: Exporter | null = null;
let loadingExporter: Promise<Exporter> | null = null;

function loadExporter(): Promise<Exporter> {
  if (!loadingExporter) {
    loadingExporter = import("@/core/guide/llmExport.ts").then((m) => {
      cachedExporter = m.exportCardForLlm;
      return m.exportCardForLlm;
    });
  }
  return loadingExporter;
}

type Props = {
  cardId: string;
  preload: boolean;
  iconOnly?: boolean;
  className?: string | undefined;
};

/** Preloads the lazy LLM formatter on drawer/sheet open so iOS Safari clipboard runs synchronously on tap. */
export function CardAiCopyButton({ cardId, preload, iconOnly = false, className }: Props) {
  const { t } = useLocale();
  const store = useProgressStore();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (preload && !cachedExporter) void loadExporter();
  }, [preload]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : undefined;
    const exporter = cachedExporter ?? (await loadExporter());
    const md = exporter(store.guide, store.getSnapshot().data, cardId, { origin });
    if (!md) return;
    const ok = await copyText(md);
    if (!ok) return;
    setCopied(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  if (iconOnly) {
    return (
      <Button
        variant="ghost"
        size="icon"
        onClick={handleCopy}
        aria-label={copied ? t.ai.cardCopied : t.ai.copyCard}
        title={copied ? t.ai.cardCopied : t.ai.copyCard}
        className={cn(copied && "text-emerald-done", className)}
      >
        <CopyIcon />
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={handleCopy}
      className={cn(copied ? "border-emerald-done/50 text-emerald-done" : "text-gray-200", className)}
    >
      <CopyIcon />
      {copied ? t.ai.cardCopied : t.ai.copyCard}
    </Button>
  );
}
