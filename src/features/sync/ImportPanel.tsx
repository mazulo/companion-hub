import { useState } from "react";
import { extractJson } from "@/core/extractJson.ts";
import { appStorage, type KeyValueStorage } from "@/core/progress/repository.ts";
import { applyImport } from "@/core/progress/transfer.ts";
import { guideMetas } from "@/data/games/index.ts";
import { useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { guideKey } from "@/types/guide.schema.ts";
import { type ExportFile, exportFileSchema } from "@/types/progress.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { SearchIcon, UploadIcon } from "@/ui/icons.tsx";
import { SyncPanel } from "./SyncPanel.tsx";

type Props = {
  storage?: KeyValueStorage;
  installedKeys?: readonly string[];
};

const parseExport = (value: unknown): ExportFile | null => exportFileSchema.safeParse(value).data ?? null;

export function ImportPanel({ storage = appStorage(), installedKeys }: Props) {
  const { t } = useLocale();
  const store = useProgressStore();
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ExportFile | null>(null);
  const [message, setMessage] = useState("");
  const known = new Set(installedKeys ?? guideMetas.map(guideKey));

  const check = (input: string) => {
    const file = extractJson(input, parseExport);
    setParsed(file);
    setMessage(file ? "" : t.sync.importInvalid);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const content = await file.text();
    setText(content);
    check(content);
  };

  const confirm = () => {
    if (!parsed) return;
    store.flush();
    const result = applyImport(parsed, known, storage);
    store.reload();
    setParsed(null);
    setText("");
    setMessage(t.sync.importDone(result.imported.length, result.skipped.length));
  };

  return (
    <SyncPanel title={t.sync.importHeading}>
      <p className="mb-2 text-sm text-gray-400">{t.sync.importHint}</p>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setParsed(null);
        }}
        rows={4}
        aria-label={t.sync.importHint}
        className="w-full rounded-lg border border-obsidian-600 bg-obsidian-900 p-2 font-mono text-xs focus:border-accent focus:outline-none"
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-obsidian-700 px-3 text-sm font-medium text-gray-100 transition-colors hover:bg-obsidian-600">
          <UploadIcon />
          {t.sync.importFile}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        <Button onClick={() => check(text)} disabled={!text.trim()}>
          <SearchIcon />
          {t.sync.importCheck}
        </Button>
      </div>

      {parsed && (
        <div className="mt-3 rounded-lg bg-obsidian-900 p-3 text-sm">
          <p className="mb-1 text-gray-300">{t.sync.importPreview(Object.keys(parsed.games).length)}</p>
          <ul className="mb-3 space-y-0.5">
            {Object.entries(parsed.games).map(([key, env]) => (
              <li key={key} className={known.has(key) ? "text-gray-200" : "text-gray-500"}>
                {key} · {env.updatedAt.slice(0, 10)}
                {!known.has(key) && ` (${t.sync.importUnknown})`}
              </li>
            ))}
          </ul>
          <Button variant="primary" className="w-full" onClick={confirm}>
            {t.sync.importConfirm}
          </Button>
        </div>
      )}
      <p className="mt-2 min-h-5 text-sm text-gray-300" aria-live="polite">
        {message}
      </p>
    </SyncPanel>
  );
}
