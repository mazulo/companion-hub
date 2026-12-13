import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KeyValueStorage } from "@/core/progress/repository.ts";
import demo from "@/data/games/example-demo.en.json";
import { ProgressStoreProvider } from "@/hooks/ProgressStoreContext.tsx";
import { LocaleProvider } from "@/i18n/LocaleProvider.tsx";
import { guideSchema } from "@/types/guide.schema.ts";
import { GuideTab } from "./GuideTab.tsx";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("GuideTab", () => {
  beforeEach(() => {
    window.localStorage.setItem("companion_hub:v1:locale", "en");
    Element.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
      root = null;
      rootMargin = "";
      scrollMargin = "";
      thresholds = [];
    };
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    Reflect.deleteProperty(window, "matchMedia");
  });

  it("opens and closes card details and toggles card completion", () => {
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <GuideTab onOpenMap={vi.fn()} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    const toggle = screen.getByRole("button", { name: /Activate the first bench/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/Sit on the bench to save/)).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    const checkbox = screen.getByRole("checkbox", {
      name: 'Mark "Activate the first bench" as done',
    }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
  });

  it("syncs parent card and subtasks when toggling either side", () => {
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <GuideTab onOpenMap={vi.fn()} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Buy the merchant's lantern/ }));

    const parent = screen.getByRole("checkbox", {
      name: 'Mark "Buy the merchant\'s lantern" as done',
    }) as HTMLInputElement;
    const sub1 = screen.getByRole("checkbox", { name: "Lantern" }) as HTMLInputElement;
    const sub2 = screen.getByRole("checkbox", { name: "Area map" }) as HTMLInputElement;
    const sub3 = screen.getByRole("checkbox", { name: "Simple key" }) as HTMLInputElement;

    expect(parent.checked).toBe(false);
    fireEvent.click(sub1);
    fireEvent.click(sub2);
    expect(parent.checked).toBe(false);
    expect(screen.getByText("2/3")).toBeTruthy();

    fireEvent.click(sub3);
    expect(screen.getByText("3/3")).toBeTruthy();
    expect(parent.checked).toBe(true);

    // Unchecking any subtask unchecks the parent card.
    fireEvent.click(sub2);
    expect(screen.getByText("2/3")).toBeTruthy();
    expect(parent.checked).toBe(false);

    // Checking the parent card checks all remaining subtasks.
    fireEvent.click(parent);
    expect(screen.getByText("3/3")).toBeTruthy();
    expect(parent.checked).toBe(true);
    expect(sub1.checked).toBe(true);
    expect(sub2.checked).toBe(true);
    expect(sub3.checked).toBe(true);

    // Unchecking the parent card when all subtasks are checked clears all subtasks.
    fireEvent.click(parent);
    expect(within(parent.closest("article")!).getByText("0/3")).toBeTruthy();
    expect(parent.checked).toBe(false);
    expect(sub1.checked).toBe(false);
    expect(sub2.checked).toBe(false);
    expect(sub3.checked).toBe(false);
  });

  it("shows Continue here once progress exists and opens the next open card", () => {
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <GuideTab onOpenMap={vi.fn()} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    expect(screen.queryByRole("button", { name: /Continue here/ })).toBeNull();

    fireEvent.click(screen.getByRole("checkbox", { name: 'Mark "Activate the first bench" as done' }));
    const cont = screen.getByRole("button", { name: /Continue here/ });
    expect(cont.textContent).toContain("Get the Dash Cloak");

    fireEvent.click(cont);
    const dashToggle = screen.getByRole("button", { name: /Get the Dash Cloak/, expanded: true });
    expect(dashToggle).toBeTruthy();
  });

  it("opens the lazy full walkthrough sheet, renders prose and headings, and links to the map", async () => {
    const onOpenMap = vi.fn();
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <GuideTab onOpenMap={onOpenMap} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Buy the merchant's lantern/ }));
    fireEvent.click(screen.getByRole("button", { name: /Read full walkthrough/ }));

    const dialog = await screen.findByRole("dialog", { name: /Buy the merchant's lantern/ });
    expect(within(dialog).getByText(/Start at the/)).toBeTruthy();
    expect(within(dialog).getByText("Before leaving")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /View map: Hollow Market/ }));
    expect(onOpenMap).toHaveBeenCalledWith("hollow-market");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders the walkthrough in a side-by-side aside panel on desktop widths", async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });

    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <GuideTab onOpenMap={vi.fn()} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Buy the merchant's lantern/ }));
    fireEvent.click(screen.getByRole("button", { name: /Read full walkthrough/ }));

    const aside = await screen.findByRole("complementary", { name: /Buy the merchant's lantern/ });
    expect(within(aside).getByText("Before leaving")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(within(aside).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("complementary", { name: /Buy the merchant's lantern/ })).toBeNull();
  });
});
