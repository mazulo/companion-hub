import { useEffect, useMemo, useState } from "react";
import { normalize } from "@/core/guide/filter.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { type AtlasArea, type Guide, mapUrl } from "@/types/guide.schema.ts";
import { AreaCard } from "./AreaCard.tsx";
import { MapViewer } from "./MapViewer.tsx";

type Props = { guide: Guide; focusAreaId?: string | undefined };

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

  return (
    <div className="space-y-4 px-4 pb-24 pt-4 lg:px-6 lg:pb-10 lg:pt-6">
      {guide.atlas.length === 0 ? (
        <p className="py-10 text-center text-gray-400">{t.atlas.empty}</p>
      ) : (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.atlas.search}
          aria-label={t.atlas.search}
          className="min-h-11 w-full rounded-xl border border-obsidian-700 bg-obsidian-800 px-3 text-base placeholder:text-gray-500 focus:border-accent focus:outline-none lg:max-w-md"
        />
      )}
      {guide.atlas.length > 0 && areas.length === 0 && (
        <p className="py-6 text-center text-gray-400">{t.atlas.noResults}</p>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:gap-4 lg:items-start xl:grid-cols-3">
        {areas.map((area) => (
          <AreaCard
            key={area.id}
            area={area}
            highlighted={area.id === focusAreaId}
            onOpenMap={() => setViewing(area)}
          />
        ))}
      </div>

      <MapViewer
        title={viewing?.name ?? ""}
        src={viewing?.image ? mapUrl(guide.meta.slug, viewing.image) : null}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
