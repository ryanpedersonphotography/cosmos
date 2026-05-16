# Lessons — Icons run, 2026-05-16

One-line entries appended by the Reflection sub-agent after every phase, classified by root-cause (template-issue / phase-issue / flake / non-issue). Chronological narrative of what was learned.

- **1.1** (template-issue, commit 3e9f4aa): Phases that introduce a new primitive with a co-located CSS file must edit the build's CSS-bundle manifest (here `tsup.config.ts` `PRIMITIVE_CSS`) even when the roadmap's Files-to-edit list omits it — without that edit the primitive's classnames are unreachable from consumers despite passing unit tests.
