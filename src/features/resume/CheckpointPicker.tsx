import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Checkpoint } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { AlertIcon } from "@/ui/icons.tsx";

type Props = {
  checkpoints: readonly Checkpoint[];
  outOfDate: boolean;
  onSelect: (checkpoint: Checkpoint) => void;
  onSkip: () => void;
};

export function CheckpointPicker({ checkpoints, outOfDate, onSelect, onSkip }: Props) {
  const { t } = useLocale();

  return (
    <div className="space-y-4">
      <div>
        <h2 id="resume-sheet-title" className="text-lg font-bold">
          {t.resume.pickTitle}
        </h2>
        <p className="mt-1 text-sm text-gray-400">{t.resume.pickHint}</p>
      </div>

      {outOfDate && (
        <p className="flex items-start gap-2 rounded-xl border border-missable/40 bg-missable/10 p-3 text-sm text-missable">
          <AlertIcon className="mt-0.5 shrink-0" />
          <span>{t.resume.outOfDate}</span>
        </p>
      )}

      <ul className="space-y-2">
        {checkpoints.map((cp) => (
          <li key={cp.id}>
            <button
              type="button"
              onClick={() => onSelect(cp)}
              className="min-h-11 w-full cursor-pointer rounded-2xl border border-obsidian-700 bg-obsidian-800 px-4 py-3 text-left transition-colors hover:border-accent hover:bg-obsidian-700"
            >
              <span className="block font-semibold text-gray-100">{cp.title}</span>
              {cp.hint && <span className="mt-0.5 block text-xs text-gray-400">{cp.hint}</span>}
            </button>
          </li>
        ))}
      </ul>

      <Button variant="ghost" className="w-full" onClick={onSkip}>
        {t.resume.startFresh}
      </Button>
    </div>
  );
}
