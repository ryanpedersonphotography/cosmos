import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

export function checkPhaseGates(handoffPath: string): boolean {
  if (!fs.existsSync(handoffPath)) {
    console.warn(`[CMAO Enforcer] handoff.md not found at ${handoffPath}. Creating a default execution file.`);
    const defaultHandoffContent = `
# CMAO Action Plan — Handoff Control

## Metadata
<!-- { "activePhase": 1, "totalPhases": 3 } -->

## Execution Plan
### Phase 1: Tool Skeleton Scaffolding
- [x] Create directory schemas
- [x] Define Zod validation schemas
- **Gate criteria:** Lints passing, compile check successful.

### Phase 2: Dynamic Server Implementation
- [ ] Implement stdio protocol message parsing
- [ ] Implement chokidar dynamic file hot-loader
- **Gate criteria:** Stdio unit tests passing.

---

## Friction & Remediation Library
*No friction items logged yet.*
    `;
    fs.writeFileSync(handoffPath, defaultHandoffContent.trim(), 'utf-8');
  }

  const content = fs.readFileSync(handoffPath, 'utf8');
  
  // Extract Metadata block
  const match = content.match(/<!--\s*({.*?})\s*-->/);
  if (!match) {
    throw new Error("Metadata block '<!-- { ... } -->' not found in handoff.md");
  }
  
  let metadata: { activePhase: number; totalPhases: number };
  try {
    metadata = JSON.parse(match[1]);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'unknown';
    throw new Error(`Failed to parse handoff metadata: ${message}`);
  }

  const activePhase = metadata.activePhase;
  console.log(`[CMAO Enforcer] Evaluating Gates for Phase ${activePhase}...`);

  try {
    // 1. Run global lints
    console.log("[CMAO Enforcer] Running ESLint checks...");
    execSync('pnpm nx run-many -t lint --parallel=3', { stdio: 'inherit' });

    // 2. Run unit tests
    console.log("[CMAO Enforcer] Running Vitest checks...");
    execSync('pnpm nx run-many -t test --parallel=3', { stdio: 'inherit' });

    // 3. Fire Codex Adversarial Code Audit on modified files (if any are modified)
    console.log("[CMAO Enforcer] Inspecting changed files for Adversarial Audit...");
    let modifiedFiles: string[] = [];
    try {
      modifiedFiles = execSync('git diff --name-only', { encoding: 'utf8' })
        .split('\n')
        .map(f => f.trim())
        .filter(f => f.length > 0 && (f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.js') || f.endsWith('.jsx')));
    } catch (gitErr: unknown) {
      const message = gitErr instanceof Error ? gitErr.message : 'unknown';
      console.warn(`[CMAO Enforcer] Unable to fetch git diff (${message}). Skipping file-level Codex audits.`);
    }

    if (modifiedFiles.length > 0) {
      console.log(`[CMAO Enforcer] Found ${modifiedFiles.length} modified files to audit.`);
      for (const file of modifiedFiles) {
        const absoluteFilePath = path.resolve(file);
        if (!fs.existsSync(absoluteFilePath)) continue;
        
        console.log(`[CMAO Enforcer] Invoking Codex for adversarial check on: ${file}`);
        // Read file contents to supply to Codex CLI
        const fileData = fs.readFileSync(absoluteFilePath, 'utf8').slice(0, 3000); // truncate if very large
        
        try {
          // Use 'codex exec' with safe read-only sandbox mode and high reasoning effort
          const escapedPrompt = `Analyze the following file contents for security flaws, hook race conditions, or monorepo boundary crossings. File: ${file}\n\nContents:\n${fileData}`;
          execSync(`codex exec -s read-only -m gpt-5.3-codex -c model_reasoning_effort=high "${escapedPrompt.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
        } catch (codexErr: unknown) {
          const message = codexErr instanceof Error ? codexErr.message : 'unknown';
          console.warn(`[CMAO Enforcer] Codex audit failed for file ${file}: ${message}`);
          throw new Error(`Codex audit failed on file: ${file}`);
        }
      }
    } else {
      console.log("[CMAO Enforcer] No modified script files found. Skipping Codex code audits.");
    }

    // 4. Check Phase progression limits
    if (activePhase >= metadata.totalPhases) {
      console.log(`[CMAO Enforcer] Phase ${activePhase} is the final phase. No more phases to unlock.`);
      return true;
    }

    // Update active phase inside metadata block if all validations passed
    const nextPhase = activePhase + 1;
    const updatedContent = content.replace(
      match[0],
      `<!-- { "activePhase": ${nextPhase}, "totalPhases": ${metadata.totalPhases} } -->`
    );
    
    fs.writeFileSync(handoffPath, updatedContent, 'utf8');
    console.log(`[CMAO Enforcer] Phase ${activePhase} GATES CLEARED. Unlocked Phase ${nextPhase}.`);
    return true;
    
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'unknown';
    console.error(`[CMAO Enforcer] GATE VERIFICATION FAILED: ${message}`);
    
    // Log friction report back to handoff.md
    const updatedContent = fs.readFileSync(handoffPath, 'utf8');
    const frictionItem = `\n* **Phase ${activePhase} Failure [${new Date().toISOString()}]:** Gate checks failed due to error: ${message}\n`;
    const frictionIdx = updatedContent.indexOf('## Friction & Remediation Library');
    
    if (frictionIdx !== -1) {
      const newContent = updatedContent.slice(0, frictionIdx + 33) + frictionItem + updatedContent.slice(frictionIdx + 33);
      fs.writeFileSync(handoffPath, newContent, 'utf-8');
    }
    
    return false;
  }
}

// CLI Execution entrypoint
if (require.main === module) {
  const handoffPath = path.resolve(process.cwd(), 'handoff.md');
  const success = checkPhaseGates(handoffPath);
  process.exit(success ? 0 : 1);
}
