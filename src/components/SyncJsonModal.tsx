import { type ReactNode, useEffect, useRef, useState } from "react";
import { extractJson } from "@/core/extractJson.ts";
import { buildSummary } from "@/core/guide/summary.ts";
import { appStorage } from "@/core/progress/repository.ts";
import { applyImport, buildExport } from "@/core/progress/transfer.ts";
import { guideMetas } from "../data/games/index.ts";
import type { GameProgress } from "../hooks/useGameProgress.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import { type Guide, guideKey } from "../types/guide.schema.ts";
import { type ExportFile, exportFileSchema } from "../types/progress.schema.ts";

type Props = { guide: Guide; game: GameProgress; open: boolean; onClose: () => void };

const allKeys = () => guideMetas.map(guideKey);

function parseExport(value: unknown): ExportFile | null {
  const result = exportFileSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function SyncJsonModal({ guide, game, open, onClose }: Props) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click only; Esc already closes the dialog.
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-obsidian-700 bg-obsidian-900 p-0 text-gray-100 backdrop:bg-black/70 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {open && (
        <div className="space-y-5 p-5" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">⇄ {t.syncTitle}</h2>
            <button
              type="button"
              className="min-h-11 rounded-lg px-3 text-accent hover:bg-obsidian-800"
              onClick={onClose}
            >
              {t.close}
            </button>
          </div>
          <ExportSection guide={guide} game={game} />
          <ImportSection game={game} />
          <ResetSection game={game} />
        </div>
      )}
    </dialog>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-obsidian-700 bg-obsidian-800 p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">{title}</h3>
      {children}
    </section>
  );
}

const buttonClass = "min-h-11 rounded-lg bg-obsidian-700 px-3 text-sm font-medium hover:bg-obsidian-600";

function ExportSection({ guide, game }: { guide: Guide; game: GameProgress }) {
  const { t } = useLocale();
  const [scope, setScope] = useState<"current" | "all">("current");
  const [status, setStatus] = useState("");

  const json = () => {
    game.flush();
    const keys = scope === "current" ? [game.key] : allKeys();
    return JSON.stringify(buildExport(keys, appStorage()), null, 2);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(t.copied);
    } catch {
      setStatus(t.copyFailed);
    }
  };

  const download = () => {
    const blob = new Blob([json()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `companion-hub-${scope === "current" ? game.key : "all"}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Block title={t.exportHeading}>
      <div className="mb-3 flex gap-2">
        {(["current", "all"] as const).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={scope === value}
            onClick={() => setScope(value)}
            className={`min-h-9 flex-1 rounded-full border px-3 text-sm ${
              scope === value ? "border-accent bg-accent/15 text-accent" : "border-obsidian-600 text-gray-300"
            }`}
          >
            {value === "current" ? t.exportScopeCurrent : t.exportScopeAll}
          </button>
        ))}
      </div>
      <div className="grid gap-2">
        <button type="button" className={buttonClass} onClick={() => copy(json())}>
          📋 {t.copyJson}
        </button>
        <button type="button" className={buttonClass} onClick={download}>
          ⬇️ {t.downloadJson}
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => copy(`${buildSummary(guide, game.progress, t)}\n\n${json()}`)}
        >
          📝 {t.copySummary}
        </button>
      </div>
      <p className="mt-2 min-h-5 text-sm text-emerald-done" aria-live="polite">
        {status}
      </p>
    </Block>
  );
}

function ImportSection({ game }: { game: GameProgress }) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ExportFile | null>(null);
  const [message, setMessage] = useState("");
  const known = new Set(allKeys());

  const check = (input: string) => {
    const file = extractJson(input, parseExport);
    setParsed(file);
    setMessage(file ? "" : t.importInvalid);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    setText(content);
    check(content);
  };

  const confirm = () => {
    if (!parsed) return;
    game.flush();
    const result = applyImport(parsed, known, appStorage());
    game.reload();
    setParsed(null);
    setText("");
    setMessage(t.importDone(result.imported.length, result.skipped.length));
  };

  return (
    <Block title={t.importHeading}>
      <p className="mb-2 text-sm text-gray-400">{t.importHint}</p>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setParsed(null);
        }}
        rows={4}
        aria-label={t.importHint}
        className="w-full rounded-lg border border-obsidian-600 bg-obsidian-900 p-2 font-mono text-xs focus:border-accent focus:outline-none"
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className={`${buttonClass} flex cursor-pointer items-center justify-center`}>
          📂 {t.importFile}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        <button type="button" className={buttonClass} onClick={() => check(text)} disabled={!text.trim()}>
          🔍 {t.importCheck}
        </button>
      </div>

      {parsed && (
        <div className="mt-3 rounded-lg bg-obsidian-900 p-3 text-sm">
          <p className="mb-1 text-gray-300">{t.importPreview(Object.keys(parsed.games).length)}</p>
          <ul className="mb-3 space-y-0.5">
            {Object.entries(parsed.games).map(([key, env]) => (
              <li key={key} className={known.has(key) ? "text-gray-200" : "text-gray-500"}>
                {key} · {env.updatedAt.slice(0, 10)}
                {!known.has(key) && ` (${t.importUnknown})`}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="min-h-11 w-full rounded-lg bg-accent font-semibold text-obsidian-950"
            onClick={confirm}
          >
            {t.importConfirm}
          </button>
        </div>
      )}
      <p className="mt-2 min-h-5 text-sm text-gray-300" aria-live="polite">
        {message}
      </p>
    </Block>
  );
}

function ResetSection({ game }: { game: GameProgress }) {
  const { t } = useLocale();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <Block title={t.resetHeading}>
      {!confirming ? (
        <button
          type="button"
          className="min-h-11 w-full rounded-lg border border-missable/50 text-sm text-missable hover:bg-missable/10"
          onClick={() => {
            setConfirming(true);
            setDone(false);
          }}
        >
          {t.resetButton}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-missable">{t.resetConfirm}</p>
          <div className="grid grid-cols-2 gap-2">
            {/* biome-ignore lint/a11y/noAutofocus: the safe choice gets focus in a destructive confirm. */}
            <button type="button" className={buttonClass} onClick={() => setConfirming(false)} autoFocus>
              {t.cancel}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg bg-missable text-sm font-semibold text-obsidian-950"
              onClick={() => {
                game.reset();
                setConfirming(false);
                setDone(true);
              }}
            >
              {t.resetYes}
            </button>
          </div>
        </div>
      )}
      <p className="mt-2 min-h-5 text-sm text-gray-300" aria-live="polite">
        {done ? t.resetDone : ""}
      </p>
    </Block>
  );
}
