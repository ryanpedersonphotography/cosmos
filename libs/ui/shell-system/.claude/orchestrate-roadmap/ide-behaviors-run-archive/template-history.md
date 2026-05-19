# Template history — IDE-Style Behavior Primitives run

Records which template versions were in use at the start of this run, and any template amendments the auto-amender produced during the run. Read this file when investigating cross-run template drift.

## Versions at run start (2026-05-17)

- executor: v3 (v3.3 amendments: A18 JSDoc spec-ambiguity escape hatch in Step 7)
- critic: v3 (v3.3 amendments: A18 JSDoc spec-ambiguity treated as SOFT-OBSERVATION in CHECK_8)
- integrator: v2
- reflection: v2
- drift-auditor: v2
- phase-0-scaffolder: v2 (v3.2 amendments: A14 bundle — composite candidate scope, pre-init reflection field, idempotent gemini-consult.sh copy, "skip if N/A" rule prefixes, human-readable summary in Step 10, NEW Step 0a pre-flight biome.json worktree-ignore check)
- troubleshooter: v1
- probe: v1
- amender: v1

## Amendments produced during this run

(append as the run progresses — the auto-amender writes here when it confirms a 3rd failure-pattern hit on a `template-issue` classification)
