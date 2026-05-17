# Friction notes — orchestrate-roadmap e2e-harness-extraction run

**Run:** e2e-harness-extraction (`docs/roadmap-e2e-harness.md`)
**Started from:** master @ `eac635c` (Phase 0 scaffold pending pre-flight commit)
**Skill version:** v3.1 (templates: executor v2, critic v2, integrator v2, reflection v2, drift-auditor v2, phase-0-scaffolder v1; troubleshooter v1, probe v1, amender v1)

This file accumulates execution friction observed during the run. Every Executor / Critic / Troubleshooter / Integrator / Reflection / Drift-Auditor sub-agent reads this as Step 0 before doing its own work — friction observed in earlier phases becomes context that prevents the same friction in later phases.

Distinct from `skill-friction.md` (which captures observations about the skill / template / orchestrator itself, feeding the post-run beta loop). This file is run-level execution context. Both files persist across phases of this run; both get archived to `<run-name>-run-archive/` at run end.

## Format

```
## [Phase <id>] <short title>
**Stage:** Executor | Critic | Troubleshooter | Integrator | Reflection | Drift-Auditor
**Observed:** <one-line description>
**Impact:** <what it broke or slowed>
**Mitigation:** <what to do differently>
```

## Notes

(none yet — first phase begins after pre-flight commit)
