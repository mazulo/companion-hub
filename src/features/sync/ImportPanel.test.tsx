import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { newEnvelope } from "@/core/progress/envelope.ts";
import type { KeyValueStorage } from "@/core/progress/repository.ts";
import demo from "@/data/games/example-demo.en.json";
import { ProgressStoreProvider, useProgress } from "@/hooks/ProgressStoreContext.tsx";
import { LocaleProvider } from "@/i18n/LocaleProvider.tsx";
import { guideSchema } from "@/types/guide.schema.ts";
import { type ExportFile, PROGRESS_SCHEMA_VERSION } from "@/types/progress.schema.ts";
import { ImportPanel } from "./ImportPanel.tsx";

const guide = guideSchema.parse(demo);

function memory(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function DoneCount() {
  const cards = useProgress((s) => s.data.cards);
  return <output data-testid="done-count">{Object.values(cards).filter(Boolean).length}</output>;
}

describe("ImportPanel", () => {
  beforeEach(() => {
    window.localStorage.setItem("companion_hub:v1:locale", "en");
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("previews known and unknown games from pasted text and applies on confirm", () => {
    const storage = memory();
    const validEnv = newEnvelope(guide.meta.version);
    validEnv.updatedAt = "2026-12-06T10:00:00.000Z";
    validEnv.data.cards["c-first-bench"] = true;
    validEnv.data.cards["c-dash-cloak"] = true;

    const payload: ExportFile = {
      app: "companion-hub",
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      exportedAt: "2026-12-06T10:00:00.000Z",
      games: {
        "example-demo.en": validEnv,
        "unknown-game.en": newEnvelope("1.0.0"),
      },
    };

    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={storage}>
          <DoneCount />
          <ImportPanel storage={storage} installedKeys={["example-demo.en"]} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    expect(screen.getByTestId("done-count").textContent).toBe("0");

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: `Here is my save:\n${JSON.stringify(payload)}\nThanks!` } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(screen.getByText("2 games in the file:")).toBeTruthy();
    expect(screen.getByText(/example-demo\.en · 2026-12-06/)).toBeTruthy();
    expect(screen.getByText(/unknown-game\.en.*not installed, will be skipped/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Overwrite progress" }));

    expect(screen.getByTestId("done-count").textContent).toBe("2");
    expect(screen.getByText("1 imported, 1 skipped.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Overwrite progress" })).toBeNull();
  });

  it("reports invalid JSON and clears preview when input changes", () => {
    const storage = memory();

    render(
      <LocaleProvider>
        <ProgressStoreProvider guide={guide} storage={storage}>
          <ImportPanel storage={storage} installedKeys={["example-demo.en"]} />
        </ProgressStoreProvider>
      </LocaleProvider>,
    );

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "not valid json" } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(screen.getByText("No valid progress JSON found.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Overwrite progress" })).toBeNull();
  });
});
