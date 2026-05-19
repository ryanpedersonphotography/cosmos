# Roadmap — IDE-Style Behavior Primitives

**Status:** SHIPPED. All 6 phases (1.1 – 1.6) merged at commits `c5e0db1`, `6d13cba`, `8989440`, `5b2f723`, `0fc825e`, `78db12a`, plus post-run cleanup at `b54cc51`. Run artifacts archived to `.claude/orchestrate-roadmap/ide-behaviors-run-archive/`. The shipped primitives are exercised end-to-end in `examples/showcase/` and `tests/e2e-app/`. This file is the historical roadmap spec.
**Last updated:** 2026-05-19 (status header)

**Run:** ONE run, 6 phases (`useCommandRegistry` → `useKeybinding` → `useActiveView` → `useToast`/`<Toaster>` → `useDialog`/`<Dialog>` → `useTooltip`/`<Tooltip>`).
**Parent candidate:** [`docs/roadmap-interaction-primitives.md`](./roadmap-interaction-primitives.md) lines 697–754 ("Candidate: IDE-Style Behavior Primitives").
**Operating doc:** `.claude/orchestrate-roadmap/` (state.json, friction-notes.md, runner-book.md, skill-friction.md).
**Branch convention:** `phase/<id>-<short-name>` (e.g., `phase/1.1-use-command-registry`).
**Worktree convention:** `.claude/worktrees/phase-<id>-<short-name>/`.
**Base branch:** `master`.

---

## Decomposition rationale

