import type { ReactNode } from "react";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { cn } from "@/ui/cn.ts";
import { AlertIcon } from "@/ui/icons.tsx";

type Props = {
  query: string;
  hideCompleted: boolean;
  onlyMissables: boolean;
  onQueryChange: (value: string) => void;
  onHideCompletedChange: (value: boolean) => void;
  onOnlyMissablesChange: (value: boolean) => void;
};

export function GuideFilters({
  query,
  hideCompleted,
  onlyMissables,
  onQueryChange,
  onHideCompletedChange,
  onOnlyMissablesChange,
}: Props) {
  const { t } = useLocale();

  return (
    <div className="space-y-3 px-4 pt-3 lg:order-2 lg:px-0 lg:pt-0">
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={t.guide.searchPlaceholder}
        aria-label={t.guide.searchPlaceholder}
        className="min-h-11 w-full rounded-xl border border-obsidian-700 bg-obsidian-800 px-3 text-base placeholder:text-gray-500 focus:border-accent focus:outline-none"
      />
      <div className="flex flex-wrap gap-2">
        <FilterToggle checked={hideCompleted} onChange={onHideCompletedChange}>
          {t.guide.hideCompleted}
        </FilterToggle>
        <FilterToggle checked={onlyMissables} onChange={onOnlyMissablesChange}>
          <AlertIcon className="size-3.5" />
          {t.guide.onlyMissables}
        </FilterToggle>
      </div>
    </div>
  );
}

function FilterToggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
        checked ? "border-accent bg-accent/15 text-accent" : "border-obsidian-700 bg-obsidian-800 text-gray-300",
      )}
    >
      {children}
    </button>
  );
}
