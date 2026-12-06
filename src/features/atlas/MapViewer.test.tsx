import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider.tsx";
import { MapViewer } from "./MapViewer.tsx";

describe("MapViewer", () => {
  beforeEach(() => {
    window.localStorage.setItem("companion_hub:v1:locale", "en");
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    document.body.style.overflow = "";
    vi.restoreAllMocks();
  });

  it("lays out the map at natural 1600x1000 size and scales down to fit, staying crisp at 6x", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 400,
      height: 800,
      top: 0,
      left: 0,
      right: 400,
      bottom: 800,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    render(
      <LocaleProvider>
        <MapViewer title="Sunken Gate" src="/maps/example-demo/sunken-gate.svg" onClose={vi.fn()} />
      </LocaleProvider>,
    );

    const img = screen.getByAltText("Map: Sunken Gate") as HTMLImageElement;
    Object.defineProperty(img, "naturalWidth", { value: 1600 });
    Object.defineProperty(img, "naturalHeight", { value: 1000 });
    fireEvent.load(img);

    expect(screen.getByRole("img", { name: "Map: Sunken Gate" })).toBe(img);

    expect(img.style.width).toBe("1600px");
    expect(img.style.height).toBe("1000px");
    expect(img.style.transform).toBe("translate3d(0px, 275px, 0px) scale(0.25)");

    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    for (let i = 0; i < 6; i++) fireEvent.click(zoomIn);

    // At MAX_SCALE (6x), transform scale is 6 * 0.25 = 1.5 while layout remains natural 1600x1000.
    expect(img.style.width).toBe("1600px");
    expect(img.style.height).toBe("1000px");
    expect(img.style.transform).toContain("scale(1.5)");

    fireEvent.click(screen.getByRole("button", { name: "Reset zoom" }));
    expect(img.style.transform).toBe("translate3d(0px, 275px, 0px) scale(0.25)");
  });
});
