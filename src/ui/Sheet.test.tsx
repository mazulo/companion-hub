import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "./Sheet.tsx";

describe("Sheet", () => {
  beforeEach(() => {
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
    document.body.style.overflow = "";
  });

  it("opens, locks scroll, and releases scroll on close", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Sheet open={false} onClose={onClose} label="Test dialog">
        <p>Inside</p>
      </Sheet>,
    );
    expect(screen.queryByText("Inside")).toBeNull();
    expect(document.body.style.overflow).toBe("");

    rerender(
      <Sheet open={true} onClose={onClose} label="Test dialog">
        <p>Inside</p>
      </Sheet>,
    );
    expect(screen.getByText("Inside")).toBeTruthy();
    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <Sheet open={false} onClose={onClose} label="Test dialog">
        <p>Inside</p>
      </Sheet>,
    );
    expect(document.body.style.overflow).toBe("");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("calls onClose on cancel (Esc), native close, and backdrop click", () => {
    const onClose = vi.fn();
    const { container } = render(
      <Sheet open={true} onClose={onClose} label="Test dialog">
        <button type="button">Inner</button>
      </Sheet>,
    );
    const dialog = container.querySelector("dialog")!;

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Inner"));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);

    dialog.close();
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("keeps scroll locked when one of two stacked sheets closes", () => {
    const noop = vi.fn();
    const { rerender } = render(
      <>
        <Sheet open={true} onClose={noop} label="First">
          <p>First</p>
        </Sheet>
        <Sheet open={true} onClose={noop} label="Second">
          <p>Second</p>
        </Sheet>
      </>,
    );
    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <>
        <Sheet open={false} onClose={noop} label="First">
          <p>First</p>
        </Sheet>
        <Sheet open={true} onClose={noop} label="Second">
          <p>Second</p>
        </Sheet>
      </>,
    );
    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <>
        <Sheet open={false} onClose={noop} label="First">
          <p>First</p>
        </Sheet>
        <Sheet open={false} onClose={noop} label="Second">
          <p>Second</p>
        </Sheet>
      </>,
    );
    expect(document.body.style.overflow).toBe("");
  });
});
