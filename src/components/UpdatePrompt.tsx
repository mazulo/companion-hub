import { useRegisterSW } from "virtual:pwa-register/react";
import { useLocale } from "../i18n/LocaleProvider.tsx";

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
        <button
          type="button"
          className="min-h-11 rounded-lg bg-accent px-3 font-semibold text-obsidian-950"
          onClick={() => updateServiceWorker(true)}
        >
          {t.updateNow}
        </button>
      )}
      <button type="button" className="min-h-11 rounded-lg px-3 text-gray-300 hover:bg-obsidian-700" onClick={dismiss}>
        {t.dismiss}
      </button>
    </div>
  );
}
