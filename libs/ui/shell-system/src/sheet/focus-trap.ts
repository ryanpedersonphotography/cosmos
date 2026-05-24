/**
 * Hand-rolled focus-trap utility for `<Sheet>`.
 *
 * DUPLICATE of `src/dialog/focus-trap.ts` — kept here to honor the
 * sibling-isolation invariant (no primitive may import from another
 * primitive; share via `src/internal/`). When a third consumer needs this
 * utility, lift to `src/internal/focus-trap.ts` and update both Dialog
 * and Sheet's import paths in a focused follow-up.
 *
 * The tab-cycle uses modulo arithmetic: `(next + n) % n` wraps cleanly in
 * both directions (forward overflow → 0, backward underflow → n − 1).
 *
 * Scope: this module deliberately does NOT handle shadow-DOM traversal or
 * slot reparenting — neither is present in this codebase.
 *
 * Pure module — no React imports.
 */

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Returns every focusable descendant of `container` in document order,
 * filtered to visible elements. Visibility is checked via `offsetParent`
 * (null for `display: none` / detached subtrees) plus `aria-hidden`. jsdom
 * returns 0 for layout sizes — both checks work there.
 */
export function getFocusables(container: HTMLElement): HTMLElement[] {
  const all = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return all.filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.offsetParent === null && el.tagName !== 'BODY') {
      if (!el.isConnected) return false;
    }
    return true;
  });
}

/**
 * Installs a keyboard focus-trap on `container`. Returns a dispose
 * function the caller MUST invoke on unmount / close.
 *
 * Behavior:
 *   - `Tab` from the last focusable element wraps to the first.
 *   - `Shift+Tab` from the first focusable element wraps to the last.
 *   - `Tab` when no element inside the trap currently has focus → focus
 *     the first focusable (matches user expectation when the container
 *     itself had focus via the `tabIndex={-1}` fallback).
 *   - No-op when the container has zero focusables (caller is responsible
 *     for focusing the container fallback in that case).
 */
export function installFocusTrap(container: HTMLElement): () => void {
  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const focusables = getFocusables(container);
    if (focusables.length === 0) return;
    const active = container.ownerDocument.activeElement as HTMLElement | null;
    const currentIdx = active ? focusables.indexOf(active) : -1;
    const delta = event.shiftKey ? -1 : 1;
    const nextIdx =
      currentIdx === -1
        ? event.shiftKey
          ? focusables.length - 1
          : 0
        : (currentIdx + delta + focusables.length) % focusables.length;
    event.preventDefault();
    focusables[nextIdx]?.focus();
  }
  container.addEventListener('keydown', onKeyDown);
  return () => {
    container.removeEventListener('keydown', onKeyDown);
  };
}
