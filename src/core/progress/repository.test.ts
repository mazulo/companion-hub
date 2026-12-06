import { afterEach, describe, expect, it, vi } from "vitest";

// appStorage caches its choice per module, so each case loads a fresh copy.
const load = async () => {
  vi.resetModules();
  return import("./repository.ts");
};

afterEach(() => vi.restoreAllMocks());

describe("appStorage", () => {
  it("uses localStorage when the browser allows it, and always returns the same one", async () => {
    const { appStorage } = await load();
    expect(appStorage()).toBe(window.localStorage);
    expect(appStorage()).toBe(appStorage());
  });

  it("falls back to one shared in-memory store when localStorage is blocked", async () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const { appStorage } = await load();
    const storage = appStorage();
    storage.setItem("k", "v");
    expect(appStorage().getItem("k")).toBe("v");
  });

  it("memory storage removes items", async () => {
    const { memoryStorage } = await load();
    const storage = memoryStorage();
    storage.setItem("k", "v");
    storage.removeItem("k");
    expect(storage.getItem("k")).toBeNull();
  });
});
