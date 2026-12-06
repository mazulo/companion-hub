import { describe, expect, it } from "vitest";
import { formatHash, parseHash, type Route } from "./routes.ts";

describe("router", () => {
  it("parses home for empty or unknown hashes", () => {
    expect(parseHash("")).toEqual({ name: "home" });
    expect(parseHash("#/whatever")).toEqual({ name: "home" });
    expect(parseHash("#/g/")).toEqual({ name: "home" });
  });

  it("defaults to the guide tab", () => {
    expect(parseHash("#/g/example-demo.pt-BR")).toEqual({ name: "game", key: "example-demo.pt-BR", tab: "guide" });
    expect(parseHash("#/g/example-demo.pt-BR/bogus")).toMatchObject({ tab: "guide" });
  });

  it("round-trips card, area and resume params", () => {
    const routes: Route[] = [
      { name: "home" },
      { name: "game", key: "example-demo.en", tab: "guide", card: "c-elevator" },
      { name: "game", key: "example-demo.en", tab: "guide", resume: "CH1_example-demo.en_cp-got-dash" },
      { name: "game", key: "example-demo.en", tab: "atlas", area: "ember-halls" },
      { name: "game", key: "example-demo.en", tab: "trackers" },
    ];
    for (const route of routes) expect(parseHash(formatHash(route))).toEqual(route);
  });
});
