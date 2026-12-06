import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KeyValueStorage } from "@/core/progress/repository.ts";
import demo from "@/data/games/example-demo.en.json";
import { ProgressStoreProvider, useProgress } from "@/hooks/ProgressStoreContext.tsx";
import { LocaleProvider } from "@/i18n/LocaleProvider.tsx";
import { guideSchema } from "@/types/guide.schema.ts";
import { ResumeSheet } from "./ResumeSheet.tsx";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function StateProbe() {
  const data = useProgress((s) => s.data);
  const doneIds = Object.entries(data.cards)
    .filter(([, v]) => v)
    .map(([id]) => id)
    .sort()
    .join(",");
  return (
    <div>
      <output data-testid="done">{doneIds}</output>
      <output data-testid="onboarded">{String(data.ui.onboarded)}</output>
    </div>
  );
}

describe("ResumeSheet", () => {
  beforeEach(() => {
    window.localStorage.setItem("companion_hub:v1:locale", "en");
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    document.body.style.overflow = "";
  });

  it("walks a player from welcome to checkpoint pick and missables review", () => {
    const onClose = vi.fn();
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <StateProbe />
          <ResumeSheet open={true} initialMode="welcome" onClose={onClose} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Already playing" }));
    fireEvent.click(screen.getByRole("button", { name: /Bought the lantern/ }));

    expect(screen.getByText("This marks 2 cards as done.")).toBeTruthy();
    expect(screen.getByText("Buy the merchant's lantern")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Missed" }));
    expect(screen.getByText("This marks 3 cards as done.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Done or missed" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("done").textContent).toBe("c-dash-cloak,c-first-bench,c-merchant-lantern");
    expect(screen.getByTestId("onboarded").textContent).toBe("true");
  });

  it("applies a pasted resume code and reports unknown extra IDs", () => {
    const onClose = vi.fn();
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <StateProbe />
          <ResumeSheet
            open={true}
            initialMode="pick"
            initialCode="CH1_example-demo.en_cp-got-dash_c-gate-chest.c-removed"
            onClose={onClose}
          />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    expect(screen.getByText("1 item not found in this guide.")).toBeTruthy();
    expect(screen.getByText("This marks 3 cards as done.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Apply checkpoint" }));

    expect(screen.getByTestId("done").textContent).toBe("c-dash-cloak,c-first-bench,c-gate-chest");
  });

  it("shows an out-of-date message and falls back to the picker for invalid or wrong-guide codes", () => {
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <ResumeSheet open={true} initialMode="pick" initialCode="CH1_other-game.en_cp-one" onClose={vi.fn()} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    expect(screen.getByText(/This code is out of date/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Got the Dash Cloak/ })).toBeTruthy();
  });
});
