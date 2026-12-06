import { useEffect, useMemo, useRef, useState } from "react";
import { filterGuide } from "@/core/guide/filter.ts";
import type { GameProgress } from "../hooks/useGameProgress.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import type { Guide } from "../types/guide.schema.ts";
import { GuideCard } from "./GuideCard.tsx";

type Props = {
  guide: Guide;
  game: GameProgress;
  focusCardId?: string | undefined;
  onOpenMap: (areaId: string) => void;
};

export function GuideTab({ guide, game, focusCardId, onOpenMap }: Props) {
  const { t } = useLocale();
  const { progress, setUi } = game;
  const [query, setQuery] = useState("");
  const [openCards, setOpenCards] = useState<Set<string>>(() => new Set(focusCardId ? [focusCardId] : []));
  const [activeSection, setActiveSection] = useState(progress.ui.activeSection ?? guide.sections[0]?.id);
  const pillsRef = useRef<HTMLDivElement>(null);

  const { hideCompleted, onlyMissables } = progress.ui;
  const groups = useMemo(
    () => filterGuide(guide, { query, hideCompleted, onlyMissables }, progress),
    [guide, query, hideCompleted, onlyMissables, progress],
  );
  const areaNames = useMemo(() => new Map(guide.atlas.map((a) => [a.id, a.name])), [guide.atlas]);
  const filtering = query !== "" || hideCompleted || onlyMissables;

  // Deep link to a card: make sure filters do not hide it, open it and scroll to it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs only when the linked card changes.
  useEffect(() => {
    if (!focusCardId) return;
    setQuery("");
    if (hideCompleted || onlyMissables) setUi({ hideCompleted: false, onlyMissables: false });
    setOpenCards((prev) => new Set(prev).add(focusCardId));
    requestAnimationFrame(() =>
      document.getElementById(`card-${focusCardId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }, [focusCardId]);

  // Restore the last section the user jumped to, unless a card deep link takes over.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once on mount.
  useEffect(() => {
    if (focusCardId || !progress.ui.activeSection) return;
    document.getElementById(`section-${progress.ui.activeSection}`)?.scrollIntoView({ block: "start" });
  }, []);

  // Highlight the pill of the section currently at the top of the screen.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-observe when the rendered sections change.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const id = visible[0]?.target.getAttribute("data-section");
        if (id) setActiveSection(id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    for (const el of document.querySelectorAll("[data-section]")) observer.observe(el);
    return () => observer.disconnect();
  }, [groups]);

  useEffect(() => {
    pillsRef.current
      ?.querySelector(`[data-pill="${activeSection}"]`)
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [activeSection]);

  const jumpTo = (sectionId: string) => {
    setActiveSection(sectionId);
    setUi({ activeSection: sectionId });
    document.getElementById(`section-${sectionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleOpen = (cardId: string) =>
    setOpenCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });

  return (
    <div className="pb-24">
      <div className="sticky top-[calc(var(--header-h,96px)-1px)] z-20 border-b border-obsidian-700 bg-obsidian-900/95 backdrop-blur">
        <nav ref={pillsRef} className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2" aria-label={t.sections}>
          {[...guide.sections]
            .sort((a, b) => a.order - b.order)
            .map((section) => (
              <button
                type="button"
                key={section.id}
                data-pill={section.id}
                className={`min-h-9 shrink-0 rounded-full px-3 text-sm whitespace-nowrap ${
                  section.id === activeSection
                    ? "bg-accent font-semibold text-obsidian-950"
                    : "bg-obsidian-800 text-gray-300 hover:bg-obsidian-700"
                }`}
                aria-current={section.id === activeSection ? "true" : undefined}
                onClick={() => jumpTo(section.id)}
              >
                {guide.meta.sectionTerm} {section.order}: {section.title}
              </button>
            ))}
        </nav>
      </div>

      <div className="space-y-3 px-4 pt-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="min-h-11 w-full rounded-xl border border-obsidian-700 bg-obsidian-800 px-3 text-base placeholder:text-gray-500 focus:border-accent focus:outline-none"
        />
        <div className="flex flex-wrap gap-2">
          <Toggle
            label={t.hideCompleted}
            checked={progress.ui.hideCompleted}
            onChange={(v) => setUi({ hideCompleted: v })}
          />
          <Toggle
            label={`⚠️ ${t.onlyMissables}`}
            checked={progress.ui.onlyMissables}
            onChange={(v) => setUi({ onlyMissables: v })}
          />
        </div>
      </div>

      {groups.length === 0 && (
        <div className="px-4 py-10 text-center text-gray-400">
          <p>{t.noResults}</p>
          {filtering && (
            <button
              type="button"
              className="mt-3 min-h-11 rounded-lg bg-obsidian-800 px-4 text-accent"
              onClick={() => {
                setQuery("");
                setUi({ hideCompleted: false, onlyMissables: false });
              }}
            >
              {t.clearFilters}
            </button>
          )}
        </div>
      )}

      {groups.map(({ section, cards }) => (
        <section
          key={section.id}
          id={`section-${section.id}`}
          data-section={section.id}
          className="scroll-mt-[calc(var(--header-h,96px)+56px)] px-4 pt-6"
        >
          <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">
            {guide.meta.sectionTerm} {section.order}: {section.title}
          </h2>
          {section.subtitle && <p className="text-sm text-gray-400">{section.subtitle}</p>}
          {section.description && <p className="mt-1 text-sm text-gray-500">{section.description}</p>}
          <div className="mt-3 space-y-3">
            {cards.map((card) => (
              <GuideCard
                key={card.id}
                card={card}
                done={!!progress.cards[card.id]}
                subtasksDone={progress.subtasks}
                open={openCards.has(card.id)}
                highlighted={card.id === focusCardId}
                mapAreaName={card.areaId ? areaNames.get(card.areaId) : undefined}
                onToggleOpen={() => toggleOpen(card.id)}
                onToggleDone={() => game.toggleCard(card.id)}
                onToggleSubtask={(subId) => game.toggleSubtask(card, subId)}
                onOpenMap={card.areaId ? () => onOpenMap(card.areaId!) : undefined}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`min-h-9 rounded-full border px-3 text-sm ${
        checked ? "border-accent bg-accent/15 text-accent" : "border-obsidian-700 bg-obsidian-800 text-gray-300"
      }`}
    >
      {label}
    </button>
  );
}
