import { useRef, useState } from "react";
import { imageLayout } from "@/core/panZoom.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { MapIcon } from "@/ui/icons.tsx";
import { Sheet } from "@/ui/Sheet.tsx";
import { type NaturalSize, usePanZoom } from "./usePanZoom.ts";

type Props = { title: string; src: string | null; onClose: () => void };

export function MapViewer({ title, src, onClose }: Props) {
  const { t } = useLocale();

  return (
    <Sheet open={src !== null} onClose={onClose} variant="fullscreen" label={t.atlas.mapOf(title)}>
      {src !== null && <MapViewerContent key={src} title={title} src={src} onClose={onClose} />}
    </Sheet>
  );
}

function MapViewerContent({ title, src, onClose }: { title: string; src: string; onClose: () => void }) {
  const { t } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const [natural, setNatural] = useState<NaturalSize | null>(null);
  const [failed, setFailed] = useState(false);
  const { box, view, handlers, zoomIn, zoomOut, reset } = usePanZoom(stageRef, natural);

  return (
    <div className="flex h-full flex-col" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="flex items-center justify-between gap-2 border-b border-obsidian-700 px-3 py-1">
        <h2 className="flex min-w-0 items-center gap-2 truncate font-semibold">
          <MapIcon className="size-5 text-accent" />
          <span className="truncate">{title}</span>
        </h2>
        <Button variant="ghost" className="shrink-0" onClick={onClose}>
          {t.close}
        </Button>
      </div>

      <div
        ref={stageRef}
        className="relative flex-1 touch-none overflow-hidden overscroll-contain select-none"
        {...handlers}
      >
        {!natural && !failed && <p className="p-6 text-center text-gray-400">{t.loading}</p>}
        {failed && <p className="p-6 text-center text-missable">{t.atlas.mapLoadFailed}</p>}
        <img
          src={src}
          alt={t.atlas.mapOf(title)}
          draggable={false}
          onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          onError={() => setFailed(true)}
          className="absolute left-0 top-0 max-w-none origin-top-left will-change-transform"
          style={box ? imageLayout(view, box) : { visibility: "hidden" }}
        />
      </div>

      <div
        className="flex items-center gap-2 border-t border-obsidian-700 px-3 pt-2"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        <p className="flex-1 text-xs text-gray-500">{t.atlas.mapHint}</p>
        <Button
          size="icon"
          variant="secondary"
          className="bg-obsidian-800 text-xl"
          onClick={zoomOut}
          aria-label={t.atlas.zoomOut}
        >
          −
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="bg-obsidian-800 text-xl"
          onClick={zoomIn}
          aria-label={t.atlas.zoomIn}
        >
          +
        </Button>
        <Button variant="secondary" className="bg-obsidian-800" onClick={reset}>
          {t.atlas.resetZoom}
        </Button>
      </div>
    </div>
  );
}
