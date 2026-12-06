/**
 * Pan and zoom math for the map viewer. The image is laid out at its "fit" size (baseW x baseH)
 * at the top-left of the viewport, then moved with translate(x, y) scale(scale), origin 0 0.
 */
export type View = { x: number; y: number; scale: number };
export type Box = { viewW: number; viewH: number; baseW: number; baseH: number };

export const MIN_SCALE = 1;
export const MAX_SCALE = 6;
export const DOUBLE_TAP_SCALE = 2.5;

/** Size that fits the image inside the viewport, keeping its aspect ratio. */
export function fitSize(naturalW: number, naturalH: number, viewW: number, viewH: number) {
  const ratio = Math.min(viewW / naturalW, viewH / naturalH);
  return { baseW: naturalW * ratio, baseH: naturalH * ratio };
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
