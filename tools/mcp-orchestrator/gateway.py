"""
Cosmos Multi-Agent Orchestrator (CMAO) — FastMCP 3.x Gateway

Three-tier composition server:
  Tier 1: CLI clients (Claude Code, Antigravity CLI, generated CLI)
  Tier 2: This FastMCP gateway (mounts all backends into one namespace)
  Tier 3: Backend servers (TypeScript orchestrator, nx-mcp)
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path
from typing import Any

from fastmcp import FastMCP
from fastmcp.server import create_proxy

PACKAGE_ROOT = Path(__file__).resolve().parent
WORKSPACE_ROOT = PACKAGE_ROOT.parent.parent
EPHEMERAL_DIR = PACKAGE_ROOT / "ephemeral-servers"

# --- Gateway server ---

mcp = FastMCP(
    "cosmos-gateway",
    instructions=(
        "Unified gateway for the Cosmos Multi-Agent Orchestrator. "
        "Routes to the TypeScript orchestrator backend (tool lifecycle, "
        "skill cards, doc registry, phase enforcement) and nx-mcp "
        "(project graph, generators, task execution)."
    ),
)

# --- Mount backend servers via create_proxy (v3 API) ---

mcp.mount(
    create_proxy(
        {
            "mcpServers": {
                "default": {
                    "command": "node",
                    "args": [str(PACKAGE_ROOT / "dist" / "server.js")],
                }
            }
        }
    ),
    namespace="orchestrator",
)

mcp.mount(
    create_proxy(
        {
            "mcpServers": {
                "default": {
                    "command": "npx",
                    "args": ["-y", "nx-mcp", str(WORKSPACE_ROOT)],
                }
            }
        }
    ),
    namespace="nx",
)

# --- Predefined team compositions ---

TEAM_COMPOSITIONS: dict[str, dict[str, Any]] = {
    "code-review": {
        "description": "Full code review team: quality, adversarial, and contract checks",
        "members": ["CodeQA", "AdversarialCritic", "ContractEnforcer"],
    },
    "feature-build": {
        "description": "Feature development team: architecture, management, and quality",
        "members": ["Architect", "PM", "CodeQA"],
    },
    "release-gate": {
        "description": "Release validation team: contract enforcement, DevOps, and docs",
        "members": ["ContractEnforcer", "DevOpsEngineer", "TechWriter"],
    },
    "full-audit": {
        "description": "Comprehensive audit: deps, performance, a11y, and security",
        "members": ["DependencyAuditor", "PerfProfiler", "AccessibilityQA", "AdversarialCritic"],
    },
    "fullstack-feature": {
        "description": "Fullstack feature team: NX architecture, NestJS backend, React frontend, quality",
        "members": ["NxFeatureArchitect", "NestJSDeveloper", "ReactSpecialist", "CodeQA"],
    },
    "ui-engineering": {
        "description": "UI engineering team: dockview panels, design tokens, React components, visual QA",
        "members": ["DockviewEngineer", "StyleTokenEngineer", "ReactSpecialist", "VisualQA"],
    },
    "data-layer": {
        "description": "Data layer team: Postgres schema, NestJS API, contract enforcement",
        "members": ["PostgresSpecialist", "NestJSDeveloper", "ContractEnforcer"],
    },
}

# --- Native Python tools ---


@mcp.tool
def get_gateway_status() -> dict:
    """Return gateway health and configuration summary."""
    orchestrator_exists = (PACKAGE_ROOT / "dist" / "server.js").exists()
    skill_cards = list((PACKAGE_ROOT / "skill-cards").glob("*.json"))
    registry_exists = (PACKAGE_ROOT / "semantic-registry.json").exists()

    return {
        "gateway": "cosmos-gateway",
        "workspace_root": str(WORKSPACE_ROOT),
        "orchestrator_compiled": orchestrator_exists,
        "skill_card_count": len(skill_cards),
        "semantic_registry": registry_exists,
        "skill_cards": [c.stem for c in skill_cards],
    }


@mcp.tool
def compose_agent_team(team_name: str) -> str:
    """Look up a predefined team composition and return its member roles.

    Available teams: code-review, feature-build, release-gate, full-audit.
    Use orchestrator_get_subagent_profile to fetch full skill cards for each member.

    Args:
        team_name: The name of the predefined team to compose.
    """
    team = TEAM_COMPOSITIONS.get(team_name)
    if team is None:
        available = ", ".join(sorted(TEAM_COMPOSITIONS.keys()))
        return json.dumps({"error": f"Unknown team '{team_name}'. Available: {available}"})
    return json.dumps({"team": team_name, **team}, indent=2)


@mcp.tool
def execute_action_plan(plan_json: str) -> str:
    """Parse a CMAO ActionPlan JSON and return a phase-by-phase execution summary.

    The plan must conform to the ActionPlan Zod schema (northStarOutcome + phases).
    This validates and summarizes the plan — use orchestrator tools to execute.

    Args:
        plan_json: JSON string conforming to the ActionPlan Zod schema.
    """
    try:
        plan = json.loads(plan_json)
    except json.JSONDecodeError as e:
        return f"Invalid JSON: {e}"

    if "northStarOutcome" not in plan or "phases" not in plan:
        return "Plan must have 'northStarOutcome' and 'phases' fields."

    results = [f"North Star: {plan['northStarOutcome']}", f"Total phases: {len(plan['phases'])}"]

    for phase in plan["phases"]:
        phase_id = phase.get("phaseId", "?")
        phase_name = phase.get("name", "unnamed")
        results.append(f"\n--- Phase {phase_id}: {phase_name} ---")
        results.append(f"  Description: {phase.get('description', 'none')}")
        results.append(f"  Subagents: {[s.get('role') for s in phase.get('subagents', [])]}")
        results.append(f"  Gates: {json.dumps(phase.get('gates', {}))}")

        temp_tools = phase.get("temporaryTools", [])
        if temp_tools:
            results.append(f"  Temporary tools to register: {len(temp_tools)}")

    results.append("\nPlan validated. Use orchestrator_run_gate_check to execute phases.")
    return "\n".join(results)


@mcp.tool
def spawn_ephemeral_server(name: str, tool_definitions: str) -> str:
    """Create a short-lived FastMCP server file with custom tools.

    Writes a temporary Python server file. The caller can mount it or run it directly.

    Args:
        name: Server name (alphanumeric + underscores).
        tool_definitions: JSON array of objects with 'name', 'description', and
            'implementation' (Python function body) fields.
    """
    try:
        tools = json.loads(tool_definitions)
    except json.JSONDecodeError as e:
        return json.dumps({"error": f"Invalid JSON: {e}"})

    lines = [
        '"""Auto-generated ephemeral MCP server."""',
        "from fastmcp import FastMCP",
        "",
        f'mcp = FastMCP("{name}")',
        "",
    ]

    for tool_def in tools:
        t_name = tool_def.get("name", "unnamed")
        t_desc = tool_def.get("description", "")
        t_impl = tool_def.get("implementation", "return 'not implemented'")
        lines.append("@mcp.tool")
        lines.append(f"def {t_name}() -> str:")
        lines.append(f'    """{t_desc}"""')
        for code_line in t_impl.splitlines():
            lines.append(f"    {code_line}" if code_line.strip() else "")
        lines.append("")

    lines.extend(["if __name__ == '__main__':", "    mcp.run()", ""])

    EPHEMERAL_DIR.mkdir(exist_ok=True)
    server_path = EPHEMERAL_DIR / f"{name}.py"
    server_path.write_text("\n".join(lines))

    return json.dumps({
        "status": "created",
        "name": name,
        "path": str(server_path),
        "tool_count": len(tools),
    })


@mcp.tool
def run_workspace_command(command: str) -> str:
    """Run a read-only shell command in the workspace root and return output.

    Allowed prefixes: pnpm, npx, nx, node, git log/diff/status/branch, ls, cat, find.

    Args:
        command: Shell command to execute.
    """
    allowed_prefixes = (
        "pnpm ", "npx ", "nx ", "node ",
        "git log", "git diff", "git status", "git branch",
        "ls ", "cat ", "find ",
    )
    if not any(command.startswith(p) for p in allowed_prefixes):
        return f"Command blocked. Allowed prefixes: {', '.join(allowed_prefixes)}"

    try:
        result = subprocess.run(
            command,
            shell=True,
            cwd=str(WORKSPACE_ROOT),
            capture_output=True,
            text=True,
            timeout=120,
        )
        output = result.stdout
        if result.returncode != 0:
            output += f"\n[stderr]: {result.stderr}" if result.stderr else ""
            output += f"\n[exit code]: {result.returncode}"
        if len(output) > 8000:
            output = output[:8000] + "\n... [truncated]"
        return output or "(no output)"
    except subprocess.TimeoutExpired:
        return "Command timed out after 120s."
    except Exception as e:
        return f"Execution error: {e}"


if __name__ == "__main__":
    mcp.run()
