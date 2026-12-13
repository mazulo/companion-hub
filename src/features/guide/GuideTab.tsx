import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { filterGuide } from "@/core/guide/filter.ts";
import { setUi } from "@/core/progress/actions.ts";
import { continueTarget } from "@/core/resume/continue.ts";
import { hasAnyProgress } from "@/core/resume/plan.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Card } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { cn } from "@/ui/cn.ts";
import { GuideCard } from "./GuideCard.tsx";
import { GuideSidebar } from "./GuideSidebar.tsx";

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
    <div
      className={cn(
        "pb-24 lg:grid lg:items-start lg:gap-6 lg:px-6 lg:pb-12 lg:pt-6",
        walkthroughCard
          ? "lg:grid-cols-[230px_minmax(0,1fr)_minmax(360px,450px)] xl:grid-cols-[250px_minmax(0,1fr)_minmax(420px,520px)]"
          : "lg:grid-cols-[260px_minmax(0,1fr)]",
      )}
    >
      <GuideSidebar
        sections={guide.sections}
        sectionTerm={guide.meta.sectionTerm}
        activeSection={activeSection}
        nextTarget={showContinue ? nextTarget : null}
        query={query}
        hideCompleted={hideCompleted}
        onlyMissables={onlyMissables}
        onSelectSection={jumpTo}
        onJumpToCard={jumpToCard}
        onQueryChange={setQuery}
        onHideCompletedChange={(v) => store.update((d) => setUi(d, { hideCompleted: v }))}
        onOnlyMissablesChange={(v) => store.update((d) => setUi(d, { onlyMissables: v }))}
      />

      <div className={cn("min-w-0", !walkthroughCard && "lg:max-w-3xl")}>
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

        {groups.map(({ section, cards }, index) => (
          <section
            key={section.id}
            id={`section-${section.id}`}
            data-section={section.id}
            className={cn(
              "scroll-mt-[calc(var(--header-h,96px)+56px)] px-4 pt-6 lg:scroll-mt-[calc(var(--header-h,72px)+24px)] lg:px-0",
              index === 0 && "lg:pt-0",
            )}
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
                  highlighted={card.id === focusCardId || walkthroughCard?.id === card.id}
                  mapAreaName={card.areaId ? areaNames.get(card.areaId) : undefined}
                  onToggleOpen={() => toggleOpen(card.id)}
                  onOpenWalkthrough={card.details.walkthrough ? () => setWalkthroughCard(card) : undefined}
                  onOpenMap={card.areaId ? () => onOpenMap(card.areaId!) : undefined}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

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
