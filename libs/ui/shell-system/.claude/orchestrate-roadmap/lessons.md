# Lessons — Icons run, 2026-05-16

One-line entries appended by the Reflection sub-agent after every phase, classified by root-cause (template-issue / phase-issue / flake / non-issue). Chronological narrative of what was learned.

- **1.1** (template-issue, commit 3e9f4aa): Phases that introduce a new primitive with a co-located CSS file must edit the build's CSS-bundle manifest (here `tsup.config.ts` `PRIMITIVE_CSS`) even when the roadmap's Files-to-edit list omits it — without that edit the primitive's classnames are unreachable from consumers despite passing unit tests.
- **1.3** (template-issue, commit 61302d5): Sub-roadmaps derivative of prior shipped phases must re-grep their Files-to-edit lists against the current example-app tree before emitting — Phase 5d refactored `examples/story-workspace/src/App.tsx` into `workspaces/*.tsx` sub-files, but the 1.3 spec (authored against the pre-5d shape) still listed App.tsx; Executor caught it and edited the right files, but the mismatch costs investigation time on every derivative phase. Pre-spec `grep -rn '<placeholder>' examples/<name>/src` is the deterministic fix.
