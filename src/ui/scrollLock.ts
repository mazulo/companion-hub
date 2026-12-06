let locks = 0;
let savedOverflow = "";

/**
 * Locks body scrolling while at least one modal is open.
 * Ref-counted so overlapping dialogs restore the original overflow only after the last one closes.
 */
export function acquireScrollLock(): () => void {
  if (locks === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  locks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks === 0) {
      document.body.style.overflow = savedOverflow;
    }
  };
}
