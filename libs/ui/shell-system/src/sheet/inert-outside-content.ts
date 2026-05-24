/**
 * Applies an `inert` attribute (with `aria-hidden` fallback when the
 * platform doesn't support `inert`) to every sibling of the sheet
 * element while it is open; restores on close.
 *
 * DUPLICATE of `src/dialog/inert-outside-content.ts` — kept here to honor
 * the sibling-isolation invariant (no primitive may import from another
 * primitive; share via `src/internal/`). The only difference from the
 * Dialog version is the BACKDROP_CLASS constant. When a third consumer
 * needs this utility, lift to `src/internal/inert-outside-content.ts`
 * with the backdrop class as a parameter, and update both Dialog and
 * Sheet's import paths in a focused follow-up.
 *
 * Hybrid strategy: `inert` when supported, `aria-hidden` fallback.
 * Playwright-pinned browsers (Chrome 102+, Safari 15.5+, Firefox 112+)
 * all support `inert`; the fallback only fires on older runtime
 * environments.
 *
 * Pure module — no React imports.
 */

const INERT_SUPPORTED = typeof HTMLElement !== 'undefined' && 'inert' in HTMLElement.prototype;

/**
 * Returns the canonical strategy resolved at module-load time. Exposed so
 * tests can pin the active strategy without re-implementing the detect.
 */
export function getInertStrategy(): 'inert' | 'aria-hidden' {
  return INERT_SUPPORTED ? 'inert' : 'aria-hidden';
}

/**
 * Stable hook class on the sheet's backdrop element. Elements carrying
 * this class are siblings of the sheet (they live inside the same
 * Fragment in `<Sheet>`) but must NOT be made inert — the backdrop's
 * click handler is the dismissal contract.
 */
const BACKDROP_CLASS = 'shell-sheet-backdrop';

/**
 * Applies inertness to every sibling of `sheet`. Returns a restore
 * function the caller MUST invoke on unmount / close.
 *
 * Behavior:
 *   - For each sibling whose `Node.ELEMENT_NODE` is set and that is NOT
 *     the sheet itself, set `inert` / `aria-hidden="true"`.
 *   - SKIP the sheet's own backdrop sibling (by `BACKDROP_CLASS`). The
 *     backdrop is part of the modal layer — making it inert would
 *     suppress its dismissal click handler.
 *   - Skip siblings that already had the attribute set — restore must
 *     not blow away the consumer's pre-existing state.
 *   - When the sheet has no parent (orphan node, mid-detach), no-op.
 *   - StrictMode-safe: each call captures the EXACT set of siblings it
 *     mutated, so paired install/dispose calls leave no leaked inert
 *     state.
 */
export function applyInertToSiblings(sheet: HTMLElement): () => void {
  const parent = sheet.parentElement;
  if (!parent) {
    return () => undefined;
  }
  const strategy = getInertStrategy();
  const touched: HTMLElement[] = [];

  for (const child of Array.from(parent.children)) {
    if (child === sheet) continue;
    if (!(child instanceof HTMLElement)) continue;
    if (child.classList.contains(BACKDROP_CLASS)) continue;
    if (strategy === 'inert') {
      const alreadyInert = (child as unknown as { inert?: boolean }).inert === true;
      if (alreadyInert) continue;
      (child as unknown as { inert: boolean }).inert = true;
      touched.push(child);
    } else {
      if (child.getAttribute('aria-hidden') === 'true') continue;
      child.setAttribute('aria-hidden', 'true');
      touched.push(child);
    }
  }

  return () => {
    for (const el of touched) {
      if (strategy === 'inert') {
        (el as unknown as { inert: boolean }).inert = false;
      } else {
        el.removeAttribute('aria-hidden');
      }
    }
  };
}
