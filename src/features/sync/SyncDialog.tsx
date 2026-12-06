import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { SyncIcon } from "@/ui/icons.tsx";
import { Sheet } from "@/ui/Sheet.tsx";
import { ExportPanel } from "./ExportPanel.tsx";
import { ImportPanel } from "./ImportPanel.tsx";
import { ResetPanel } from "./ResetPanel.tsx";
import { ResumeCodePanel } from "./ResumeCodePanel.tsx";

type Props = { open: boolean; onClose: () => void; onResumeCode?: ((rawCode: string) => void) | undefined };

export function SyncDialog({ open, onClose, onResumeCode }: Props) {
  const { t } = useLocale();

  return (
    <Sheet open={open} onClose={onClose} labelledBy="sync-dialog-title">
      <div className="space-y-5 p-5" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center justify-between">
          <h2 id="sync-dialog-title" className="flex items-center gap-2 text-lg font-bold">
            <SyncIcon className="size-5 text-accent" />
            {t.sync.title}
          </h2>
          <Button variant="ghost" onClick={onClose}>
            {t.close}
          </Button>
        </div>
        {onResumeCode && <ResumeCodePanel onApply={onResumeCode} />}
        <ExportPanel />
        <ImportPanel />
        <ResetPanel />
      </div>
    </Sheet>
  );
}
