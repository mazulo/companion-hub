import { useRegisterSW } from "virtual:pwa-register/react";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";

/** Registers the service worker and asks before swapping to a new version mid-session. */
export function UpdatePrompt() {
  const { t } = useLocale();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh && !offlineReady) return null;

  const dismiss = () => {
    setNeedRefresh(false);
    setOfflineReady(false);
  };

  return (
    <div
      role="status"
      className="fixed inset-x-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-obsidian-600 bg-obsidian-800 p-3 text-sm shadow-xl"
      style={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
    >
      <p className="flex-1">{needRefresh ? t.updateReady : t.offlineReady}</p>
      {needRefresh && (
        <Button variant="primary" onClick={() => updateServiceWorker(true)}>
          {t.updateNow}
        </Button>
      )}
      <Button variant="ghost" className="text-gray-300 hover:bg-obsidian-700" onClick={dismiss}>
        {t.dismiss}
      </Button>
    </div>
  );
}
