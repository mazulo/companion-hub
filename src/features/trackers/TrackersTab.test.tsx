import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KeyValueStorage } from "@/core/progress/repository.ts";
import demo from "@/data/games/example-demo.en.json";
import { ProgressStoreProvider } from "@/hooks/ProgressStoreContext.tsx";
import { LocaleProvider } from "@/i18n/LocaleProvider.tsx";
import { guideSchema } from "@/types/guide.schema.ts";
import { TrackersTab } from "./TrackersTab.tsx";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("TrackersTab", () => {
  beforeEach(() => {
    window.localStorage.setItem("companion_hub:v1:locale", "en");
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("updates counters, checklists, and links missables to their card", () => {
    const onGoToCard = vi.fn();
    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <TrackersTab onGoToCard={onGoToCard} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    expect(screen.getByText("2 pending")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Go to card" })[0]!);
    expect(onGoToCard).toHaveBeenCalledWith("c-merchant-lantern");

    const dec = screen.getByRole("button", { name: "Decrease Mask Shards" }) as HTMLButtonElement;
    const inc = screen.getByRole("button", { name: "Increase Mask Shards" });
    expect(dec.disabled).toBe(true);
    fireEvent.click(inc);
    expect(dec.disabled).toBe(false);
    expect(screen.getByText("1/4")).toBeTruthy();

    fireEvent.click(dec);
    expect(dec.disabled).toBe(true);
    expect(screen.getByText("0/4")).toBeTruthy();

    const firstPainting = screen.getByRole("checkbox", { name: "Gate painting" }) as HTMLInputElement;
    expect(firstPainting.checked).toBe(false);
    fireEvent.click(firstPainting);
    expect(firstPainting.checked).toBe(true);
    expect(screen.getByText("1/3")).toBeTruthy();
  });
});
