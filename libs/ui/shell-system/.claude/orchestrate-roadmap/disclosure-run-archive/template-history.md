# Template history — Disclosure run

Records template amendments triggered during this run by the Template-Amender (after `auto_amend_threshold: 3` confirmed `template-issue` failure pattern hits). The Drift-Auditor's CHECK_E asserts this file is HEADER-ONLY when no amendments have been applied; do NOT append anything other than amendment records.

## Format (when an amendment lands)

```
### <YYYY-MM-DD> — <template-name> — <one-line summary>

**Trigger:** failure-pattern `<id>` confirmed N times across phases <ids>.
**Amendment:** <diff summary>
**Verified by:** subsequent phase <id> passing without re-hitting the pattern.
```

---

(No amendments yet.)
