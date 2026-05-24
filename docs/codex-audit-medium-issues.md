# Codex Audit — Medium-Severity Issues (2026-05-21)

Issues identified by adversarial Codex scan. Not blocking but should be addressed.

---

## M1. Storybook preview.ts missing preset.css import

**File:** `apps/storybook-host/.storybook/preview.ts`
**Issue:** Shell token styles (colors, spacing, typography) are not globally imported. All stories render without the shell design system.
**Fix:** Add `import '@cosmos/shell-system/preset.css'` and `import 'dockview-react/dist/styles/dockview.css'` at the top of preview.ts.

## M2. Storybook missing global decorator for shell classes

**File:** `apps/storybook-host/.storybook/preview.ts`
**Issue:** No decorator applies `shell-theme-default shell-mode-dark shell-style-voyager` classes to the story canvas. Primitives that depend on CSS custom properties from theme/mode/style classes render with broken styling.
**Fix:** Add a global decorator:

```ts
decorators: [
  (Story) => (
    <div className="shell-theme-default shell-mode-dark shell-style-voyager">
      <Story />
    </div>
  ),
],
```

## M3. Stories import from relative paths instead of package barrels

**Files:** All `*.stories.tsx` in `libs/ui/shell-system/src/` and `libs/ui/tree-view/src/`
**Issue:** Stories import from `'./index'`, `'../panel'`, etc. instead of `'@cosmos/shell-system'` and `'@cosmos/tree-view'`. This tests internal file structure, not the public API surface. If internals are refactored, stories break even though the public API didn't change.
**Fix:** Rewrite imports to use the package barrel (e.g. `import { Panel, Toolbar } from '@cosmos/shell-system'`).
**Trade-off:** Package barrel imports require the lib to be built first (dist must exist). Relative imports work in dev without building. Consider using tsconfig path aliases that resolve to source in Storybook's Vite config.

## M4. tree-view package.json missing React peer dependencies

**File:** `libs/ui/tree-view/package.json`
**Issue:** No `peerDependencies` declared for `react` or `react-dom`. Consumers won't get peer-dep warnings and may accidentally bundle duplicate React instances.
**Fix:** Add to package.json:

```json
"peerDependencies": {
  "react": "^18.0.0 || ^19.0.0",
  "react-dom": "^18.0.0 || ^19.0.0"
}
```

## M5. Shell primitives import sibling internals directly

**Files:** `libs/ui/shell-system/src/dialog/use-dialog.ts:3`, `libs/ui/shell-system/src/disclosure/shell-region-toggle.tsx:3`
**Issue:** These files import from sibling primitive internal paths (e.g. `import { useDisclosure } from '../disclosure/use-disclosure'`) instead of through the sibling's barrel export (`'../disclosure'`). Creates fragile coupling to internal file layout.
**Fix:** Import from sibling barrels (`import { useDisclosure } from '../disclosure'`) or move truly shared internals to `src/internal/`.
**Note:** This is in the shell-system core — changes here need careful testing against the full test suite.

## M6. PanelAction story used wrong prop name

**File:** `libs/ui/shell-system/src/panel/panel.stories.tsx:56`
**Issue:** Used `label="Add file"` but PanelAction requires `aria-label`.
**Status:** FIXED in this session.
