import { type PointerEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  type Box,
  distance,
  fitSize,
  initialView,
  isDoubleTap,
  midpoint,
  type PinchStart,
  type Point,
  panBy,
  pinchView,
  TAP_SLOP_PX,
  toggleZoom,
  type View,
  wheelZoom,
  ZOOM_STEP,
  zoomAt,
} from "@/core/panZoom.ts";

export type NaturalSize = { w: number; h: number };

/** Manages pan, two-finger pinch, mouse wheel, and double-tap zoom for the map stage. */
export function usePanZoom(stageRef: RefObject<HTMLDivElement | null>, natural: NaturalSize | null) {
  const [box, setBox] = useState<Box | null>(null);
  const [view, setViewState] = useState<View>({ x: 0, y: 0, scale: 1 });
  const viewRef = useRef(view);
  const boxRef = useRef(box);
  boxRef.current = box;

  const setView = useCallback((next: View) => {
    viewRef.current = next;
    setViewState(next);
  }, []);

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
  }, [stageRef, natural, setView]);

  // Wheel and Safari gesture events need non-passive listeners to block page zoom.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      const current = boxRef.current;
      if (!current) return;
      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      setView(wheelZoom(viewRef.current, event.deltaY, event.clientX - rect.left, event.clientY - rect.top, current));
    };
    const block = (event: Event) => event.preventDefault();
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("gesturestart", block);
    stage.addEventListener("gesturechange", block);
    return () => {
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("gesturestart", block);
      stage.removeEventListener("gesturechange", block);
    };
  }, [stageRef, setView]);

  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef<PinchStart | null>(null);
  const lastPan = useRef<Point | null>(null);
  const travel = useRef(0);
  const lastTap = useRef<{ time: number; point: Point } | null>(null);

  const localPoint = (event: PointerEvent): Point => {
    const rect = stageRef.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = localPoint(event);
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 1) {
      lastPan.current = point;
      travel.current = 0;
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      pinch.current = { dist: distance(a, b), mid: midpoint(a, b), view: viewRef.current };
      travel.current = Infinity;
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = boxRef.current;
    if (!pointers.current.has(event.pointerId) || !current) return;
    const point = localPoint(event);
    pointers.current.set(event.pointerId, point);

    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      setView(pinchView(pinch.current, a, b, current));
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

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const point = pointers.current.get(event.pointerId);
    pointers.current.delete(event.pointerId);

    if (pointers.current.size === 1) {
      pinch.current = null;
      lastPan.current = [...pointers.current.values()][0] ?? null;
      return;
    }
    if (pointers.current.size > 0) return;

    pinch.current = null;
    lastPan.current = null;
    const current = boxRef.current;
    if (!point || !current || travel.current > TAP_SLOP_PX || event.type === "pointercancel") return;

    const now = performance.now();
    if (isDoubleTap(lastTap.current, now, point)) {
      setView(toggleZoom(viewRef.current, point.x, point.y, current));
      lastTap.current = null;
    } else {
      lastTap.current = { time: now, point };
    }
  };

  const zoomBy = useCallback(
    (factor: number) => {
      const current = boxRef.current;
      if (!current) return;
      const v = viewRef.current;
      setView(zoomAt(v, v.scale * factor, current.viewW / 2, current.viewH / 2, current));
    },
    [setView],
  );

  const reset = useCallback(() => {
    const current = boxRef.current;
    if (current) setView(initialView(current));
  }, [setView]);

  return {
    box,
    view,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    reset,
  };
}
