# Template history — orchestrate-roadmap e2e-harness-extraction run

**Run:** e2e-harness-extraction (`docs/roadmap-e2e-harness.md`)
**Skill version at run start:** v3.1 (templates: executor v2, critic v2, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v1; troubleshooter v1, probe v1, amender v1)

Per-amendment records authored during the post-run beta loop (v3.1 → v3.2). Each amendment cites its source observation(s) from `skill-friction.md`, the template diff applied, the new template version, and the auto-amend trigger (auto-fired via `failure_patterns` count threshold, or proposed manually based on user-confirmed observation).

## Format

```
## A<N> — <short title>
**Source:** skill-friction.md observation(s) #X (link or quote)
**Target template:** templates/<name>.md
**Prior version:** v<n>
**New version:** v<n+1>
**Trigger:** auto (failure_patterns count) | manual (user-approved post-run)
**Rationale:** <why this amendment>
**Diff summary:** <one-paragraph description of what changed>
```

## Records

(none yet — the post-run beta loop appends here)
