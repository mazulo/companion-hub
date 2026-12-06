import { describe, expect, it } from "vitest";
import { MAX_SCALE, fitSize, initialView, panBy, toggleZoom, zoomAt, type Box } from "./panZoom.ts";

// 1600x1000 image in a 400x800 portrait viewport fits to 400x250.
const box: Box = { viewW: 400, viewH: 800, ...fitSize(1600, 1000, 400, 800) };

describe("panZoom", () => {
  it("fits and centers the image", () => {
    expect(box).toMatchObject({ baseW: 400, baseH: 250 });
    expect(initialView(box)).toEqual({ scale: 1, x: 0, y: 275 });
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
});
