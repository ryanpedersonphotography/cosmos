---
description: Plan vNext shell-system work without jumping ahead. Classifies shell requests into phases, audits primitives, and proposes the smallest safe next step. Use when asked to build shell UI, create shell stories, compose shell primitives, or design VS Code-like workspace layouts.
---

# Shell Plan

You are planning vNext shell-system work for the Cosmos NX monorepo.

**Do not implement. Do not edit files. Planning only.**

## Step 1: Classify the request

Determine which phase this request belongs to:

| Phase | Name | Scope |
|-------|------|-------|
| 0 | Foundation | Tokens, types, CSS infra |
| 1 | Primitive architecture | New component in `libs/ui/shell-system/src/` |
| 2 | Primitive story coverage | Isolated vNext stories for existing primitives |
| 3 | Composition story | Proves primitives work together (`Compositions vNext/`) |
| 4 | App integration | Real app usage in `apps/` |

If the request implies a later phase but required earlier phases are incomplete, **stop and say so**.

## Step 2: Audit existing primitives

Use the shell-system-expert MCP tools:

1. `list_primitives` — get the full primitive inventory
2. `verify_primitive_contract` — check live exports for any primitive you plan to use
3. `find_recipe` — find canonical composition patterns
4. `get_convention` — check A17/A18/A20/A22 conventions if relevant

Then check story coverage:

```bash
grep -rl "Primitives vNext" libs/ --include="*.stories.tsx" | sed 's|.*/src/||; s|/.*||' | sort -u
```

## Step 3: Identify gaps

For each primitive the request needs, report:

| Primitive | Exists? | Has vNext stories? | Has MDX doc? | Has !autodocs tag? |
|-----------|---------|--------------------|--------------|--------------------|

## Step 4: Determine if the request jumps ahead

A composition story is jumping ahead if:
- Any required primitive is missing vNext stories
- Any required primitive is missing an MDX doc page
- New shell state architecture would need to be invented inline in the story
- Real tool packages would be imported into shell primitive stories without approval

## Step 5: Propose the smallest safe next step

Output:

1. **Classification:** which phase this request is
2. **Existing primitives:** what can be reused as-is
3. **Missing primitives:** what must be created first
4. **Jump-ahead risk:** low / medium / high
5. **Smallest next step:** the one thing to do next
6. **Files that would change:** list with change type (new / edit / fixture / story)
7. **Approval checkpoint:** explicit question for the user

## Rules

- Primitive behavior belongs in `libs/ui/shell-system/src/**`.
- Composition stories may only compose existing primitives with vNext stories.
- A composition story must not define new shell state architecture inline.
- If primitives are missing, propose primitive work first.
- Do not import real tool packages into shell primitive stories unless explicitly approved.
- Do not hardcode theme classes on Shell — CosmosStoryProvider handles theming via globals.
- Use `ShellRegionToggle` for region toggles, not hand-rolled buttons.
- Always consult shell-system-expert MCP before proposing changes.
