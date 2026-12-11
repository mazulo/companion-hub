import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocaleOverride, LocaleProvider, useLocale } from "./LocaleProvider.tsx";

function Probe() {
  const { locale, t } = useLocale();
  return (
    <p>
      {locale}:{t.guide.missable}
    </p>
  );
}

describe("LocaleOverride", () => {
  beforeEach(() => {
    window.localStorage.setItem("companion_hub:v1:locale", "en");
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("matches a supported guide language without overwriting saved locale", () => {
    const { unmount } = render(
      <LocaleProvider>
        <LocaleOverride language="pt-BR">
          <Probe />
        </LocaleOverride>
      </LocaleProvider>,
    );

    expect(screen.getByText("pt-BR:Perdível")).toBeTruthy();
    expect(document.documentElement.lang).toBe("pt-BR");
    expect(window.localStorage.getItem("companion_hub:v1:locale")).toBe("en");

    unmount();
    expect(document.documentElement.lang).toBe("en");
  });

  it("falls back to the app locale when the guide language is unsupported", () => {
    render(
      <LocaleProvider>
        <LocaleOverride language="ja">
          <Probe />
        </LocaleOverride>
      </LocaleProvider>,
    );

    expect(screen.getByText("en:Missable")).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });
});
