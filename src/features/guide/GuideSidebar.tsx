import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Card, Section } from "@/types/guide.schema.ts";
import { GuideFilters } from "./GuideFilters.tsx";
import { SectionNav } from "./SectionNav.tsx";

type Props = {
  sections: readonly Section[];
  sectionTerm: string;
  activeSection: string | undefined;
  nextTarget: { section: Section; card: Card } | null;
  query: string;
  hideCompleted: boolean;
  onlyMissables: boolean;
  onSelectSection: (sectionId: string) => void;
  onJumpToCard: (sectionId: string, cardId: string) => void;
  onQueryChange: (value: string) => void;
  onHideCompletedChange: (value: boolean) => void;
  onOnlyMissablesChange: (value: boolean) => void;
};

/**
 * On mobile (< lg) this container uses `contents` so SectionNav remains a direct child of
 * GuideTab and sticks across the full scroll height. On desktop (lg+) it becomes a sticky rail.
 */
export function GuideSidebar({
  sections,
  sectionTerm,
  activeSection,
  nextTarget,
  query,
  hideCompleted,
  onlyMissables,
  onSelectSection,
  onJumpToCard,
  onQueryChange,
  onHideCompletedChange,
  onOnlyMissablesChange,
}: Props) {
  const { t } = useLocale();

  return (
    <div className="contents lg:sticky lg:top-[calc(var(--header-h,72px)+24px)] lg:flex lg:max-h-[calc(100dvh-var(--header-h,72px)-48px)] lg:flex-col lg:gap-4 lg:overflow-y-auto lg:pr-1">
      <SectionNav
        sections={sections}
        sectionTerm={sectionTerm}
        activeSection={activeSection}
        onSelect={onSelectSection}
      />

      {nextTarget && (
        <div className="px-4 pt-3 lg:order-1 lg:p-0">
          <button
            type="button"
            onClick={() => onJumpToCard(nextTarget.section.id, nextTarget.card.id)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-left transition-colors hover:bg-accent/15"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-accent">
                {t.resume.continueHere}
              </span>
              <span className="block truncate text-sm font-medium text-gray-100">{nextTarget.card.title}</span>
            </span>
            <span className="shrink-0 text-xs text-gray-400">
              {sectionTerm} {nextTarget.section.order}
            </span>
          </button>
        </div>
      )}

      <GuideFilters
        query={query}
        hideCompleted={hideCompleted}
        onlyMissables={onlyMissables}
        onQueryChange={onQueryChange}
        onHideCompletedChange={onHideCompletedChange}
        onOnlyMissablesChange={onOnlyMissablesChange}
      />
    </div>
  );
}
