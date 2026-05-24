/**
 * Check that all var(--shell-*) references in the workspace resolve to
 * defined tokens in token-names.json.
 *
 * Phase 1 of graduated token linting — catches unknown token references.
 * Does NOT enforce raw color/radius/font rules (that's Phase 2/3).
 *
 * Supports a baseline file (token-lint-baseline.json) so pre-existing
 * unknown references don't block CI. Only NEW unknown references fail.
 * Stale baseline entries (references that no longer exist) are warned.
 *
 * TODO: The baseline must only shrink. Do not add new baseline entries
 * without explicit approval.
 *
 * Usage:
 *   node libs/ui/shell-system/scripts/check-shell-tokens.mjs
 *   node libs/ui/shell-system/scripts/check-shell-tokens.mjs --self-test
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = resolve(__dirname, '../../../..');
const TOKEN_MANIFEST = resolve(__dirname, '../src/tokens/token-names.json');
const BASELINE_FILE = resolve(__dirname, '../src/tokens/token-lint-baseline.json');

// Consumer-scoped CSS custom properties that are intentionally undefined in
// the token manifest. These are set per-instance by consumers, not by the
// token pipeline. Each entry should have a comment explaining why.
const ALLOWED_CONSUMER_VARS = new Set([
  '--shell-icon-size', // Consumer-scoped sizing var with var(--shell-space-16) fallback in icons.css
]);

const SCAN_DIRS = ['libs', 'apps'].map((d) => join(WORKSPACE_ROOT, d));
const EXTENSIONS = new Set(['.css', '.ts', '.tsx']);
const EXCLUDE_DIRS = new Set([
  'node_modules', 'dist', 'coverage', '.nx', '.next', 'build',
]);
const EXCLUDE_PATHS = [
  'libs/ui/shell-system/src/tokens/',
  'token-names.json',
  'storybook-static/',
];

function loadManifest() {
  if (!existsSync(TOKEN_MANIFEST)) {
    console.error(
      'Error: token-names.json not found at',
      TOKEN_MANIFEST,
      '\nRun "pnpm tokens" to regenerate token-names.json.',
    );
    process.exit(2);
  }
  const raw = JSON.parse(readFileSync(TOKEN_MANIFEST, 'utf-8'));
  const names = Array.isArray(raw) ? raw : raw.all;
  return new Set(names);
}

function loadBaseline() {
  if (!existsSync(BASELINE_FILE)) {
    return { keys: new Set(), entries: [] };
  }
  const raw = JSON.parse(readFileSync(BASELINE_FILE, 'utf-8'));
  const keys = new Set();
  for (const entry of raw.entries) {
    for (const ref of entry.references) {
      for (const line of ref.lines) {
        keys.add(`${entry.token}::${ref.file}::${line}`);
      }
    }
  }
  return { keys, entries: raw.entries };
}

function isBaselined(baseline, tokenName, relPath, line) {
  return baseline.keys.has(`${tokenName}::${relPath}::${line}`);
}

function collectFiles(dir) {
  const results = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (EXCLUDE_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else {
      const ext = entry.name.slice(entry.name.lastIndexOf('.'));
      if (EXTENSIONS.has(ext)) {
        const rel = relative(WORKSPACE_ROOT, full);
        const excluded = EXCLUDE_PATHS.some((p) => rel.includes(p));
        if (!excluded) results.push(full);
      }
    }
  }
  return results;
}

function findReferences(file) {
  const content = readFileSync(file, 'utf-8');
  const refs = [];

  // Pattern 1: literal var(--shell-*) references in CSS and inline styles
  const literalPattern = /var\(\s*(--shell-[a-z0-9-]+)/g;
  let match;
  while ((match = literalPattern.exec(content)) !== null) {
    const tokenName = match[1];
    const lineNum = content.substring(0, match.index).split('\n').length;
    refs.push({ tokenName, line: lineNum });
  }

  // Pattern 2: dynamic references via template literals or string values
  // e.g. name: '--shell-foo-bar' or `var(${token.name})`
  // We catch the token name strings themselves in .ts/.tsx files
  const ext = file.slice(file.lastIndexOf('.'));
  if (ext === '.ts' || ext === '.tsx') {
    const stringPattern = /['"`](--shell-[a-z0-9-]+)['"`]/g;
    while ((match = stringPattern.exec(content)) !== null) {
      const tokenName = match[1];
      const lineNum = content.substring(0, match.index).split('\n').length;
      // Avoid duplicating refs already caught by the literal pattern
      if (!refs.some((r) => r.tokenName === tokenName && r.line === lineNum)) {
        refs.push({ tokenName, line: lineNum });
      }
    }
  }

  return refs;
}

function runSelfTest(validTokens) {
  console.log('Running self-test...\n');
  const cases = [
    { input: 'color: var(--shell-fg-color)', token: '--shell-fg-color', shouldPass: true, desc: 'known token passes' },
    { input: 'color: var(--shell-does-not-exist-xyz)', token: '--shell-does-not-exist-xyz', shouldPass: false, desc: 'unknown token fails' },
    { input: 'color: var(--shell-fg-color, #fff)', token: '--shell-fg-color', shouldPass: true, desc: 'fallback reference with known token passes' },
    { input: 'color: var(--shell-nonexistent, red)', token: '--shell-nonexistent', shouldPass: false, desc: 'fallback reference still fails if token unknown' },
    { input: 'color: var(--app-custom-thing)', token: null, shouldPass: true, desc: 'non-shell variables are ignored' },
  ];

  let passed = 0;
  let failed = 0;

  for (const c of cases) {
    const pattern = /var\(\s*(--shell-[a-z0-9-]+)/g;
    const match = pattern.exec(c.input);
    const foundToken = match ? match[1] : null;

    if (c.token === null) {
      if (foundToken === null) {
        console.log(`  PASS: ${c.desc}`);
        passed++;
      } else {
        console.log(`  FAIL: ${c.desc} — expected no match, got ${foundToken}`);
        failed++;
      }
      continue;
    }

    if (foundToken !== c.token) {
      console.log(`  FAIL: ${c.desc} — expected token ${c.token}, got ${foundToken}`);
      failed++;
      continue;
    }

    const isValid = validTokens.has(foundToken);
    if (c.shouldPass && isValid) {
      console.log(`  PASS: ${c.desc}`);
      passed++;
    } else if (!c.shouldPass && !isValid) {
      console.log(`  PASS: ${c.desc}`);
      passed++;
    } else {
      console.log(`  FAIL: ${c.desc} — valid=${isValid}, expected shouldPass=${c.shouldPass}`);
      failed++;
    }
  }

  console.log(`\nSelf-test: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

// --- Main ---

const args = process.argv.slice(2);
const validTokens = loadManifest();

if (args.includes('--self-test')) {
  runSelfTest(validTokens);
}

const baseline = loadBaseline();
const files = SCAN_DIRS.flatMap(collectFiles);

let newErrorCount = 0;
let baselineHitCount = 0;
const baselineHits = new Set();
const newErrors = [];
const baselineMatches = [];

for (const file of files) {
  const refs = findReferences(file);
  for (const { tokenName, line } of refs) {
    if (validTokens.has(tokenName)) continue;
    if (ALLOWED_CONSUMER_VARS.has(tokenName)) continue;

    const rel = relative(WORKSPACE_ROOT, file);
    if (isBaselined(baseline, tokenName, rel, line)) {
      baselineHitCount++;
      baselineHits.add(`${tokenName}::${rel}::${line}`);
      baselineMatches.push({ rel, line, tokenName });
    } else {
      newErrorCount++;
      newErrors.push({ rel, line, tokenName });
    }
  }
}

// Check for stale baseline entries
const staleEntries = [];
for (const key of baseline.keys) {
  if (!baselineHits.has(key)) {
    const [token, file, line] = key.split('::');
    staleEntries.push({ token, file, line });
  }
}

// --- Output ---

if (newErrors.length > 0) {
  console.error('\n--- NEW unknown token references (blocking) ---\n');
  for (const { rel, line, tokenName } of newErrors) {
    console.error(`  ERROR: ${rel}:${line} — unknown token "${tokenName}"`);
  }
}

if (baselineMatches.length > 0) {
  console.log(`\n--- Baseline-known unknown tokens (${baselineHitCount} references, not blocking) ---\n`);
  for (const { rel, line, tokenName } of baselineMatches) {
    console.log(`  BASELINE: ${rel}:${line} — "${tokenName}"`);
  }
}

if (staleEntries.length > 0) {
  console.warn('\n--- Stale baseline entries (reference no longer exists) ---\n');
  for (const { token, file, line } of staleEntries) {
    console.warn(`  STALE: "${token}" in ${file}:${line} — remove from token-lint-baseline.json`);
  }
}

// Summary
console.log(`\n--- Summary ---`);
console.log(`  Files scanned: ${files.length}`);
console.log(`  New unknown tokens: ${newErrors.length}${newErrors.length > 0 ? ' (BLOCKING)' : ''}`);
console.log(`  Baseline-known: ${baselineHitCount}`);
console.log(`  Stale baseline entries: ${staleEntries.length}${staleEntries.length > 0 ? ' (clean up baseline)' : ''}`);

if (newErrors.length > 0) {
  console.error(`\n${newErrors.length} NEW unknown shell token reference(s) found. Fix these before merging.`);
  process.exit(1);
} else {
  console.log(`\nNo new unknown tokens. Gate passed.`);
}
