import { afterEach, describe, expect, it } from "vitest";
import { acquireScrollLock } from "./scrollLock.ts";

describe("acquireScrollLock", () => {
  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("locks body overflow and restores the previous value on release", () => {
    document.body.style.overflow = "auto";
    const release = acquireScrollLock();
    expect(document.body.style.overflow).toBe("hidden");

    release();
    expect(document.body.style.overflow).toBe("auto");
  });

  it("keeps scrolling locked until every overlapping lock releases", () => {
    const first = acquireScrollLock();
    const second = acquireScrollLock();
    expect(document.body.style.overflow).toBe("hidden");

    first();
    expect(document.body.style.overflow).toBe("hidden");

    second();
    expect(document.body.style.overflow).toBe("");
  });

  it("ignores repeated release calls from the same handle", () => {
    const first = acquireScrollLock();
    const second = acquireScrollLock();

    first();
    first();
    expect(document.body.style.overflow).toBe("hidden");

    second();
    expect(document.body.style.overflow).toBe("");
  });
});
