import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary.tsx";

function Boom({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error("boom");
  return <p>Healthy screen</p>;
}

describe("ErrorBoundary", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("catches render errors and recovers when the user goes back", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onReset = vi.fn();
    let shouldThrow = true;

    const { rerender } = render(
      <ErrorBoundary title="Crashed" message="Progress is safe." actionLabel="Back" onReset={onReset}>
        <Boom shouldThrow={shouldThrow} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("heading", { name: "Crashed" })).toBeTruthy();
    expect(screen.getByText("Progress is safe.")).toBeTruthy();

    shouldThrow = false;
    rerender(
      <ErrorBoundary title="Crashed" message="Progress is safe." actionLabel="Back" onReset={onReset}>
        <Boom shouldThrow={shouldThrow} />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Healthy screen")).toBeTruthy();
  });
});
