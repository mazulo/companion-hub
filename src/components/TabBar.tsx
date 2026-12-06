import type { Tab } from "@/core/routes.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";

export function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const { t } = useLocale();
  const tabs: Array<{ id: Tab; icon: string; label: string }> = [
    { id: "guide", icon: "📋", label: t.tabGuide },
    { id: "trackers", icon: "🎯", label: t.tabTrackers },
    { id: "atlas", icon: "🗺️", label: t.tabAtlas },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-obsidian-700 bg-obsidian-900/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-xl">
        {tabs.map((tab) => {
          const current = tab.id === active;
          return (
            <li key={tab.id} className="flex-1">
              <button
                type="button"
                className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs ${
                  current ? "text-accent" : "text-gray-400 hover:text-gray-200"
                }`}
                aria-current={current ? "page" : undefined}
                onClick={() => onChange(tab.id)}
              >
                <span aria-hidden className="text-lg leading-none">
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
