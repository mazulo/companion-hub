import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "./cn.ts";
import { acquireScrollLock } from "./scrollLock.ts";

export type SheetVariant = "sheet" | "fullscreen";

const VARIANTS: Record<SheetVariant, string> = {
  sheet:
    "m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-obsidian-700 bg-obsidian-900 p-0 text-gray-100 backdrop:bg-black/70 sm:m-auto sm:max-w-lg sm:rounded-3xl",
  fullscreen: "m-0 h-dvh max-h-none w-full max-w-none bg-obsidian-950 p-0 text-gray-100 backdrop:bg-black",
};

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  variant?: SheetVariant;
  closeOnBackdrop?: boolean;
  label?: string | undefined;
  labelledBy?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
};

/** Native dialog wrapper driven by close/cancel events, with ref-counted body scroll lock. */
export function Sheet({
  open,
  onClose,
  variant = "sheet",
  closeOnBackdrop = variant === "sheet",
  label,
  labelledBy,
  className,
  children,
}: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  openRef.current = open;
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      const release = acquireScrollLock();
      const onClick = (event: MouseEvent) => {
        if (closeOnBackdrop && event.target === dialog) onCloseRef.current();
      };
      dialog.addEventListener("click", onClick);
      return () => {
        dialog.removeEventListener("click", onClick);
        release();
      };
    }
    if (dialog.open) dialog.close();
    return undefined;
  }, [open, closeOnBackdrop]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onCloseRef.current();
      }}
      onClose={() => {
        if (openRef.current) onCloseRef.current();
      }}
      className={cn(VARIANTS[variant], className)}
    >
      {open && children}
    </dialog>
  );
}
