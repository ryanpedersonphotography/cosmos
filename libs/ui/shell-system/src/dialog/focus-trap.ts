/**
 * Hand-rolled focus-trap utility for `<Dialog>`.
 *
 * Per AGENTS.md:20 there is no Radix / Headless UI / Ariakit / react-aria
 * dependency — this is the load-bearing keyboard-trap implementation. The
 * tab-cycle uses modulo arithmetic lifted from
 * `src/panel/panel-context-menu-default.tsx:134`, where the same pattern
 * powers the menu's arrow-key navigation: `(next + n) % n` wraps cleanly in
 * both directions (forward overflow → 0, backward underflow → n − 1).
 *
 * Scope: this module deliberately does NOT handle shadow-DOM traversal or
 * slot reparenting — neither is present in this codebase. The HARD CAP
 * documented in the roadmap (~100 LOC) reflects that.
 *
 * Pure module — no React imports.
 */

/**
 * Selector matching every element treated as "focusable" for focus-trap
 * cycling. Mirrors the canonical "what can Tab land on" list — links with
 * `href`, non-disabled form controls, anything with an explicit non-negative
 * tabindex. `[tabindex="-1"]` is excluded so containers like the dialog
 * itself don't appear in the cycle (the container is the fallback focus
 * target when nothing else is focusable; it should not be in the rotation).
 */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Returns every focusable descendant of `container` in document order,
 * filtered to visible elements. Visibility is checked via `offsetParent`
 * (null for `display: none` / detached subtrees) plus `aria-hidden` so
 * consumers can hide subtrees from the trap without removing them from
 * the DOM. jsdom returns 0 for layout sizes — both checks work there.
 */
export function getFocusables(container: HTMLElement): HTMLElement[] {
  const all = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return all.filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    // offsetParent is null for display:none, detached nodes, and
    // fixed-positioned elements outside <body>. In jsdom both branches
    // return a truthy value for visible elements; the check is cheap and
    // protects against trapping into invisible focusables.
    if (el.offsetParent === null && el.tagName !== 'BODY') {
      // Edge case: the container itself may be position: fixed, in which
      // case its descendants also report offsetParent === null in some
      // browsers. Fall back to checking the element is connected.
      if (!el.isConnected) return false;
    }
    return true;
  });
}

/**
 * Installs a keyboard focus-trap on `container`. Returns a dispose function
 * the caller MUST invoke on unmount / close.
 *
 * Behavior:
 *   - `Tab` from the last focusable element wraps to the first.
 *   - `Shift+Tab` from the first focusable element wraps to the last.
 *   - `Tab` when no element inside the trap currently has focus → focus the
 *     first focusable (matches user expectation when the container itself
 *     had focus via the `tabIndex={-1}` fallback).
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
    // currentIdx === -1 means focus is on the container itself or outside
    // the trap entirely. Tab → focus the first focusable; Shift+Tab → last.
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
