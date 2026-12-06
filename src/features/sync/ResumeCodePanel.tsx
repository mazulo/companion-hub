import { useState } from "react";
import { decodeResumeCode } from "@/core/resume/code.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { SyncPanel } from "./SyncPanel.tsx";

export function ResumeCodePanel({ onApply }: { onApply: (rawCode: string) => void }) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!decodeResumeCode(text)) {
      setError(t.resume.pasteInvalid);
      return;
    }
    const raw = text;
    setText("");
    setError("");
    onApply(raw);
  };

  return (
    <SyncPanel title={t.resume.pasteHeading}>
      <p className="mb-2 text-sm text-gray-400">{t.resume.pasteHint}</p>
      <div className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          aria-label={t.resume.pasteHeading}
          placeholder="CH1_..."
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-obsidian-600 bg-obsidian-900 px-3 font-mono text-xs focus:border-accent focus:outline-none"
        />
        <Button variant="primary" onClick={submit} disabled={!text.trim()}>
          {t.resume.pasteButton}
        </Button>
      </div>
      {error && (
        <p className="mt-2 text-sm text-missable" aria-live="polite">
          {error}
        </p>
      )}
    </SyncPanel>
  );
}
