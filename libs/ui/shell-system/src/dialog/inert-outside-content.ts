/**
 * Applies the chosen A18 strategy (`inert` attribute, with `aria-hidden`
 * fallback when the platform doesn't support `inert`) to every sibling of
 * the dialog element while it is open; restores on close.
 *
 * # A18 resolution — outside-content inertness strategy
 *
 * The roadmap leaves the choice intentionally ambiguous between three
 * options (`docs/roadmap-ide-behaviors.md:494-498`):
 *
 *   1. **`inert` attribute** — modern (Chrome 102+, Safari 15.5+,
 *      Firefox 112+); blocks focus AND interaction at the platform level.
 *   2. **`aria-hidden`** — older; blocks AT screen readers but NOT focus
 *      or interaction. Requires the hand-rolled focus-trap to be the only
 *      barrier (worse defense-in-depth).
 *   3. **Hybrid** — `inert` when supported, `aria-hidden` fallback.
 *
 * Phase 1.5 picks **option 3 (hybrid)**: `inert` when the runtime
 * exposes it (`'inert' in HTMLElement.prototype`), otherwise
 * `aria-hidden="true"` as a graceful degradation. Probe finding:
 * Chrome 102 / Safari 15.5 / Firefox 112 — Playwright-pinned browsers
 * all support `inert`, so the fallback only fires on older runtime
 * environments (server-rendered HTML hydrated by an older webview, an
 * old jsdom, etc.). Trade-off vs. always-`inert`: the feature detect
 * costs one constant lookup per dialog open; the safety it buys for
 * older runtimes is unconditional.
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
 * Stable hook class on the dialog's backdrop element. Elements carrying this
 * class are siblings of the dialog (they live inside the same Fragment in
 * `<Dialog>`) but must NOT be made inert — the backdrop's click handler is
 * the dismissal contract and inert would suppress it. The check is by
 * className rather than data-attribute so consumers can't accidentally
 * defeat it by passing a custom data-attr through.
 */
const BACKDROP_CLASS = 'shell-dialog-backdrop';

/**
 * Applies inertness to every sibling of `dialog`. Returns a restore function
 * the caller MUST invoke on unmount / close.
 *
 * Behavior:
 *   - For each sibling whose `Node.ELEMENT_NODE` is set and that is NOT the
 *     dialog itself, set `inert` / `aria-hidden="true"`.
 *   - SKIP the dialog's own backdrop sibling (by `BACKDROP_CLASS`). The
 *     backdrop is part of the modal layer — making it inert would suppress
 *     its dismissal click handler. The dialog and its backdrop both live
 *     inside the same `<Dialog>` Fragment, so they are siblings under the
 *     consumer's parent element; the consumer's siblings are the real
 *     "outside content" we need to inert.
 *   - Skip siblings that already had the attribute set — restore must not
 *     blow away the consumer's pre-existing state. We record per-sibling
 *     whether we applied the change so the restore only un-sets nodes we
 *     touched.
 *   - When the dialog has no parent (orphan node, mid-detach), no-op.
 *   - StrictMode-safe: each call captures the EXACT set of siblings it
 *     mutated, so paired install/dispose calls leave no leaked inert state.
 */
export function applyInertToSiblings(dialog: HTMLElement): () => void {
  const parent = dialog.parentElement;
  if (!parent) {
    // Orphan node — nothing to inert, nothing to restore.
    return () => undefined;
  }
  const strategy = getInertStrategy();
  const touched: HTMLElement[] = [];

  for (const child of Array.from(parent.children)) {
    if (child === dialog) continue;
    if (!(child instanceof HTMLElement)) continue;
    if (child.classList.contains(BACKDROP_CLASS)) continue;
    if (strategy === 'inert') {
      // Only mutate if not already inert — protects consumer state.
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
