import { useEffect, useRef } from "react";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Section } from "@/types/guide.schema.ts";
import { cn } from "@/ui/cn.ts";

type Props = {
  sections: readonly Section[];
  sectionTerm: string;
  activeSection: string | undefined;
  onSelect: (sectionId: string) => void;
};

export function SectionNav({ sections, sectionTerm, activeSection, onSelect }: Props) {
  const { t } = useLocale();
  const pillsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeSection) return;
    pillsRef.current
      ?.querySelector(`[data-pill="${activeSection}"]`)
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [activeSection]);

  return (
    <div className="sticky top-[calc(var(--header-h,96px)-1px)] z-20 border-b border-obsidian-700 bg-obsidian-900/95 backdrop-blur lg:static lg:order-3 lg:border-b-0 lg:bg-transparent lg:backdrop-blur-none">
      <p className="mb-2 hidden text-xs font-semibold uppercase tracking-wide text-gray-400 lg:block">
        {t.guide.sections}
      </p>
      <nav
        ref={pillsRef}
        className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-0"
        aria-label={t.guide.sections}
      >
        {[...sections]
          .sort((a, b) => a.order - b.order)
          .map((section) => {
            const active = section.id === activeSection;
            return (
              <button
                type="button"
                key={section.id}
                data-pill={section.id}
                className={cn(
                  "min-h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 text-left text-sm transition-colors lg:w-full lg:whitespace-normal lg:rounded-lg lg:px-3 lg:py-2",
                  active
                    ? "bg-accent font-semibold text-obsidian-950"
                    : "bg-obsidian-800 text-gray-300 hover:bg-obsidian-700 lg:bg-transparent lg:hover:bg-obsidian-800",
                )}
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(section.id)}
              >
                <span className="lg:block lg:text-[11px] lg:uppercase lg:tracking-wide lg:opacity-80">
                  {sectionTerm} {section.order}
                  <span className="lg:hidden">: </span>
                </span>
                <span>{section.title}</span>
              </button>
            );
          })}
      </nav>
    </div>
  );
}
