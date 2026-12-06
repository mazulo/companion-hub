import { useEffect, useRef, useState } from "react";
import { setUi } from "@/core/progress/actions.ts";
import { useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { SyncPanel } from "./SyncPanel.tsx";

export function ResetPanel() {
  const { t } = useLocale();
  const store = useProgressStore();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  return (
    <SyncPanel title={t.sync.resetHeading}>
      {!confirming ? (
        <Button
          variant="dangerOutline"
          className="w-full"
          onClick={() => {
            setConfirming(true);
            setDone(false);
          }}
        >
          {t.sync.resetButton}
        </Button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-missable">{t.sync.resetConfirm}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button ref={cancelRef} onClick={() => setConfirming(false)}>
              {t.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                store.reset();
                // Keep onboarded set so resetting progress does not re-show the first-open sheet.
                store.update((d) => setUi(d, { onboarded: true }));
                setConfirming(false);
                setDone(true);
              }}
            >
              {t.sync.resetYes}
            </Button>
          </div>
        </div>
      )}
      <p className="mt-2 min-h-5 text-sm text-gray-300" aria-live="polite">
        {done ? t.sync.resetDone : ""}
      </p>
    </SyncPanel>
  );
}
