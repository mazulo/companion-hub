import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Box, fitSize, initialView, panBy, toggleZoom, type View, zoomAt } from "@/core/panZoom.ts";
import { useLocale } from "../i18n/LocaleProvider.tsx";

type Props = { title: string; src: string | null; onClose: () => void };

type Point = { x: number; y: number };
type Pinch = { dist: number; mid: Point; view: View };

const DOUBLE_TAP_MS = 300;
const TAP_SLOP_PX = 10;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function MapViewerModal({ title, src, onClose }: Props) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [view, setViewState] = useState<View>({ x: 0, y: 0, scale: 1 });

  const viewRef = useRef(view);
  const boxRef = useRef(box);
  const setView = useCallback((next: View) => {
    viewRef.current = next;
    setViewState(next);
  }, []);
  boxRef.current = box;

  const open = src !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    // iOS keeps scrolling the page behind a modal unless the body is locked.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset load state whenever the image source changes.
  useEffect(() => {
    setNatural(null);
    setFailed(false);
    setBox(null);
  }, [src]);

  // Recompute the fit whenever the image loads or the viewport changes size.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !natural) return;
    const measure = () => {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      const next: Box = { viewW: width, viewH: height, ...fitSize(natural.w, natural.h, width, height) };
      setBox(next);
      setView(initialView(next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [natural, setView]);

  // Wheel and Safari gesture events need non-passive listeners to block page zoom.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !open) return;
    const onWheel = (e: WheelEvent) => {
      const current = boxRef.current;
      if (!current) return;
      e.preventDefault();
      const rect = stage.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * 0.002);
      const v = viewRef.current;
      setView(zoomAt(v, v.scale * factor, e.clientX - rect.left, e.clientY - rect.top, current));
    };
    const block = (e: Event) => e.preventDefault();
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("gesturestart", block);
    stage.addEventListener("gesturechange", block);
    return () => {
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("gesturestart", block);
      stage.removeEventListener("gesturechange", block);
    };
  }, [open, setView]);

  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef<Pinch | null>(null);
  const lastPan = useRef<Point | null>(null);
  const travel = useRef(0);
  const lastTap = useRef<{ time: number; point: Point } | null>(null);

  const local = (e: PointerEvent): Point => {
    const rect = stageRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = local(e);
    pointers.current.set(e.pointerId, point);
    if (pointers.current.size === 1) {
      lastPan.current = point;
      travel.current = 0;
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      pinch.current = { dist: distance(a, b), mid: midpoint(a, b), view: viewRef.current };
      travel.current = Infinity; // A pinch is never a tap.
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const current = boxRef.current;
    if (!pointers.current.has(e.pointerId) || !current) return;
    const point = local(e);
    pointers.current.set(e.pointerId, point);

    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      const start = pinch.current;
      const mid = midpoint(a, b);
      const zoomed = zoomAt(
        start.view,
        start.view.scale * (distance(a, b) / start.dist),
        start.mid.x,
        start.mid.y,
        current,
      );
      setView(panBy(zoomed, mid.x - start.mid.x, mid.y - start.mid.y, current));
      return;
    }
    if (lastPan.current) {
      const dx = point.x - lastPan.current.x;
      const dy = point.y - lastPan.current.y;
      travel.current += Math.abs(dx) + Math.abs(dy);
      lastPan.current = point;
      setView(panBy(viewRef.current, dx, dy, current));
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const point = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);

    if (pointers.current.size === 1) {
      // Lifting one finger of a pinch: keep panning with the other one.
      pinch.current = null;
      lastPan.current = [...pointers.current.values()][0] ?? null;
      return;
    }
    if (pointers.current.size > 0) return;

    pinch.current = null;
    lastPan.current = null;
    const current = boxRef.current;
    if (!point || !current || travel.current > TAP_SLOP_PX || e.type === "pointercancel") return;

    const now = performance.now();
    const previous = lastTap.current;
    if (previous && now - previous.time < DOUBLE_TAP_MS && distance(previous.point, point) < 30) {
      setView(toggleZoom(viewRef.current, point.x, point.y, current));
      lastTap.current = null;
    } else {
      lastTap.current = { time: now, point };
    }
  };

  const zoomButton = (factor: number) => {
    if (!box) return;
    setView(zoomAt(view, view.scale * factor, box.viewW / 2, box.viewH / 2, box));
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={t.mapOf(title)}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-obsidian-950 p-0 text-gray-100 backdrop:bg-black"
    >
      {open && (
        <div className="flex h-full flex-col" style={{ paddingTop: "env(safe-area-inset-top)" }}>
          <div className="flex items-center justify-between gap-2 border-b border-obsidian-700 px-3 py-1">
            <h2 className="truncate font-semibold">🗺️ {title}</h2>
            <button
              type="button"
              className="min-h-11 shrink-0 rounded-lg px-3 text-accent hover:bg-obsidian-800"
              onClick={onClose}
            >
              {t.close}
            </button>
          </div>

          <div
            ref={stageRef}
            className="relative flex-1 touch-none overflow-hidden overscroll-contain select-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {!natural && !failed && <p className="p-6 text-center text-gray-400">{t.loading}</p>}
            {failed && <p className="p-6 text-center text-missable">{t.mapLoadFailed}</p>}
            <img
              src={src ?? undefined}
              alt={t.mapOf(title)}
              draggable={false}
              onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              onError={() => setFailed(true)}
              className="absolute left-0 top-0 max-w-none origin-top-left will-change-transform"
              style={
                box
                  ? {
                      width: box.baseW,
                      height: box.baseH,
                      transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
                    }
                  : { visibility: "hidden" }
              }
            />
          </div>

          <div
            className="flex items-center gap-2 border-t border-obsidian-700 px-3 pt-2"
            style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
          >
            <p className="flex-1 text-xs text-gray-500">{t.mapHint}</p>
            <button
              type="button"
              className="size-11 rounded-lg bg-obsidian-800 text-xl"
              onClick={() => zoomButton(1 / 1.5)}
              aria-label={t.zoomOut}
            >
              −
            </button>
            <button
              type="button"
              className="size-11 rounded-lg bg-obsidian-800 text-xl"
              onClick={() => zoomButton(1.5)}
              aria-label={t.zoomIn}
            >
              +
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg bg-obsidian-800 px-3 text-sm"
              onClick={() => box && setView(initialView(box))}
            >
              {t.resetZoom}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
