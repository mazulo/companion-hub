import { useEffect, useMemo, useState } from "react";
import { normalize } from "@/core/guide/filter.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";
import { type AtlasArea, type Guide, mapUrl } from "../types/guide.schema.ts";
import { MapViewerModal } from "./MapViewerModal.tsx";

type Props = { guide: Guide; focusAreaId?: string | undefined };

const HIGHLIGHT_ICONS: Record<AtlasArea["highlights"][number]["kind"], string> = {
  save: "💾",
  npc: "🧑",
  item: "🎁",
  boss: "💀",
  shop: "🛒",
  other: "📌",
};

export function AtlasTab({ guide, focusAreaId }: Props) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<AtlasArea | null>(null);

  const areas = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return guide.atlas;
    return guide.atlas.filter((area) => {
      const text = normalize([area.name, area.originalName ?? "", area.region ?? ""].join(" "));
      return terms.every((term) => text.includes(term));
    });
  }, [guide.atlas, query]);

  // Deep link from a guide card: scroll to the area and open its map when there is one.
  useEffect(() => {
    if (!focusAreaId) return;
    const area = guide.atlas.find((a) => a.id === focusAreaId);
    if (!area) return;
    requestAnimationFrame(() => document.getElementById(`area-${area.id}`)?.scrollIntoView({ block: "start" }));
    if (area.image) setViewing(area);
  }, [focusAreaId, guide.atlas]);

  const directions = [
    ["left", "←", t.dirLeft],
    ["right", "→", t.dirRight],
    ["up", "↑", t.dirUp],
    ["down", "↓", t.dirDown],
    ["other", "↔", t.dirOther],
  ] as const;

  return (
    <div className="space-y-3 px-4 pb-24 pt-4">
      {guide.atlas.length === 0 ? (
        <p className="py-10 text-center text-gray-400">{t.atlasEmpty}</p>
      ) : (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.atlasSearch}
          aria-label={t.atlasSearch}
          className="min-h-11 w-full rounded-xl border border-obsidian-700 bg-obsidian-800 px-3 text-base placeholder:text-gray-500 focus:border-accent focus:outline-none"
        />
      )}
      {guide.atlas.length > 0 && areas.length === 0 && (
        <p className="py-6 text-center text-gray-400">{t.atlasNoResults}</p>
      )}

      {areas.map((area) => {
        const links = directions.filter(([dir]) => area.connections[dir]?.length);
        return (
          <article
            key={area.id}
            id={`area-${area.id}`}
            className={`scroll-mt-[calc(var(--header-h,96px)+12px)] rounded-2xl border bg-obsidian-800 p-4 ${
              area.id === focusAreaId ? "border-accent" : "border-obsidian-700"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold">{area.name}</h2>
                <p className="text-xs text-gray-500">{[area.originalName, area.region].filter(Boolean).join(" · ")}</p>
              </div>
              {area.image && (
                <button
                  type="button"
                  className="min-h-11 shrink-0 rounded-lg bg-obsidian-700 px-3 text-sm font-medium text-accent hover:bg-obsidian-600"
                  onClick={() => setViewing(area)}
                >
                  🗺️ {t.openMap}
                </button>
              )}
            </div>

            {!area.image && <p className="mt-2 text-xs text-gray-500">{t.noMapYet}</p>}

            {area.highlights.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {area.highlights.map((h) => (
                  <li key={`${h.kind}-${h.label}`} className="flex gap-2">
                    <span aria-hidden>{HIGHLIGHT_ICONS[h.kind]}</span>
                    <span>
                      {h.label}
                      {h.note && <span className="text-gray-500"> · {h.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {links.length > 0 && (
              <div className="mt-3 border-t border-obsidian-700 pt-2">
                <p className="mb-1 text-xs uppercase tracking-wide text-gray-500">{t.connections}</p>
                <ul className="space-y-0.5 text-sm text-gray-300">
                  {links.map(([dir, arrow, label]) => (
                    <li key={dir}>
                      <span className="text-accent" aria-hidden>
                        {arrow}
                      </span>{" "}
                      <span className="sr-only">{label}: </span>
                      {area.connections[dir]!.join(", ")}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        );
      })}

      <MapViewerModal
        title={viewing?.name ?? ""}
        src={viewing?.image ? mapUrl(guide.meta.slug, viewing.image) : null}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
