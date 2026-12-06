/**
 * Pan and zoom math for the map viewer.
 *
 * View coordinates use "fit" units (scale = 1 fits the image in the viewport; x, y are screen px).
 * `imageLayout` renders the <img> at its natural pixel dimensions and multiplies the CSS scale by
 * `fitScale`, so browsers rasterize at full resolution instead of blurring past 2x zoom.
 */
export type Point = { x: number; y: number };
export type View = { x: number; y: number; scale: number };
export type PinchStart = { dist: number; mid: Point; view: View };
export type Box = {
  viewW: number;
  viewH: number;
  baseW: number;
  baseH: number;
  naturalW: number;
  naturalH: number;
  fitScale: number;
};

export const MIN_SCALE = 1;
export const MAX_SCALE = 6;
export const DOUBLE_TAP_SCALE = 2.5;
export const ZOOM_STEP = 1.5;
export const WHEEL_SENSITIVITY = 0.002;
export const DOUBLE_TAP_MS = 300;
export const DOUBLE_TAP_DIST_PX = 30;
export const TAP_SLOP_PX = 10;

/** Size that fits the image inside the viewport, keeping its aspect ratio. */
export function fitSize(naturalW: number, naturalH: number, viewW: number, viewH: number) {
  const fitScale = Math.min(viewW / naturalW, viewH / naturalH);
  return { baseW: naturalW * fitScale, baseH: naturalH * fitScale, naturalW, naturalH, fitScale };
}

function clampAxis(offset: number, content: number, view: number): number {
  // Smaller than the viewport: keep it centered. Larger: never show empty space past an edge.
  if (content <= view) return (view - content) / 2;
  return Math.min(0, Math.max(view - content, offset));
}

export function clampView(view: View, box: Box): View {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale));
  return {
    scale,
    x: clampAxis(view.x, box.baseW * scale, box.viewW),
    y: clampAxis(view.y, box.baseH * scale, box.viewH),
  };
}

export function initialView(box: Box): View {
  return clampView({ x: 0, y: 0, scale: 1 }, box);
}

/** Zooms to `scale` keeping the image point under (px, py) in place. */
export function zoomAt(view: View, scale: number, px: number, py: number, box: Box): View {
  const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
  const imageX = (px - view.x) / view.scale;
  const imageY = (py - view.y) / view.scale;
  return clampView({ scale: next, x: px - imageX * next, y: py - imageY * next }, box);
}

export function panBy(view: View, dx: number, dy: number, box: Box): View {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, box);
}

/** Double tap toggles between fit and a close-up at the tapped point. */
export function toggleZoom(view: View, px: number, py: number, box: Box): View {
  return view.scale > MIN_SCALE + 0.01 ? initialView(box) : zoomAt(view, DOUBLE_TAP_SCALE, px, py, box);
}

/** CSS layout at natural pixel dimensions scaled down to fit, keeping zoomed maps sharp. */
export function imageLayout(view: View, box: Box) {
  return {
    width: box.naturalW,
    height: box.naturalH,
    transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale * box.fitScale})`,
  };
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
export const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Applies a two-finger pinch gesture around the starting midpoint, plus midpoint pan. */
export function pinchView(start: PinchStart, a: Point, b: Point, box: Box): View {
  if (start.dist <= 0) return start.view;
  const mid = midpoint(a, b);
  const zoomed = zoomAt(start.view, start.view.scale * (distance(a, b) / start.dist), start.mid.x, start.mid.y, box);
  return panBy(zoomed, mid.x - start.mid.x, mid.y - start.mid.y, box);
}

/** Applies mouse wheel delta around (px, py). */
export function wheelZoom(view: View, deltaY: number, px: number, py: number, box: Box): View {
  return zoomAt(view, view.scale * Math.exp(-deltaY * WHEEL_SENSITIVITY), px, py, box);
}

/** Returns true when two taps fall within the double-tap time and distance thresholds. */
export function isDoubleTap(previous: { time: number; point: Point } | null, now: number, point: Point): boolean {
  return (
    previous !== null && now - previous.time < DOUBLE_TAP_MS && distance(previous.point, point) < DOUBLE_TAP_DIST_PX
  );
}
