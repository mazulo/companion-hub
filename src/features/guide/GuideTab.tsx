import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { filterGuide } from "@/core/guide/filter.ts";
import { setUi } from "@/core/progress/actions.ts";
import { continueTarget } from "@/core/resume/continue.ts";
import { hasAnyProgress } from "@/core/resume/plan.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Card } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { GuideCard } from "./GuideCard.tsx";
import { GuideFilters } from "./GuideFilters.tsx";
import { SectionNav } from "./SectionNav.tsx";

const WalkthroughSheet = lazy(() => import("./WalkthroughSheet.tsx").then((m) => ({ default: m.WalkthroughSheet })));

type Props = {
  focusCardId?: string | undefined;
  onOpenMap: (areaId: string) => void;
};

export function GuideTab({ focusCardId, onOpenMap }: Props) {
  const { t } = useLocale();
  const store = useProgressStore();
  const { guide } = store;
  const progress = useProgress((s) => s.data);
  const [query, setQuery] = useState("");
  const [openCards, setOpenCards] = useState<Set<string>>(() => new Set(focusCardId ? [focusCardId] : []));
  const [walkthroughCard, setWalkthroughCard] = useState<Card | null>(null);
  const [activeSection, setActiveSection] = useState(progress.ui.activeSection ?? guide.sections[0]?.id);

  const { hideCompleted, onlyMissables } = progress.ui;
  const groups = useMemo(
    () => filterGuide(guide, { query, hideCompleted, onlyMissables }, progress),
    [guide, query, hideCompleted, onlyMissables, progress],
  );
  const areaNames = useMemo(() => new Map(guide.atlas.map((a) => [a.id, a.name])), [guide.atlas]);
  const nextTarget = useMemo(() => continueTarget(guide, progress), [guide, progress]);
  const showContinue = nextTarget !== null && hasAnyProgress(progress);
  const filtering = query !== "" || hideCompleted || onlyMissables;

  // Deep link to a card clears active filters and scrolls to it; otherwise restores the last section.
  useEffect(() => {
    if (focusCardId) {
      const ui = store.getSnapshot().data.ui;
      if (ui.hideCompleted || ui.onlyMissables) {
        store.update((d) => setUi(d, { hideCompleted: false, onlyMissables: false }));
      }
      const frame = requestAnimationFrame(() =>
        document.getElementById(`card-${focusCardId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      return () => cancelAnimationFrame(frame);
    }
    const savedSection = store.getSnapshot().data.ui.activeSection;
    if (savedSection) document.getElementById(`section-${savedSection}`)?.scrollIntoView({ block: "start" });
    return undefined;
  }, [focusCardId, store]);

  // Highlight the pill of the section currently near the top of the viewport.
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
    for (const { section } of groups) {
      const el = document.getElementById(`section-${section.id}`);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [groups]);

  const jumpTo = (sectionId: string) => {
    setActiveSection(sectionId);
    store.update((d) => setUi(d, { activeSection: sectionId }));
    document.getElementById(`section-${sectionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleOpen = (cardId: string) =>
    setOpenCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });

  const jumpToCard = (sectionId: string, cardId: string) => {
    setQuery("");
    setActiveSection(sectionId);
    setOpenCards((prev) => new Set(prev).add(cardId));
    store.update((d) => setUi(d, { activeSection: sectionId, hideCompleted: false, onlyMissables: false }));
    requestAnimationFrame(() =>
      document.getElementById(`card-${cardId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <div className="pb-24">
      <SectionNav
        sections={guide.sections}
        sectionTerm={guide.meta.sectionTerm}
        activeSection={activeSection}
        onSelect={jumpTo}
      />

      {showContinue && nextTarget && (
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => jumpToCard(nextTarget.section.id, nextTarget.card.id)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-left transition-colors hover:bg-accent/15"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-accent">
                {t.resume.continueHere}
              </span>
              <span className="block truncate text-sm font-medium text-gray-100">{nextTarget.card.title}</span>
            </span>
            <span className="shrink-0 text-xs text-gray-400">
              {guide.meta.sectionTerm} {nextTarget.section.order}
            </span>
          </button>
        </div>
      )}

      <GuideFilters
        query={query}
        hideCompleted={hideCompleted}
        onlyMissables={onlyMissables}
        onQueryChange={setQuery}
        onHideCompletedChange={(v) => store.update((d) => setUi(d, { hideCompleted: v }))}
        onOnlyMissablesChange={(v) => store.update((d) => setUi(d, { onlyMissables: v }))}
      />

      {groups.length === 0 && (
        <div className="px-4 py-10 text-center text-gray-400">
          <p>{t.guide.noResults}</p>
          {filtering && (
            <Button
              variant="secondary"
              className="mt-3 px-4 text-accent"
              onClick={() => {
                setQuery("");
                store.update((d) => setUi(d, { hideCompleted: false, onlyMissables: false }));
              }}
            >
              {t.guide.clearFilters}
            </Button>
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
                open={openCards.has(card.id)}
                highlighted={card.id === focusCardId}
                mapAreaName={card.areaId ? areaNames.get(card.areaId) : undefined}
                onToggleOpen={() => toggleOpen(card.id)}
                onOpenWalkthrough={card.details.walkthrough ? () => setWalkthroughCard(card) : undefined}
                onOpenMap={card.areaId ? () => onOpenMap(card.areaId!) : undefined}
              />
            ))}
          </div>
        </section>
      ))}
      {walkthroughCard && (
        <Suspense fallback={null}>
          <WalkthroughSheet
            card={walkthroughCard}
            open
            mapAreaName={walkthroughCard.areaId ? areaNames.get(walkthroughCard.areaId) : undefined}
            onClose={() => setWalkthroughCard(null)}
            onOpenMap={walkthroughCard.areaId ? () => onOpenMap(walkthroughCard.areaId!) : undefined}
          />
        </Suspense>
      )}
    </div>
  );
}
