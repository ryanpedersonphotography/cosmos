# Runner book — IDE-Style Behavior Primitives run

The orchestrator fills in this checklist as the run progresses. Each phase × each stage gets a row; record the timestamp, the commit (or N/A for non-commit stages), and a one-line note.

## Top-level checklist

- [ ] Phase 0 scaffold complete — sub-roadmap + state.json + artifacts emitted
- [ ] Phase 1.1 — `useCommandRegistry` + `<CommandContributor>` merged
- [ ] Phase 1.2 — `useKeybinding` merged
- [ ] Phase 1.3 — `useActiveView` + `<ActiveViewProvider>` merged
- [ ] Phase 1.4 — `useToast` + `<Toaster>` merged
- [ ] Phase 1.5 — `useDialog` + `<Dialog>` merged
- [ ] Phase 1.6 — `useTooltip` + `<Tooltip>` merged
- [ ] Post-run drift audit complete
- [ ] Post-run reflection synthesis complete (lessons.md → skill-amendments.md proposal)
- [ ] Run-complete report emitted

## Per-phase × per-stage tables

### Phase 1.1 — `useCommandRegistry` + `<CommandContributor>`

| Stage | Status | Timestamp | Commit | Note |
|---|---|---|---|---|
| Probe (5 probes) | pending | | | tool-catalog-adr-0002-pattern, use-disclosure-controlled-uncontrolled-shape, react-19-effect-cleanup-precedent, command-registry-jsdoc-ambiguity-handling, register-return-cleanup-vs-imperative-pair |
| Executor | pending | | | A18 fork: register cleanup-returning vs imperative-pair |
| Critic | pending | | | Expect +1 eslint-disable count in src/commands/ (new ADR-0002 boundary) |
| Troubleshooter (if needed) | n/a | | | |
| Integrator | pending | | | |
| Reflection | pending | | | |

### Phase 1.2 — `useKeybinding({ key, command, when? })`

| Stage | Status | Timestamp | Commit | Note |
|---|---|---|---|---|
| Probe (4 probes) | pending | | | existing-global-keydown-listeners, platform-detection-precedent, use-command-registry-run-shape (depends on 1.1), react-19-listener-cleanup-stability |
| Executor | pending | | | First global keydown listener; platform-aware Cmd/Ctrl normalization |
| Critic | pending | | | |
| Troubleshooter (if needed) | n/a | | | |
| Integrator | pending | | | |
| Reflection | pending | | | |

### Phase 1.3 — `useActiveView` + `<ActiveViewProvider>`

| Stage | Status | Timestamp | Commit | Note |
|---|---|---|---|---|
| Probe (5 probes) | pending | | | dockview-active-panel-event-shape, use-shell-error-path-precedent, panel-data-attribute-precedent, jsdom-focus-event-reliability, active-view-focus-model-jsdoc-shape |
| Executor | pending | | | A18 fork: heuristic vs explicit opt-in vs hybrid focus model |
| Critic | pending | | | |
| Troubleshooter (if needed) | n/a | | | |
| Integrator | pending | | | |
| Reflection | pending | | | |

### Phase 1.4 — `useToast` + `<Toaster>`

| Stage | Status | Timestamp | Commit | Note |
|---|---|---|---|---|
| Probe (5 probes) | pending | | | tsup-css-bundle-entry-pattern, tokens-foundation-json-shape, reduced-motion-precedent, aria-live-region-precedent, a17-style-precedence-jsdoc-phrase |
| Executor | pending | | | A18 fork: aria-live assertion-level. A17 consumer-style test required. New toast-* tokens via `pnpm run tokens`. |
| Critic | pending | | | Token discipline check; A17 unit test verification |
| Troubleshooter (if needed) | n/a | | | |
| Integrator | pending | | | |
| Reflection | pending | | | |

### Phase 1.5 — `useDialog` + `<Dialog>`

| Stage | Status | Timestamp | Commit | Note |
|---|---|---|---|---|
| Probe (6 probes) | pending | | | inert-attribute-browser-support, focus-trap-prior-precedent, use-disclosure-composability, z-index-token-precedent, react-19-strict-mode-focus-restore, a17-style-precedence-dialog-keys |
| Executor | pending | | | A18 fork: inert vs aria-hidden vs hybrid. A17 consumer-style test required. Hand-rolled focus-trap (~100 LOC hard cap). |
| Critic | pending | | | A17 unit test verification; focus-trap LOC cap check |
| Troubleshooter (if needed) | n/a | | | |
| Integrator | pending | | | |
| Reflection | pending | | | |

### Phase 1.6 — `useTooltip` + `<Tooltip>`

| Stage | Status | Timestamp | Commit | Note |
|---|---|---|---|---|
| Probe (6 probes) | pending | | | react-use-id-precedent, anchored-positioning-prior-precedent, tooltip-dismissal-semantics-jsdoc-shape, fake-timer-precedent-for-delays, panel-action-with-tooltip-composition, a17-style-precedence-tooltip-positioning-keys |
| Executor | pending | | | A18 fork: dismissal semantics. A17 consumer-style test required (use top or left key). Hand-rolled positioning (~80 LOC hard cap). |
| Critic | pending | | | A17 unit test verification; compute-position LOC cap check |
| Troubleshooter (if needed) | n/a | | | |
| Integrator | pending | | | |
| Reflection | pending | | | |
