import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KeyValueStorage } from "@/core/progress/repository.ts";
import demo from "@/data/games/example-demo.en.json";
import { ProgressStoreProvider } from "@/hooks/ProgressStoreContext.tsx";
import { LocaleProvider } from "@/i18n/LocaleProvider.tsx";
import { guideSchema } from "@/types/guide.schema.ts";
import { LlmExportSheet } from "./LlmExportSheet.tsx";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("LlmExportSheet", () => {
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
    vi.restoreAllMocks();
  });

  it("defaults to spoiler-safe on zero-spoiler guides, warns on full modes, and copies Markdown", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={memory()}>
          <LlmExportSheet open onClose={vi.fn()} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    const safeRadio = screen.getByRole("radio", { name: /Up to current progress/ }) as HTMLInputElement;
    expect(safeRadio.checked).toBe(true);
    expect(screen.queryByText(/includes future areas/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Copy Markdown" }));
    expect(await screen.findByText("Copied!")).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("STRICT NO SPOILERS (zero)"));
    expect(writeText).toHaveBeenCalledWith(expect.not.stringContaining("Take the elevator down"));

    fireEvent.click(screen.getByRole("radio", { name: /Full guide \(complete \.md\)/ }));
    expect(screen.getByText(/includes future areas/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Copy Markdown" }));
    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining("Take the elevator down"));
  });
});