The parent roadmap enumerates six orthogonal primitives in the candidate scope table (lines 720–728): command registry, keybinding hook, active-view tracking, toast, dialog, tooltip. Each is a distinct behavior category — none collapse cleanly into another — and the parent itself names a strict sequencing constraint (lines 738–742): `useCommandRegistry` first because keybindings, palette UI, context-menu items, and toolbar items all key off it; `useKeybinding` second; `useActiveView` third; toast / dialog / tooltip after, "in any order." This sub-roadmap honors that sequencing as a strict-sequential DAG (each phase depends on the prior phase's id) AND additionally declares that the three visual primitives (1.4 / 1.5 / 1.6) depend on the union of the three behavior primitives (1.1 + 1.2 + 1.3) — not on each other — to preserve the parent's "in any order" framing while keeping the DAG explicit.

The parent roadmap does NOT specify a command palette UI ("intentionally NOT a primitive here — it's a TOOL", line 744); we do not emit a phase for one. No design-grounds drops.

DAG:

```
1.1 ───┐
1.2 ───┼──→ 1.4
1.3 ───┼──→ 1.5
       └──→ 1.6
```

1.2 depends on 1.1 (keybindings invoke registered commands), 1.3 depends on 1.2 (active-view tracking is required before keybinding `when` clauses get sophisticated), and the three visual primitives depend on all three behavior primitives.

### Source-doc claims verified at Phase 0

All references in the parent candidate scope verify against this repo on this branch:

- **ADR-0002 type-erased tool registry** — `/Users/ryanpederson/Cosmos/shell-system/docs/ADR/0002-type-erased-tool-registry.md` exists.
- **`ToolDescriptor` / `ToolRegistry` / `ToolCatalog` pattern** — exported from `src/tool-catalog/`; `create-tool-registry.ts` is the canonical mirror for the new `useCommandRegistry` boundary.
- **`PanelAction` icon-only button** — `src/panel/panel-action.tsx` exports `PanelAction` with `aria-label: string` required, `icon?: React.ReactNode`, `asChild?: boolean`. The new `<Toaster>`/`<Dialog>`/`<Tooltip>` composition story can reuse this for trigger affordances.
- **`useShell()` ambient hook** — `src/shell/shell.tsx:62` exports `useShell()`. `useActiveView` does NOT mirror this; it lives in its own `<ActiveViewProvider>` and is independent of the shell layout context.
- **Motion tokens** — `--shell-dur-fast` (0.12s), `--shell-dur-med` (0.18s), `--shell-ease` (`cubic-bezier(0.2, 0.7, 0.3, 1)`) at `src/tokens/foundation.css:35-37`. NEW tokens (toast duration, dialog backdrop alpha, tooltip offset) go in hand-authored `tokens/foundation.json` → `pnpm run tokens` regen.
- **No Radix / Headless UI / Ariakit / react-aria deps** — verified by `grep -E '"@radix-ui|"@headlessui|"ariakit|"react-aria"' package.json` → zero hits. AGENTS.md:20 forbids new UI-lib deps; focus-trap, aria-modal, outside-click, anchored-positioning for `<Dialog>` / `<Tooltip>` are hand-rolled.
- **Existing eslint-disable counts** — `src/tool-catalog/types.ts` = 2, `src/dock-surface/dock-surface.tsx` = 3. The new `useCommandRegistry` boundary adds exactly ONE new such disable in 1.1; both existing counts stay unchanged.
- **`examples/starter-workspace`** — exists; demo target for visible smoke checks (1.4 / 1.5 / 1.6 keep starter-workspace edits minimal — single button per primitive — per the disclosure run precedent).
- **`tests/e2e-app/`** — exists; routes live in `tests/e2e-app/src/routes/`.

No source-doc drift was caught. (Recorded in `skill-friction.md`.)

### Unresolved spec forks (USER DECISION, deferred to executor v3 A18)

Per the kickoff plan, four ambiguities in the parent candidate scope are LEFT UNRESOLVED at the spec level; the executor resolves them in-phase via the A18 JSDoc escape hatch and documents the choice + trade-off in JSDoc on the affected export.

- **1.3 `useActiveView` focus model** — heuristic (`document.activeElement` watcher with a focus/blur listener) vs explicit opt-in (consumer passes `<Panel registersActiveView />` or calls a registration callback). Executor decides per A18; choices to consider: pure-heuristic, pure-explicit, hybrid (explicit registration with heuristic fallback). Document the choice + trade-off in JSDoc on `useActiveView`.
- **1.4 `<Toaster>` assertion-level criteria** — the parent doc says "`aria-live='polite'` (or `'assertive'` for errors)" without defining "errors." Executor decides per A18; choices to consider: always-`polite`, always-`assertive`, per-toast `level?: 'info' | 'warning' | 'error'` discriminator that maps to politeness, role-based (`role='alert'` for errors). Document the choice + trade-off in JSDoc on `useToast`.
- **1.5 `<Dialog>` inert strategy** — `inert` attribute on outside-content vs `aria-hidden` on outside-content. Executor decides per A18; choices to consider: `inert` (modern, blocks focus + interaction at the platform level), `aria-hidden` (older, blocks AT but not focus — requires hand-rolled focus-trap), hybrid (`inert` with `aria-hidden` fallback for older browsers). Document the choice + trade-off in JSDoc on `useDialog`.
- **1.6 `<Tooltip>` dismissal semantics** — escape-only / outside-click / blur / click-anywhere / any combination. Executor decides per A18; choices to consider: hover+focus to show, blur+pointer-leave to hide (minimal); ALSO escape-to-dismiss; ALSO click-outside-to-dismiss (rare for tooltips but seen in some IDE patterns). Document the choice + trade-off in JSDoc on `useTooltip`.

A fifth ambiguity in 1.1 (does `useCommandRegistry.register(descriptor)` return a cleanup function or do we expose a separate `unregister(id)` imperative pair?) is ALSO left for A18; executor decides per the consumer-convention precedent set by `useDisclosure` (which exposes a value-tuple plus imperative `show`/`hide`/`toggle` setters) and the React idiom of `useEffect(() => { register(...); return () => unregister(...); }, [])`.

---

# Phase 1.1 — `useCommandRegistry` + `<CommandContributor>`

Authors a type-erased registry primitive that mirrors `ToolCatalog` / `ToolRegistry` per ADR-0002. Foundational to 1.2 (keybindings invoke commands) and to any future command-palette UI tool. Hook + companion component for declarative contribution from React trees.

## Files to edit

- `src/commands/types.ts` — `CommandDescriptor<TArgs>`, `CommandRegistry`, `CommandCatalog`, `RegisterCommandOptions`, `UseCommandRegistryResult` (new).
- `src/commands/create-command-registry.ts` — factory; type-erased `Record<string, CommandDescriptor<any>>` at the registry boundary per ADR-0002 (one justified `eslint-disable @typescript-eslint/no-explicit-any` line, mirroring `src/tool-catalog/types.ts:1,N` and `src/dock-surface/dock-surface.tsx`) (new).
- `src/commands/use-command-registry.ts` — React hook returning `{ commands, register, unregister, run }` (or cleanup-returning `register` per A18 decision) (new).
- `src/commands/command-contributor.tsx` — `<CommandContributor command={descriptor} />` declarative companion that mounts → registers, unmounts → unregisters (new).
- `src/commands/command-registry-context.tsx` — React context + provider so multiple consumers (hooks, contributors, future palette UI) share one registry (new).
- `src/commands/index.ts` — module barrel (new).
- `src/index.ts` — append `useCommandRegistry`, `CommandContributor`, `createCommandRegistry`, type exports.
- `tests/use-command-registry.test.tsx` — vitest covering registration/unregistration, duplicate-id collision policy (mirror `createToolRegistry` warn semantics), `run()` arg passing + return Promise, ADR-0002 per-call narrowing at the consumer site.

## Files NOT to touch

- `src/tool-catalog/**` — Commands and Tools are sibling registries; do NOT cross-import. The two pattern-mirror each other but stay independent.
- `src/shell/**`, `src/panel/**`, `src/dock-surface/**` — out of scope.
- `src/tokens/**`, `tokens/foundation.json` — headless registry; no tokens needed.
- `examples/**` — no demo wiring in 1.1.
- `tests/e2e-app/**` — no e2e route in 1.1 (headless).
- `tsup.config.ts` — re-export from `src/index.ts` only; no new CSS bundle entry needed.

## Design constraints

- HEADLESS — no DOM, no CSS, no styling. Registry + a11y-agnostic semantics only.
- ADR-0002 type-erasure AT THE REGISTRY BOUNDARY: `CommandRegistry` stores `Record<commandId, CommandDescriptor<any>>` with ONE justified `eslint-disable @typescript-eslint/no-explicit-any`. Per-command type narrowing happens at the CALL SITE via `useCommandRegistry<MyArgs>('my.command').run(args)` or `registry.commands['my.command'].run(args as MyArgs)`. Mirror the `src/tool-catalog/types.ts` pattern verbatim — see ADR-0002 (`/Users/ryanpederson/Cosmos/shell-system/docs/ADR/0002-type-erased-tool-registry.md`) for the rationale.
- `CommandDescriptor<TArgs>` shape: `{ id: string; title: string; icon?: React.ReactNode; shortcut?: string; when?: () => boolean; run: (args: TArgs) => void | Promise<void>; }`. `when` is optional and pure (no side effects); the orchestrator hook does NOT call it — call-site UI (palette, keybinding, context menu) calls it before invoking `run`.
- Duplicate-id policy: mirror `createToolRegistry` — log a `[shell-system] useCommandRegistry: duplicate id 'X' — later wins.` dev warn (gated on `process.env.NODE_ENV !== 'production'`), later registration wins. NO throw.
- `register` API ambiguity (A18): the spec is ambiguous between `register(descriptor): () => void` (cleanup-returning, idiomatic for `useEffect`) and `register(descriptor): void` + separate `unregister(id): void` (imperative pair). Executor decides per A18; choices to consider: cleanup-returning ONLY (forces effect-driven contribution), imperative-pair ONLY, BOTH (cleanup returned, separate `unregister` also exposed). Document the choice + trade-off in JSDoc on `useCommandRegistry`.
- Identity stability — `register`, `unregister`, `run`, and the `commands` record must remain stable across re-renders unless a registration actually changed; consumers will pass these into memoized children.
- React 19: registrations from `<CommandContributor>` use `useEffect` for register/cleanup; do NOT use `useInsertionEffect` (that's for style insertion only). Do NOT use `use(promise)` — keep the API synchronous.
- No new UI-lib deps (AGENTS.md:20).

## Shape

```tsx
import { useCommandRegistry, CommandContributor, type CommandDescriptor } from 'shell-system';

const formatDoc: CommandDescriptor<{ uri: string }> = {
  id: 'editor.formatDocument',
  title: 'Format Document',
  shortcut: 'Shift+Alt+F',
  run: async ({ uri }) => { /* ... */ },
};

function Editor() {
  const { run } = useCommandRegistry();
  return (
    <>
      <CommandContributor command={formatDoc} />
      <button onClick={() => run('editor.formatDocument', { uri: 'file:///foo' })}>Format</button>
    </>
  );
}
```

## Verification

- `tests/use-command-registry.test.tsx`:
  - Registration: a `<CommandContributor command={d} />` mounted under the provider makes `d.id` appear in `commands`; unmount removes it. Idempotent (re-register same id with same descriptor reference is a no-op).
  - Duplicate-id collision: registering two descriptors with the same `id` fires the dev-mode warn and the LATER one wins (verify by inspecting `commands[id].title`).
  - `run(id, args)` returns the result of `descriptor.run(args)`; await-able when `run` returns a Promise.
  - Unknown-id `run` throws a descriptive error (`Error: useCommandRegistry: no command registered with id 'X'`).
  - ADR-0002 boundary smoke: `commands` is `Record<string, CommandDescriptor<any>>` at the type level (compile-time test, e.g. `// @ts-expect-error` cases) but per-command consumers narrow via `useCommandRegistry<TArgs>(id)` or explicit cast.
  - Identity stability: `register`, `unregister`, `run` references are stable across re-renders of the provider when no registration changed.
- `pnpm run ready` green.

## Probes

```json
[
  {
    "id": "tool-catalog-adr-0002-pattern",
    "prompt": "Read src/tool-catalog/types.ts and src/tool-catalog/create-tool-registry.ts. Report (a) the exact eslint-disable directive lines (verbatim, with surrounding type signature), (b) the registry storage shape (Record vs Map), (c) the duplicate-id collision policy. Output one line: 'PROBE-FINDING: tool-catalog-adr-0002-pattern — disable-comment=<verbatim> storage=<Record|Map> collision-policy=<warn-later-wins|throw|silent>'."
  },
  {
    "id": "use-disclosure-controlled-uncontrolled-shape",
    "prompt": "Read src/disclosure/use-disclosure.ts. Report the controlled/uncontrolled discriminator pattern: which prop name flips the hook into controlled mode, whether onChange fires in both modes, and how setOpen handles the controlled branch. Output one line: 'PROBE-FINDING: use-disclosure-controlled-uncontrolled-shape — controlled-flag=<prop> callback-fires-when-controlled=<yes|no> setOpen-guards=<yes|no>'."
  },
  {
    "id": "react-19-effect-cleanup-precedent",
    "prompt": "Search src/ for prior precedent on hooks that register-on-mount + unregister-on-unmount via useEffect cleanup. Read any such file. Output one line: 'PROBE-FINDING: react-19-effect-cleanup-precedent — precedent=<file:line> pattern=<cleanup-returning-register|imperative-pair|other>'. Default if none: 'precedent=none recommendation=cleanup-returning-register per React idiom'."
  },
  {
    "id": "command-registry-jsdoc-ambiguity-handling",
    "prompt": "Read ~/.claude/skills/orchestrate-roadmap/templates/executor.md Step 7 A18 paragraph. Report the exact phrasing the executor should use to document a spec-ambiguity resolution in JSDoc. Output one line: 'PROBE-FINDING: command-registry-jsdoc-ambiguity-handling — required-phrase=<verbatim or paraphrase> escalation-trigger=<load-bearing-criteria>'."
  },
  {
    "id": "register-return-cleanup-vs-imperative-pair",
    "prompt": "Look at how cosmos-creator and the e2e-app consume registries today: grep src/ and tests/ for usages that would be ergonomic with cleanup-returning `register` vs imperative `register`+`unregister`. Output one line: 'PROBE-FINDING: register-return-cleanup-vs-imperative-pair — usage-pattern=<effect-driven|imperative-driven|mixed> recommendation=<cleanup|imperative-pair|both>'."
  }
]
```

---

# Phase 1.2 — `useKeybinding({ key, command, when? })`

Authors a declarative hook that binds keyboard shortcuts to commands registered via 1.1. Composes with the command registry; introduces the FIRST global keydown surface in this codebase (verified: only `panel-context-menu-default.tsx` currently has `document.addEventListener`, and it's `pointerdown`, not `keydown`).

## Files to edit

- `src/keybindings/types.ts` — `KeybindingDescriptor`, `UseKeybindingOptions`, `KeyMatchResult` (new).
- `src/keybindings/parse-key.ts` — parses key strings (`'Cmd+Shift+P'`, `'Ctrl+S'`, `'Escape'`, `'Shift+Alt+F'`) into a normalized `KeyMatch` shape; handles platform-conditional `Cmd`/`Ctrl` (macOS `meta` vs Win/Linux `ctrl`) (new).
- `src/keybindings/match-event.ts` — pure function: given a parsed `KeyMatch` + a `KeyboardEvent`, returns whether the event matches (new).
- `src/keybindings/use-keybinding.ts` — React hook; installs a `keydown` listener on `window` (or a configured root, see Design constraints), runs `match-event` against active bindings, invokes the registered command via 1.1's `useCommandRegistry().run` (new).
- `src/keybindings/index.ts` — module barrel (new).
- `src/index.ts` — append `useKeybinding`, type exports.
- `tests/use-keybinding.test.tsx` — vitest covering key parsing, modifier normalization, platform conditionals, `when` clause gating, listener cleanup on unmount, command-not-found handling.

## Files NOT to touch

- `src/commands/**` — 1.1's registry is CONSUMED; do NOT modify it from 1.2.
- `src/shell/**`, `src/panel/**`, `src/dock-surface/**` — out of scope.
- `src/tokens/**`, `tokens/foundation.json` — headless; no tokens.
- `examples/**`, `tests/e2e-app/**` — no e2e route in 1.2 (headless; demo defer to 1.6 or a later run).
- `tsup.config.ts` — no new CSS file.

## Files-NOT-to-touch addenda

- `src/panel/panel-context-menu-default.tsx` — has an `addEventListener('pointerdown', ...)` for outside-click dismissal. Do NOT centralize or alter it from `useKeybinding`. `useKeybinding` handles `keydown` only.

## Design constraints

- HEADLESS — no DOM, no CSS, no styling.
- Listener target: install `keydown` on `window` by DEFAULT. Accept an optional `target?: HTMLElement | Document | Window` option for consumers who want a scoped binding (e.g., editor pane). Document target precedence in JSDoc.
- Modifier normalization: `Cmd+...` resolves to `metaKey` on macOS, `ctrlKey` on Win/Linux. `Ctrl+...` always resolves to `ctrlKey`. `Alt+...` always `altKey`. `Shift+...` always `shiftKey`. Provide a single `isMac()` helper or use `navigator.platform` / `navigator.userAgentData?.platform` (cite the chosen detection in JSDoc; both are imperfect — the executor picks per A18 if needed).
- `when` clause: a pure thunk `() => boolean`. Called on EVERY matching keydown to gate dispatch. Identity not required to be stable (the hook re-reads `when` from props on each event). Do NOT memoize internally; that's the consumer's call.
- Composition with 1.1: `useKeybinding({ key: 'Cmd+Shift+P', command: 'commands.openPalette' })` calls `useCommandRegistry().run('commands.openPalette')` on match. If the command id is unknown, log a dev warn (`[shell-system] useKeybinding: command 'X' not in registry — skipping.`) and do NOT throw (an unknown command shouldn't break keybindings authored before the command registered).
- Multiple bindings to the same key are ALLOWED. Each is matched independently; if `when` gates one out, others still match. Document this in JSDoc.
- `preventDefault` policy: when a binding matches AND its `when` (or absence of `when`) allows dispatch, call `event.preventDefault()` AND `event.stopPropagation()`. Document this in JSDoc; consumers who need browser-default behavior pass a `when` that returns `false`.
- Cleanup: on unmount, remove the listener from the resolved target. Multiple `useKeybinding` calls share NO state — each installs its own listener (acceptable; the count is bounded by the consumer's binding count).
- No new UI-lib deps.

## Shape

```tsx
import { useKeybinding } from 'shell-system';

function Workspace() {
  useKeybinding({ key: 'Cmd+Shift+P', command: 'commands.openPalette' });
  useKeybinding({
    key: 'Escape',
    command: 'editor.cancelOperation',
    when: () => isEditorFocused(),
  });
  return <div>...</div>;
}
```

## Verification

- `tests/use-keybinding.test.tsx`:
  - Key parsing: `'Cmd+Shift+P'` → `{ meta: true, shift: true, key: 'p' }`; `'Ctrl+S'` → `{ ctrl: true, key: 's' }`; `'Escape'` → `{ key: 'Escape' }`. Verify case-insensitive `key`.
  - Platform conditional: stub `navigator.platform` to `'MacIntel'`; `'Cmd+S'` matches `{ metaKey: true, key: 's' }`. Stub to `'Win32'`; `'Cmd+S'` matches `{ ctrlKey: true, key: 's' }`.
  - `when` gate: returns false → command NOT invoked; returns true → command invoked with `undefined` args.
  - Command-not-found: register no command, bind `key: 'Cmd+K'` → dispatch a matching keydown → dev warn fires, no throw.
  - Listener cleanup: render under React Testing Library, unmount, dispatch a matching keydown → command NOT invoked. Inspect `window` listener count if available.
  - Multiple bindings same key: two `useKeybinding({ key: 'Escape', ... })` calls both fire on a single Escape press (gate one with `when` → only the other fires).
  - `preventDefault` smoke: match path calls `event.preventDefault`; no-match path leaves the event unmolested.
- `pnpm run ready` green.

## Probes

```json
[
  {
    "id": "existing-global-keydown-listeners",
    "prompt": "Grep src/ for `document.addEventListener` and `window.addEventListener`. Report each call site with its event name and rationale. Output one line: 'PROBE-FINDING: existing-global-keydown-listeners — count=<N> sites=<file:line:event,...>'. Confirm no existing `keydown` listener so 1.2 is introducing the first one."
  },
  {
    "id": "platform-detection-precedent",
    "prompt": "Search src/ for prior platform detection (navigator.platform, navigator.userAgentData, isMac, /Mac/). Output one line: 'PROBE-FINDING: platform-detection-precedent — precedent=<file:line|none> approach=<navigator.platform|userAgentData|other>'. Default if none: report 'precedent=none recommendation=navigator.platform with comment-noted-imperfection per executor A18'."
  },
  {
    "id": "use-command-registry-run-shape",
    "prompt": "Wait until Phase 1.1's commit lands, then read src/commands/use-command-registry.ts (or the equivalent). Report the exact signature of `run`: positional vs object-args, sync vs async return, error path for unknown id. Output one line: 'PROBE-FINDING: use-command-registry-run-shape — signature=<run(id, args)|run({id, args})> returns=<void|Promise<void>> unknown-id=<throw|warn|silent>'."
  },
  {
    "id": "react-19-listener-cleanup-stability",
    "prompt": "Read tests/ for any vitest that asserts window/document addEventListener cleanup under React 19 strict mode (double-mount). Report whether existing precedent expects listeners to be installed-and-cleaned-and-reinstalled (strict-mode double-invocation safe). Output one line: 'PROBE-FINDING: react-19-listener-cleanup-stability — precedent=<file:line|none> strict-mode-safe=<yes|unknown>'."
  }
]
```

---

# Phase 1.3 — `useActiveView` + `<ActiveViewProvider>`

Authors active-view tracking so `useKeybinding` `when` clauses (and future command-palette / context-menu items) can gate on "which Panel id currently owns the keyboard." BRIDGES dockview's internal focus to a stable active-Panel-id; does NOT replace dockview's focus handling. The spec is intentionally ambiguous between heuristic (`document.activeElement` watcher) and explicit opt-in (`<Panel registersActiveView>` flag); executor decides per A18 and documents the choice + trade-off in JSDoc on `useActiveView`.

## Files to edit

- `src/focus/types.ts` — `ActiveViewContextValue`, `UseActiveViewResult`, `ActiveViewProviderProps` (new).
- `src/focus/active-view-context.tsx` — React context + provider; stores `{ activeViewId: string | null, setActiveView: (id: string | null) => void }` (new).
- `src/focus/use-active-view.ts` — hook returning `activeViewId` and (per A18 decision) either a `setActiveView` setter OR an automatic heuristic + opt-in registration; emits `activeViewId` as a stable value across renders (new).
- `src/focus/index.ts` — module barrel (new).
- `src/index.ts` — append `useActiveView`, `ActiveViewProvider`, type exports.
- `tests/use-active-view.test.tsx` — vitest covering the chosen focus-model (heuristic / explicit / hybrid) end-to-end, including dockview-focus-event bridging where applicable.
- `tests/e2e-app/src/routes/active-view.tsx` — Playwright-driven route mounting multiple Panels (via `DockSurface` or via raw `Panel` instances) and exercising the focus → activeViewId bridge in a real browser (jsdom is unreliable for focus events).
- `tests/e2e-app/src/App.tsx` — register `/active-view` route.

## Files NOT to touch

- `src/dock-surface/dock-surface.tsx` internals — `useActiveView` LISTENS to dockview focus events via the public `DockviewApi` (subscribe via the `onReady` callback's `event.api.onDidActivePanelChange` or equivalent — verify in probe); do NOT modify dockview-bridge internals. Per ADR-0003 (dockview-bridge specificity), the bridge stays narrow.
- `src/panel/panel.tsx` internals — DO NOT add focus-related props to `Panel` from this phase; if explicit opt-in is the A18 choice, add a NEW `registersActiveView?: boolean` prop in a NEW `src/focus/panel-registers-active-view.tsx` wrapper component rather than modifying `Panel`.
- `src/shell/**` — out of scope.
- `src/tokens/**`, `tokens/foundation.json` — no tokens (headless tracking).
- `src/commands/**`, `src/keybindings/**` — 1.1 and 1.2 are CONSUMED by 1.3's downstream consumers (`when` clauses), not vice versa.
- `tsup.config.ts` — no new CSS file.

## Design constraints

- HEADLESS — no DOM, no CSS. Tracks active view id only.
- Focus model AMBIGUITY (A18): the parent doc says "pick `document.activeElement` heuristically to decide focus context" (line 712), implying a heuristic, but pure-heuristic is fragile (e.g., when focus is in a deeply-nested input the `activeViewId` should still be the enclosing Panel id). Executor decides per A18; choices to consider:
  - **Pure heuristic** — install a `focusin`/`focusout` listener on `window` (or the provider's root), walk up from `event.target` to find the nearest ancestor with a `data-panel-id` attribute, set that as `activeViewId`. Requires `<Panel>` to render `data-panel-id={id}` (small, surgical addition to `<Panel>` IS justified if executor picks this — call it out in the Files-to-edit list during execution).
  - **Explicit opt-in** — consumers wrap a Panel-bearing tree in `<ActiveViewRegistration panelId="X">…</ActiveViewRegistration>` (or pass `registersActiveView` to a NEW wrapper); the wrapper installs focus event listeners scoped to its subtree and sets `activeViewId` on focus.
  - **Hybrid** — explicit-registration if any consumer has opted in; heuristic fallback otherwise.
  - Document the choice + trade-off in JSDoc on `useActiveView`. NO escalation to troubleshooter Path B unless the choice creates a contract break.
- Dockview bridge: when a `DockSurface` is present, listen to dockview's `onDidActivePanelChange` (or equivalent — verify in probe `dockview-active-panel-event-shape`) and update `activeViewId` to the active panel's id. This BRIDGES dockview semantics; do NOT fight them. If the consumer is NOT using DockSurface, the dockview listener simply isn't installed (the provider handles both cases).
- Provider semantics: `<ActiveViewProvider>` MUST be mounted ABOVE any `<DockSurface>` or `<Panel>` that should participate in active-view tracking. If a consumer calls `useActiveView()` outside a provider, throw a descriptive error (same idiom as `useShell` — see `src/shell/shell.tsx:62-90`).
- Identity stability: `activeViewId` is a primitive (`string | null`) so identity is automatic. `setActiveView` (if exposed) is stable across renders.
- No new UI-lib deps.

## Shape

```tsx
import { ActiveViewProvider, useActiveView, useKeybinding } from 'shell-system';

function App() {
  return (
    <ActiveViewProvider>
      <DockSurface ... />
    </ActiveViewProvider>
  );
}

function PaletteOpener() {
  const { activeViewId } = useActiveView();
  useKeybinding({
    key: 'Cmd+K',
    command: 'editor.gotoFile',
    when: () => activeViewId === 'editor.main',
  });
  return null;
}
```

## Verification

- `tests/use-active-view.test.tsx`:
  - Provider gate: `useActiveView()` outside `<ActiveViewProvider>` throws a descriptive error.
  - Focus model end-to-end (per A18 chosen approach): mount Panels with ids `A`, `B`; programmatically focus an element inside Panel `A` → `activeViewId === 'A'`; focus an element inside Panel `B` → `activeViewId === 'B'`; blur to body → `activeViewId === null` (or last-known, per A18 choice — document in test).
  - Dockview bridge: render a `DockSurface` with two panels; programmatically activate panel `T2` via the dockview API → `activeViewId === 'T2'`. (May be jsdom-fragile; if so, push to the e2e route and skip in jsdom.)
  - Stability: `setActiveView` reference is stable across re-renders.
- `tests/e2e-app/src/routes/active-view.tsx` + Playwright spec — drives real focus events in a browser; asserts `activeViewId` updates on tab between Panels and on DockSurface tab activation.
- `pnpm run ready` green; `pnpm --filter e2e-app e2e` green for the new spec.

## Probes

```json
[
  {
    "id": "dockview-active-panel-event-shape",
    "prompt": "Read node_modules/dockview-react/dist/.../dockviewApi.d.ts (or the closest typed entry) at the pinned version. Report the exact name + signature of the active-panel-change event subscription: is it `onDidActivePanelChange`, `onDidFocus`, or another name? Does it provide the panel id directly? Output one line: 'PROBE-FINDING: dockview-active-panel-event-shape — event=<name> payload=<{id,...}|panel|other> available-at=<version>'."
  },
  {
    "id": "use-shell-error-path-precedent",
    "prompt": "Read src/shell/shell.tsx between lines 50-100 and report the exact error message + throw pattern useShell() uses when called outside a <Shell>. Output one line: 'PROBE-FINDING: use-shell-error-path-precedent — throws=<verbatim message> location=<file:line>'."
  },
  {
    "id": "panel-data-attribute-precedent",
    "prompt": "Read src/panel/panel.tsx and report whether <Panel id={...}> currently emits a `data-panel-id={id}` attribute (or any data-attribute) on its root element. Output one line: 'PROBE-FINDING: panel-data-attribute-precedent — emits-data-panel-id=<yes|no> root-element=<tag> existing-data-attrs=<list>'."
  },
  {
    "id": "jsdom-focus-event-reliability",
    "prompt": "Read tests/ for any vitest that asserts focus / focusin / focusout events in jsdom. Report the precedent + caveat (jsdom is known-flaky for focus events). Output one line: 'PROBE-FINDING: jsdom-focus-event-reliability — precedent=<file:line|none> recommendation=<jsdom-with-act|push-to-e2e|hybrid>'."
  },
  {
    "id": "active-view-focus-model-jsdoc-shape",
    "prompt": "Read ~/.claude/skills/orchestrate-roadmap/templates/executor.md Step 7 A18 paragraph and the critic.md A18 paragraph. Report the JSDoc shape the executor should use for the focus-model trade-off. Output one line: 'PROBE-FINDING: active-view-focus-model-jsdoc-shape — required-fields=<spec-quote, choices-considered, trade-off> location=<on-exported-hook-or-companion>'."
  }
]
```

---

# Phase 1.4 — `useToast` + `<Toaster>`

Authors toast notifications with `aria-live` semantics + queueing. Composes with the existing motion tokens for slide-in/out; adds NEW tokens for toast container layout (toast width, gap, max-stack, slide distance) via `tokens/foundation.json` → `pnpm run tokens` regen. The assertion-level criteria (`polite` vs `assertive`) are LEFT AMBIGUOUS at the spec level per parent line 725; executor decides per A18 and documents the choice + trade-off in JSDoc on `useToast`.

## Files to edit

- `src/toast/types.ts` — `ToastDescriptor`, `ToastLevel` (per A18 choice if a discriminator is added), `UseToastResult`, `ToasterProps` (new).
- `src/toast/toast-context.tsx` — React context + provider; queue management (new).
- `src/toast/use-toast.ts` — hook returning `{ toasts, push, dismiss, clear }` (new).
- `src/toast/toaster.tsx` — outlet component; renders the queue with `aria-live` region (new).
- `src/toast/toaster.css` — minimal CSS using motion tokens (`var(--shell-dur-fast)`, `var(--shell-ease)`) plus new layout tokens (new).
- `src/toast/index.ts` — module barrel (new).
- `src/index.ts` — append `useToast`, `Toaster`, type exports.
- `tsup.config.ts` — register `src/toast/toaster.css` as a CSS bundle entry (mirror the existing pattern for other primitive CSS files — verify in probe).
- `tokens/foundation.json` — add new toast layout tokens (`toast-width`, `toast-gap`, `toast-slide-distance`, `toast-stack-max`). EXACT names + values are the executor's call per A18, but they MUST use the `toast-` prefix and live in `tokens/foundation.json`.
- `tests/use-toast.test.tsx` — vitest covering push, dismiss, clear, queue cap, auto-dismiss timing (use vitest fake timers).
- `tests/toaster.test.tsx` — vitest covering `aria-live` attribute on the outlet, ordering, consumer-style precedence (A17).
- `tests/e2e-app/src/routes/toast.tsx` — Playwright-driven route demonstrating push + auto-dismiss + visible motion (Playwright resolves `var(--shell-dur-fast)`; jsdom cannot).
- `tests/e2e-app/src/App.tsx` — register `/toast` route.
- `examples/starter-workspace/src/App.tsx` — add ONE button that pushes a toast to demonstrate the primitive in a consumer app. **Minimal demonstration only — do NOT redesign the starter.**

## Files NOT to touch

- `src/tokens/**` (the GENERATED CSS files — `src/tokens/foundation.css`, `src/tokens/themes/*.css`). NEW tokens live in HAND-AUTHORED `tokens/foundation.json` and are regenerated via `pnpm run tokens`. Do NOT hand-edit `src/tokens/**`.
- `src/shell/**`, `src/panel/**`, `src/dock-surface/**` — out of scope.
- `src/commands/**`, `src/keybindings/**`, `src/focus/**` — Toast is independent of 1.1/1.2/1.3 in this phase (1.4 depends on them per the DAG, but does not modify them).
- Other example apps — `examples/starter-workspace` is the only demo target.

## Design constraints

- HEADLESS HOOK + STYLED OUTLET — `useToast()` returns state + setters with no DOM; `<Toaster>` is the single render outlet that consumes the queue and renders the visible stack.
- `aria-live` assertion-level AMBIGUITY (A18): parent doc says "`aria-live='polite'` (or `'assertive'` for errors)" without defining "error." Executor decides per A18; choices to consider:
  - **Always-`polite`** — simplest; "errors" are a consumer concern, not the toast primitive's.
  - **Always-`assertive`** — opposite trade-off; never silently miss a toast.
  - **Per-toast `level?: 'info' | 'warning' | 'error'`** — `error` → `assertive`, others → `polite`.
  - **Role-based** — `role='alert'` for errors (which itself implies assertive politeness) + `aria-live='polite'` region for others.
  - Document the choice + trade-off in JSDoc on `useToast` AND on `<Toaster>`.
- A17 style-prop precedence (per `~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md` v3.3 — A17): `<Toaster>` accepts consumer `style` AND manages its own inline styles (transition keys, transform for slide-in, opacity for fade-out, position keys for the stack outlet). **Consumer style keys win on collision; component-managed `transitionDuration`, `transitionTimingFunction`, `transform` (for slide-in), and `opacity` (for fade-out) provide defaults that any consumer key override.** Document this verbatim in JSDoc on `ToasterProps['style']`. Verification MUST include a unit test that passes a `style={{ transform: 'translateX(99px)' }}` prop and asserts the rendered DOM uses `99px` (not the component-managed default).
- Queue semantics: FIFO. Cap at a token-driven max (default from `--shell-toast-stack-max`, e.g. 3 or 5; executor picks the default value). When the queue overflows, the OLDEST toast is dropped (with a `[shell-system] useToast: queue overflow at N — oldest dropped` dev warn).
- Auto-dismiss: each toast has an optional `durationMs?: number` (default from a new `--shell-toast-duration` token, value to be picked by executor — likely 4000–6000 ms). `durationMs: Infinity` disables auto-dismiss. `dismiss(id)` removes a specific toast; `clear()` removes all.
- Motion: REUSE `var(--shell-dur-fast)` and `var(--shell-ease)` for slide-in/out. Respect `prefers-reduced-motion: reduce` (skip the transition) — pattern lifted from `src/disclosure/reveal.tsx`. jsdom can't resolve `var(...)`; unit tests use CSS-text invariants (`feedback_jsdom_css_variables`), Playwright tests use `getComputedStyle`.
- No portal default: render the `<Toaster>` outlet wherever it's mounted (mirrors `src/disclosure/reveal.tsx` inline preference). Document that consumers wrap in their own portal if they need it.
- New tokens go in `tokens/foundation.json`; regen via `pnpm run tokens`. Do NOT hand-edit `src/tokens/**`.
- No new UI-lib deps.
- React 19: one `useEffect` per timer; clear timers on unmount and on dismiss. Do NOT use `use(promise)`.

## Shape

```tsx
import { useToast, Toaster } from 'shell-system';

function App() {
  return (
    <>
      <ChildThatPushesToasts />
      <Toaster style={{ bottom: 20 }} />
    </>
  );
}

function ChildThatPushesToasts() {
  const { push } = useToast();
  return <button onClick={() => push({ title: 'Saved', durationMs: 4000 })}>Save</button>;
}
```

## Verification

- `tests/use-toast.test.tsx`:
  - `push({ title })` returns an id; `toasts` array contains the new toast.
  - `dismiss(id)` removes that toast; `clear()` empties.
  - Queue cap: push N+1 toasts where N is the max; oldest is dropped + dev warn fires.
  - Auto-dismiss: with vitest fake timers, push a toast with `durationMs: 4000`, advance 3999 ms → still in queue; advance 1 more ms → dismissed.
  - `durationMs: Infinity` → never auto-dismissed.
- `tests/toaster.test.tsx`:
  - `aria-live` attribute present with the value the executor picked per A18 (assert the chosen value verbatim).
  - Multiple toasts render in FIFO order.
  - A17 consumer-style precedence: passing `style={{ transform: 'translateX(99px)' }}` results in DOM with `transform: translateX(99px)` (component-managed transform overridden by consumer). [REQUIRED PER A17.]
  - CSS-text invariant: rendered outlet's inline `style` (when motion is enabled) literally contains `var(--shell-dur-fast)` and `var(--shell-ease)`.
  - Reduced motion: with `matchMedia('(prefers-reduced-motion: reduce)')` → `matches: true`, the inline style does NOT contain `transition-duration`.
- `tests/e2e-app/src/routes/toast.tsx` + Playwright spec — drives push + visible slide-in + auto-dismiss; asserts `getComputedStyle().transitionDuration` resolves to the token value in a real browser.
- `examples/starter-workspace`: smoke that the toast button works (append one test to the existing e2e suite if present; do not author a new spec file unless required).
- `pnpm run ready` green; `pnpm --filter e2e-app e2e` green; `pnpm --filter starter-workspace e2e` green.

## Probes

```json
[
  {
    "id": "tsup-css-bundle-entry-pattern",
    "prompt": "Read tsup.config.ts (and any related build config) and report how primitive CSS files (e.g., src/panel/panel.css, src/dock-surface/dock-surface.css) are registered as CSS bundle entries. Output one line: 'PROBE-FINDING: tsup-css-bundle-entry-pattern — config-key=<key> register-shape=<list|object> example=<entry-name>'."
  },
  {
    "id": "tokens-foundation-json-shape",
    "prompt": "Read tokens/foundation.json and report (a) the existing token categories (motion / color / spacing / etc.), (b) the exact value shape for a single token (e.g., `{ value: \"0.12s\", type: \"duration\" }`). Output one line: 'PROBE-FINDING: tokens-foundation-json-shape — categories=<list> value-shape=<{value,type,...}>'."
  },
  {
    "id": "reduced-motion-precedent",
    "prompt": "Read src/disclosure/reveal.tsx and report the exact pattern for respecting `prefers-reduced-motion: reduce` (matchMedia subscription? Inline style toggle?). Output one line: 'PROBE-FINDING: reduced-motion-precedent — pattern=<matchMedia-subscribe|inline-toggle|css-only> location=<file:line>'."
  },
  {
    "id": "aria-live-region-precedent",
    "prompt": "Grep src/ for `aria-live` and report any prior precedent. Output one line: 'PROBE-FINDING: aria-live-region-precedent — precedent=<file:line|none> values-used=<polite|assertive|other>'. Default if none: 'precedent=none recommendation=A18 choice with JSDoc trade-off'."
  },
  {
    "id": "a17-style-precedence-jsdoc-phrase",
    "prompt": "Read ~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md A17 subsection. Report the exact phrase the JSDoc should use to document consumer-style precedence. Output one line: 'PROBE-FINDING: a17-style-precedence-jsdoc-phrase — phrase=<verbatim> unit-test-requirement=<verbatim>'."
  }
]
```

---

# Phase 1.5 — `useDialog` + `<Dialog>`

Authors modal dialog with focus-trap, focus-restore, escape-to-close, and outside-content inertness. Per AGENTS.md:20 the implementation is hand-rolled — no Radix, no Headless UI, no react-aria. Inert strategy (`inert` attribute vs `aria-hidden`) is LEFT AMBIGUOUS at the spec level per parent line 726; executor decides per A18 and documents the choice + trade-off in JSDoc on `useDialog`. Composes with `useDisclosure` from the prior run for open/close state.

## Files to edit

- `src/dialog/types.ts` — `UseDialogOptions`, `UseDialogResult`, `DialogProps` (new).
- `src/dialog/use-dialog.ts` — hook composing `useDisclosure` for open/close + dialog-specific extras: ref for focus-trap container, return-focus-to ref, escape handler binding (new).
- `src/dialog/dialog.tsx` — outlet component; renders `role='dialog'` with `aria-modal='true'`, backdrop, focus-trap, escape close (new).
- `src/dialog/focus-trap.ts` — hand-rolled focus-trap utility (tab-cycle, shift-tab-cycle, first/last focusable element discovery). Pure module; no React (new).
- `src/dialog/inert-outside-content.ts` — applies the chosen A18 strategy (`inert` attribute OR `aria-hidden`) to siblings of the dialog while open; restores on close (new).
- `src/dialog/dialog.css` — minimal CSS using motion tokens + new dialog-specific tokens (backdrop alpha, dialog max-width, dialog padding, dialog elevation) (new).
- `src/dialog/index.ts` — module barrel (new).
- `src/index.ts` — append `useDialog`, `Dialog`, type exports.
- `tsup.config.ts` — register `src/dialog/dialog.css` as a CSS bundle entry.
- `tokens/foundation.json` — add new dialog tokens (`dialog-backdrop-alpha`, `dialog-max-width`, `dialog-padding`, `dialog-elevation`). EXACT names + values are the executor's call per A18 but they MUST use the `dialog-` prefix.
- `tests/use-dialog.test.tsx` — vitest covering open/close state, escape-to-close, focus-restore.
- `tests/dialog.test.tsx` — vitest covering `role='dialog'`, `aria-modal`, focus-trap (tab + shift-tab cycle), outside-content inertness (per A18 choice), consumer-style precedence (A17).
- `tests/e2e-app/src/routes/dialog.tsx` — Playwright-driven route demonstrating open + focus-trap + escape close + outside-click-does-NOT-close (modal contract).
- `tests/e2e-app/src/App.tsx` — register `/dialog` route.
- `examples/starter-workspace/src/App.tsx` — add ONE button that opens a confirm-delete dialog. **Minimal demonstration only — do NOT redesign the starter.**

## Files NOT to touch

- `src/disclosure/use-disclosure.ts` — `useDialog` COMPOSES `useDisclosure`; do NOT modify it from 1.5.
- `src/tokens/**` (the GENERATED CSS) — new tokens go in `tokens/foundation.json` + `pnpm run tokens`.
- `src/shell/**`, `src/panel/**`, `src/dock-surface/**` — out of scope.
- `src/commands/**`, `src/keybindings/**`, `src/focus/**` — independent of 1.5 implementation (1.5 may CONSUME `useActiveView` for an optional `closeOnViewChange` consumer pattern, but does not modify 1.3).
- Other example apps.

## Design constraints

- HEADLESS HOOK + STYLED OUTLET — `useDialog()` returns open state + setters + refs; `<Dialog>` is the visible outlet.
- Composes `useDisclosure`: `useDialog({ open?, defaultOpen?, onOpenChange? })` passes these through to `useDisclosure` and adds dialog-specific outputs (`getTriggerProps`, `getContentProps`, `dialogRef`, `restoreFocusRef`, `getBackdropProps`).
- INERT STRATEGY AMBIGUITY (A18): parent doc says "Inert outside content via `inert` attribute or `aria-hidden`" (line 726). Executor decides per A18; choices to consider:
  - **`inert` attribute** — modern (Chrome 102+, Safari 15.5+, Firefox 112+); blocks focus AND interaction at the platform level. Smaller hand-rolled surface (focus-trap still hand-rolled for the dialog content itself; outside-content inertness comes for free).
  - **`aria-hidden`** — older; blocks AT screen readers but NOT focus or interaction. Requires the hand-rolled focus-trap to be the only barrier (worse defense-in-depth).
  - **Hybrid** — `inert` if `'inert' in HTMLElement.prototype`, else `aria-hidden` fallback.
  - Document the choice + trade-off in JSDoc on `useDialog` AND on `<Dialog>`.
- Focus management:
  - On open: focus the first focusable element inside the dialog (skip elements with `[disabled]`, `[tabindex="-1"]`, `[aria-hidden]`); if none, focus the dialog container itself (`tabindex={-1}` on the container).
  - On close: restore focus to the element that had focus before open (`document.activeElement` snapshot at open time, stored in a ref).
  - Tab cycling: hand-rolled. Tab on the last focusable element → focus the first. Shift+Tab on the first → focus the last.
- Escape-to-close: install a `keydown` listener on the dialog container (NOT on `window` — avoids fighting `useKeybinding` from 1.2); call `hide()` on `key === 'Escape'`. Document that consumers who want to disable this pass `closeOnEscape={false}`.
- Backdrop click: by default, clicking the backdrop calls `hide()`. Consumers disable via `closeOnBackdropClick={false}`. (This is dialog convention; not in the parent doc, but the executor MUST add it to avoid a friction-note in the next phase — document in JSDoc.)
- A17 style-prop precedence (per `~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md` v3.3 — A17): `<Dialog>` accepts consumer `style` AND manages its own inline styles (transition keys, transform for fade-in/scale, opacity, `position: fixed` for backdrop positioning, `z-index` for layering). **Consumer style keys win on collision; component-managed `transitionDuration`, `transitionTimingFunction`, `transform`, `opacity`, `position`, `top`/`left`/`right`/`bottom` (for backdrop-positioning) provide defaults that any consumer key override.** Document this verbatim in JSDoc on `DialogProps['style']`. Verification MUST include a unit test that passes a colliding `style` prop and asserts consumer wins.
- Motion: REUSE `var(--shell-dur-fast)` for fade-in, `var(--shell-ease)` for easing. Respect `prefers-reduced-motion: reduce`.
- New tokens go in `tokens/foundation.json`; regen via `pnpm run tokens`. Do NOT hand-edit `src/tokens/**`.
- No new UI-lib deps. The hand-rolled focus-trap and outside-content-inert utilities are LOAD-BEARING.
- React 19: one `useEffect` per side effect (focus management, inert application); clean up on close + unmount.
- HARD CAP: `focus-trap.ts` must be ~100 LOC max. If it grows past 150 LOC something has gone wrong (over-handling shadow-DOM, slot reparenting, or other exotic cases not present in this codebase).

## Shape

```tsx
import { useDialog, Dialog } from 'shell-system';

function ConfirmDelete() {
  const { open, getTriggerProps, getDialogProps, hide } = useDialog();
  return (
    <>
      <button {...getTriggerProps()}>Delete</button>
      <Dialog {...getDialogProps()}>
        <h2>Delete this thing?</h2>
        <button onClick={hide}>Cancel</button>
        <button onClick={() => { doDelete(); hide(); }}>Delete</button>
      </Dialog>
    </>
  );
}
```

## Verification

- `tests/use-dialog.test.tsx`:
  - Open/close state mirrors `useDisclosure` triple semantics (controlled/uncontrolled).
  - Escape closes the dialog (dispatch a keydown on the dialog container).
  - Focus restore: open → close → previously-focused element regains focus.
- `tests/dialog.test.tsx`:
  - `role='dialog'` + `aria-modal='true'` on the dialog container.
  - Focus trap: tab from the last focusable element wraps to the first; shift+tab from the first wraps to the last.
  - Outside-content inertness (per A18 choice): assert the chosen strategy is applied to siblings when open and removed when closed. If `inert`: assert siblings have `inert` attribute. If `aria-hidden`: assert siblings have `aria-hidden='true'`.
  - First-focusable: open with focusable buttons inside → first one is focused. Open with no focusable children → dialog container (`tabindex={-1}`) is focused.
  - Backdrop click closes by default; `closeOnBackdropClick={false}` prevents close.
  - A17 consumer-style precedence: passing `style={{ position: 'absolute' }}` results in DOM with `position: absolute` (component-managed `position: fixed` overridden). [REQUIRED PER A17.]
  - CSS-text invariant for motion tokens.
  - Reduced motion smoke.
- `tests/e2e-app/src/routes/dialog.tsx` + Playwright spec — full focus-trap exercise (tab cycles in real browser), escape close, backdrop click close, real `getComputedStyle()` motion verification.
- `examples/starter-workspace`: smoke that the confirm-delete dialog opens and closes.
- `pnpm run ready` green; `pnpm --filter e2e-app e2e` green; `pnpm --filter starter-workspace e2e` green.

## Probes

```json
[
  {
    "id": "inert-attribute-browser-support",
    "prompt": "Search the web (or your knowledge) for the current browser-support matrix for the `inert` HTMLAttribute as of May 2026. Report whether Chrome / Safari / Firefox support it at the versions pinned in this project's Playwright config (read tests/e2e-app/playwright.config.ts or examples/*/playwright.config.ts if accessible). Output one line: 'PROBE-FINDING: inert-attribute-browser-support — chrome=<min-version> safari=<min-version> firefox=<min-version> recommended=<inert|aria-hidden|hybrid>'."
  },
  {
    "id": "focus-trap-prior-precedent",
    "prompt": "Grep src/ for any existing focus-trap or tab-cycle logic. Check src/panel/panel-context-menu*.tsx for menu focus handling. Output one line: 'PROBE-FINDING: focus-trap-prior-precedent — precedent=<file:line|none> approach=<first-focus|tab-cycle|other>'."
  },
  {
    "id": "use-disclosure-composability",
    "prompt": "Read src/disclosure/use-disclosure.ts and report whether useDisclosure can be cleanly wrapped by useDialog (i.e., useDialog passes { open, defaultOpen, onOpenChange } through to useDisclosure and adds its own outputs). Confirm getTriggerProps / getContentProps return shapes are compatible. Output one line: 'PROBE-FINDING: use-disclosure-composability — wrappable=<yes|no> trigger-shape=<verbatim Pick<...>> content-shape=<verbatim Pick<...>>'."
  },
  {
    "id": "z-index-token-precedent",
    "prompt": "Read src/tokens/foundation.css and grep src/ for `z-index` and `--shell-z-`. Report existing z-index tokens. Output one line: 'PROBE-FINDING: z-index-token-precedent — tokens=<list> dialog-bucket-recommendation=<above|equal-to|other>'."
  },
  {
    "id": "react-19-strict-mode-focus-restore",
    "prompt": "Grep tests/ for any precedent on focus-restore-on-unmount under React 19 strict mode (double-mount). Output one line: 'PROBE-FINDING: react-19-strict-mode-focus-restore — precedent=<file:line|none> safe-pattern=<ref-snapshot-at-open|other>'."
  },
  {
    "id": "a17-style-precedence-dialog-keys",
    "prompt": "Read ~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md A17 subsection and identify which specific style keys are most likely to collide between consumer and Dialog. Output one line: 'PROBE-FINDING: a17-style-precedence-dialog-keys — likely-collisions=<position,top,left,zIndex,transform,...> recommended-test-key=<single-key-for-unit-test>'."
  }
]
```

---

# Phase 1.6 — `useTooltip` + `<Tooltip>`

Authors hover/focus-triggered tooltips with `aria-describedby` wiring + anchored positioning. Per AGENTS.md:20 the implementation is hand-rolled — no Floating UI, no Popper. Dismissal semantics (escape-only / outside-click / blur / combination) are LEFT AMBIGUOUS at the spec level per parent line 727 ("Tooltip" with no dismissal specifics); executor decides per A18 and documents the choice + trade-off in JSDoc on `useTooltip`.

## Files to edit

- `src/tooltip/types.ts` — `UseTooltipOptions`, `UseTooltipResult`, `TooltipProps`, `TooltipPlacement` (new).
- `src/tooltip/use-tooltip.ts` — hook returning `{ open, getTriggerProps, getTooltipProps, show, hide }` (new).
- `src/tooltip/tooltip.tsx` — outlet component; renders `role='tooltip'` with `aria-describedby` wiring + positioning (new).
- `src/tooltip/compute-position.ts` — anchored-positioning utility (top / right / bottom / left / auto); reads anchor `getBoundingClientRect()` + tooltip dimensions → returns `{ top, left }`. Hand-rolled; no Floating UI (new).
- `src/tooltip/tooltip.css` — minimal CSS using motion tokens + new tooltip-specific tokens (offset, max-width, padding, elevation) (new).
- `src/tooltip/index.ts` — module barrel (new).
- `src/index.ts` — append `useTooltip`, `Tooltip`, type exports.
- `tsup.config.ts` — register `src/tooltip/tooltip.css` as a CSS bundle entry.
- `tokens/foundation.json` — add new tooltip tokens (`tooltip-offset`, `tooltip-max-width`, `tooltip-padding`, `tooltip-elevation`, `tooltip-show-delay`, `tooltip-hide-delay`). EXACT names + values are the executor's call per A18 but they MUST use the `tooltip-` prefix.
- `tests/use-tooltip.test.tsx` — vitest covering open/close on hover + focus, show/hide delays, `aria-describedby` wiring, dismissal semantics (per A18 choice).
- `tests/tooltip.test.tsx` — vitest covering `role='tooltip'`, placement computation (mock `getBoundingClientRect`), consumer-style precedence (A17).
- `tests/e2e-app/src/routes/tooltip.tsx` — Playwright-driven route demonstrating hover + focus + real positioning verification.
- `tests/e2e-app/src/App.tsx` — register `/tooltip` route.
- `examples/starter-workspace/src/App.tsx` — add ONE PanelAction with a tooltip. **Minimal demonstration only — do NOT redesign the starter.**

## Files NOT to touch

- `src/panel/panel-action.tsx` — `Tooltip` may WRAP `PanelAction` in the example but does NOT modify it.
- `src/tokens/**` (the GENERATED CSS) — new tokens go in `tokens/foundation.json` + `pnpm run tokens`.
- `src/shell/**`, `src/dock-surface/**` — out of scope.
- `src/commands/**`, `src/keybindings/**`, `src/focus/**`, `src/toast/**`, `src/dialog/**` — independent of 1.6 implementation.
- Other example apps.

## Design constraints

- HEADLESS HOOK + STYLED OUTLET.
- `aria-describedby` wiring: `useTooltip` generates an SSR-stable id via `React.useId()` (mirror `useDisclosure` pattern at `src/disclosure/use-disclosure.ts:40`); `getTriggerProps()` returns `{ 'aria-describedby': id, onMouseEnter, onMouseLeave, onFocus, onBlur }`; `getTooltipProps()` returns `{ id, role: 'tooltip', hidden: !open }`.
- Trigger semantics: hover (`onMouseEnter` → show after `showDelayMs`, `onMouseLeave` → hide after `hideDelayMs`) AND focus (`onFocus` → show immediately, `onBlur` → hide immediately). Hover and focus are OR'd: tooltip stays open while EITHER is active.
- DISMISSAL SEMANTICS AMBIGUITY (A18): parent doc has no dismissal specifics for tooltips beyond the hover+focus model. Executor decides per A18; choices to consider:
  - **Minimal** — hover+focus to show, blur+mouseleave to hide. No other dismissal.
  - **Escape-to-dismiss** — add a `keydown` listener while open; Escape hides.
  - **Outside-click-to-dismiss** — add a `pointerdown` listener while open; click outside the trigger AND outside the tooltip hides.
  - **Combination** — all three (hover/focus + escape + outside-click).
  - Document the choice + trade-off in JSDoc on `useTooltip`.
- Anchored positioning (`compute-position.ts`):
  - `placement: 'top' | 'right' | 'bottom' | 'left' | 'auto'` (default `'top'`).
  - `'auto'`: pick the placement with the most viewport room.
  - Compute via `anchor.getBoundingClientRect()` + the tooltip's own dimensions (measure after mount via a ref; re-measure on `resize` + `scroll` while open).
  - No Floating UI. No Popper. Hand-rolled.
- A17 style-prop precedence: `<Tooltip>` accepts consumer `style` AND manages its own inline styles (transition keys, transform, opacity, `position: fixed`, `top`/`left` for anchored positioning, `z-index` for layering). **Consumer style keys win on collision; component-managed `transitionDuration`, `transitionTimingFunction`, `transform`, `opacity`, `position`, `top`, `left` (for anchored-positioning) provide defaults that any consumer key override.** Document this verbatim in JSDoc on `TooltipProps['style']`. Verification MUST include a unit test that passes a colliding `style` prop and asserts consumer wins. EXCEPTION: `top` and `left` are LIKELY OVERRIDDEN by consumers far more often than the others (because they're the positioning surface); the test SHOULD use one of them.
- Motion: REUSE `var(--shell-dur-fast)` for fade-in, `var(--shell-ease)`. Respect `prefers-reduced-motion: reduce`.
- Reduced motion AND `prefers-reduced-motion: reduce` ALSO suppresses the show/hide delays (snap to open/closed; rationale: delays are motion-adjacent).
- New tokens go in `tokens/foundation.json`; regen via `pnpm run tokens`. Do NOT hand-edit `src/tokens/**`.
- No new UI-lib deps. The hand-rolled positioning is LOAD-BEARING.
- HARD CAP: `compute-position.ts` ~80 LOC max. If it grows past 120 LOC something has gone wrong (over-handling collision flip, popper-style middleware, or other features not in this primitive's scope).

## Shape

```tsx
import { useTooltip, Tooltip } from 'shell-system';

function HelpButton() {
  const { getTriggerProps, getTooltipProps } = useTooltip({ placement: 'top' });
  return (
    <>
      <button {...getTriggerProps()}>Help</button>
      <Tooltip {...getTooltipProps()}>This explains the thing.</Tooltip>
    </>
  );
}
```

## Verification

- `tests/use-tooltip.test.tsx`:
  - `getTriggerProps().aria-describedby` matches `getTooltipProps().id`.
  - Hover: dispatch `mouseenter` → after `showDelayMs` (fake timers) tooltip opens; dispatch `mouseleave` → after `hideDelayMs` tooltip closes.
  - Focus: dispatch `focus` → tooltip opens IMMEDIATELY (no delay); dispatch `blur` → tooltip closes immediately.
  - Hover-AND-focus OR: focus + mouseleave → still open; blur + mouseenter → still open.
  - Dismissal semantics (per A18 choice): assert the chosen approach. If escape: dispatch `keydown { key: 'Escape' }` while open → tooltip closes. If outside-click: dispatch `pointerdown` outside → closes. If minimal: assert escape/outside-click do NOT close.
  - Reduced motion suppresses delays: `matchMedia` returns `matches: true` → no fake-timer advance needed for the tooltip to open.
- `tests/tooltip.test.tsx`:
  - `role='tooltip'` on the outlet.
  - Placement: mock `anchor.getBoundingClientRect` to return a known rect; `placement='top'` → tooltip top = anchor.top - tooltipHeight - offset, left = anchor.left + (anchor.width - tooltipWidth) / 2.
  - A17 consumer-style precedence: passing `style={{ top: '10px' }}` results in DOM with `top: 10px` (component-managed positioning overridden). [REQUIRED PER A17.]
  - CSS-text invariant for motion tokens.
- `tests/e2e-app/src/routes/tooltip.tsx` + Playwright spec — hover + focus in real browser; placement computation against real layout; `getComputedStyle()` motion verification.
- `examples/starter-workspace`: smoke that the tooltip appears on hover/focus.
- `pnpm run ready` green; `pnpm --filter e2e-app e2e` green; `pnpm --filter starter-workspace e2e` green.

## Probes

```json
[
  {
    "id": "react-use-id-precedent",
    "prompt": "Read src/disclosure/use-disclosure.ts line 40 and report the exact pattern for React.useId() + optional override. Output one line: 'PROBE-FINDING: react-use-id-precedent — pattern=<verbatim line> override-prop=<name>'."
  },
  {
    "id": "anchored-positioning-prior-precedent",
    "prompt": "Grep src/ for getBoundingClientRect, IntersectionObserver, ResizeObserver. Report any prior anchored-positioning precedent. Output one line: 'PROBE-FINDING: anchored-positioning-prior-precedent — precedent=<file:line|none> approach=<rect-math|observer|other>'."
  },
  {
    "id": "tooltip-dismissal-semantics-jsdoc-shape",
    "prompt": "Read ~/.claude/skills/orchestrate-roadmap/templates/executor.md Step 7 A18 paragraph. Report the JSDoc shape for documenting a dismissal-semantics choice (spec quote + choices + chosen + trade-off). Output one line: 'PROBE-FINDING: tooltip-dismissal-semantics-jsdoc-shape — required-fields=<list> location=<on-exported-hook>'."
  },
  {
    "id": "fake-timer-precedent-for-delays",
    "prompt": "Grep tests/ for `vi.useFakeTimers` and `vi.advanceTimersByTime`. Report the precedent + any caveats. Output one line: 'PROBE-FINDING: fake-timer-precedent-for-delays — precedent=<file:line|none> caveats=<react-19-strict-mode-quirks|none>'."
  },
  {
    "id": "panel-action-with-tooltip-composition",
    "prompt": "Read src/panel/panel-action.tsx and identify whether wrapping PanelAction in <Tooltip> is mechanically safe (no clobbering of aria-label, no double-aria-describedby). Output one line: 'PROBE-FINDING: panel-action-with-tooltip-composition — safe=<yes|no> caveats=<list>'."
  },
  {
    "id": "a17-style-precedence-tooltip-positioning-keys",
    "prompt": "Read ~/.claude/skills/orchestrate-roadmap/references/roadmap-conventions.md A17 subsection. Confirm that top/left positioning keys are the most consumer-overridden surface for Tooltip. Output one line: 'PROBE-FINDING: a17-style-precedence-tooltip-positioning-keys — confirmed=<yes|no> recommended-test-key=<top|left|other>'."
  }
]
```

---

## Phase Map (DAG summary)

| Phase | Title | Deps | Worktree | Branch |
|-------|-------|------|----------|--------|
| 1.1 | `useCommandRegistry` + `<CommandContributor>` | — | `.claude/worktrees/phase-1.1-use-command-registry/` | `phase/1.1-use-command-registry` |
| 1.2 | `useKeybinding({ key, command, when? })` | 1.1 | `.claude/worktrees/phase-1.2-use-keybinding/` | `phase/1.2-use-keybinding` |
| 1.3 | `useActiveView` + `<ActiveViewProvider>` | 1.2 | `.claude/worktrees/phase-1.3-use-active-view/` | `phase/1.3-use-active-view` |
| 1.4 | `useToast` + `<Toaster>` | 1.1, 1.2, 1.3 | `.claude/worktrees/phase-1.4-use-toast/` | `phase/1.4-use-toast` |
| 1.5 | `useDialog` + `<Dialog>` | 1.1, 1.2, 1.3 | `.claude/worktrees/phase-1.5-use-dialog/` | `phase/1.5-use-dialog` |
| 1.6 | `useTooltip` + `<Tooltip>` | 1.1, 1.2, 1.3 | `.claude/worktrees/phase-1.6-use-tooltip/` | `phase/1.6-use-tooltip` |

Strict-sequential 1.1 → 1.2 → 1.3 per the parent's sequencing constraint (line 738-742). The three visual primitives (1.4 / 1.5 / 1.6) each depend on the union of the behavior primitives but NOT on each other — they can ship in any order, including in parallel if the orchestrator's policy allows.
