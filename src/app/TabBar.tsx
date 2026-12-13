import type { ComponentType } from "react";
import type { Tab } from "@/core/routes.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { cn } from "@/ui/cn.ts";
import { GuideIcon, type IconProps, MapIcon, TargetIcon } from "@/ui/icons.tsx";

export function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const { t } = useLocale();
  const tabs: Array<{ id: Tab; Icon: ComponentType<IconProps>; label: string }> = [
    { id: "guide", Icon: GuideIcon, label: t.tabGuide },
    { id: "trackers", Icon: TargetIcon, label: t.tabTrackers },
    { id: "atlas", Icon: MapIcon, label: t.tabAtlas },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-obsidian-700 bg-obsidian-900/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-xl">
        {tabs.map(({ id, Icon, label }) => {
          const current = id === active;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                className={cn(
                  "flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-1 text-xs transition-colors",
                  current ? "text-accent" : "text-gray-400 hover:text-gray-200",
                )}
                aria-current={current ? "page" : undefined}
                onClick={() => onChange(id)}
              >
                <Icon className="size-5" />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
