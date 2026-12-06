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
    <div className="sticky top-[calc(var(--header-h,96px)-1px)] z-20 border-b border-obsidian-700 bg-obsidian-900/95 backdrop-blur">
      <nav ref={pillsRef} className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2" aria-label={t.guide.sections}>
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
                  "min-h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 text-sm transition-colors",
                  active
                    ? "bg-accent font-semibold text-obsidian-950"
                    : "bg-obsidian-800 text-gray-300 hover:bg-obsidian-700",
                )}
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(section.id)}
              >
                {sectionTerm} {section.order}: {section.title}
              </button>
            );
          })}
      </nav>
    </div>
  );
}
