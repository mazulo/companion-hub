import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { AtlasArea } from "@/types/guide.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { Card } from "@/ui/Card.tsx";
import { MapIcon } from "@/ui/icons.tsx";

const HIGHLIGHT_ICONS: Record<AtlasArea["highlights"][number]["kind"], string> = {
  save: "💾",
  npc: "🧑",
  item: "🎁",
  boss: "💀",
  shop: "🛒",
  other: "📌",
};

type Props = {
  area: AtlasArea;
  highlighted: boolean;
  onOpenMap: () => void;
};

export function AreaCard({ area, highlighted, onOpenMap }: Props) {
  const { t } = useLocale();
  const directions = [
    ["left", "←", t.atlas.dirLeft],
    ["right", "→", t.atlas.dirRight],
    ["up", "↑", t.atlas.dirUp],
    ["down", "↓", t.atlas.dirDown],
    ["other", "↔", t.atlas.dirOther],
  ] as const;
  const links = directions.filter(([dir]) => area.connections[dir]?.length);

  return (
    <Card
      as="article"
      id={`area-${area.id}`}
      tone={highlighted ? "accent" : "default"}
      className="scroll-mt-[calc(var(--header-h,96px)+12px)] p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">{area.name}</h2>
          <p className="text-xs text-gray-500">{[area.originalName, area.region].filter(Boolean).join(" · ")}</p>
        </div>
        {area.image && (
          <Button variant="secondary" className="shrink-0 text-accent" onClick={onOpenMap}>
            <MapIcon />
            {t.atlas.openMap}
          </Button>
        )}
      </div>

      {!area.image && <p className="mt-2 text-xs text-gray-500">{t.atlas.noMapYet}</p>}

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
          <p className="mb-1 text-xs uppercase tracking-wide text-gray-500">{t.atlas.connections}</p>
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
    </Card>
  );
}
