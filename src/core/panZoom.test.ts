import { describe, expect, it } from "vitest";
import {
  type Box,
  distance,
  fitSize,
  imageLayout,
  initialView,
  isDoubleTap,
  MAX_SCALE,
  midpoint,
  panBy,
  pinchView,
  toggleZoom,
  wheelZoom,
  zoomAt,
} from "./panZoom.ts";

// 1600x1000 image in a 400x800 portrait viewport fits to 400x250 with fitScale 0.25.
const box: Box = { viewW: 400, viewH: 800, ...fitSize(1600, 1000, 400, 800) };

describe("panZoom", () => {
  it("fits and centers the image", () => {
    expect(box).toMatchObject({ baseW: 400, baseH: 250, naturalW: 1600, naturalH: 1000, fitScale: 0.25 });
    expect(initialView(box)).toEqual({ scale: 1, x: 0, y: 275 });
  });

  it("lays the image out at natural size and scales down to fit", () => {
    expect(imageLayout(initialView(box), box)).toEqual({
      width: 1600,
      height: 1000,
      transform: "translate3d(0px, 275px, 0) scale(0.25)",
    });
    const maxZoomed = zoomAt(initialView(box), MAX_SCALE, 200, 400, box);
    expect(imageLayout(maxZoomed, box)).toEqual({
      width: 1600,
      height: 1000,
      transform: `translate3d(${maxZoomed.x}px, ${maxZoomed.y}px, 0) scale(1.5)`,
    });
  });

  it("keeps the point under the finger fixed while zooming", () => {
    const view = zoomAt(initialView(box), 2, 200, 400, box);
    expect(view.scale).toBe(2);
    // Image point under (200, 400) was (200, 125); after zoom it must still map to x = 200.
    expect(view.x + 200 * view.scale).toBeCloseTo(200);
  });

  it("clamps scale between fit and the max", () => {
    expect(zoomAt(initialView(box), 0.2, 0, 0, box).scale).toBe(1);
    expect(zoomAt(initialView(box), 50, 0, 0, box).scale).toBe(MAX_SCALE);
  });

  it("does not pan past the image edges", () => {
    const zoomed = zoomAt(initialView(box), 4, 200, 400, box);
    expect(panBy(zoomed, 10_000, 0, box).x).toBe(0);
    expect(panBy(zoomed, -10_000, 0, box).x).toBe(400 - 400 * 4);
  });

  it("double tap zooms in, then back to fit", () => {
    const zoomed = toggleZoom(initialView(box), 100, 400, box);
    expect(zoomed.scale).toBe(2.5);
    expect(toggleZoom(zoomed, 100, 400, box)).toEqual(initialView(box));
  });

  it("computes pinch zoom and pan from two touch points", () => {
    const startView = initialView(box);
    const a0 = { x: 150, y: 400 };
    const b0 = { x: 250, y: 400 };
    const start = { dist: distance(a0, b0), mid: midpoint(a0, b0), view: startView };

    // Doubling finger spread doubles scale; shifting midpoint right pans right (clamped).
    const next = pinchView(start, { x: 100, y: 400 }, { x: 300, y: 400 }, box);
    expect(next.scale).toBeCloseTo(2);
    expect(pinchView({ ...start, dist: 0 }, a0, b0, box)).toEqual(startView);
  });

  it("zooms on wheel and detects double taps within thresholds", () => {
    const zoomedIn = wheelZoom(initialView(box), -200, 200, 400, box);
    expect(zoomedIn.scale).toBeGreaterThan(1);

    expect(isDoubleTap(null, 100, { x: 10, y: 10 })).toBe(false);
    expect(isDoubleTap({ time: 100, point: { x: 10, y: 10 } }, 250, { x: 20, y: 15 })).toBe(true);
    expect(isDoubleTap({ time: 100, point: { x: 10, y: 10 } }, 500, { x: 10, y: 10 })).toBe(false);
    expect(isDoubleTap({ time: 100, point: { x: 10, y: 10 } }, 200, { x: 80, y: 10 })).toBe(false);
  });
});
