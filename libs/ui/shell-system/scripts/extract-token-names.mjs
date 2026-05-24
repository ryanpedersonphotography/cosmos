/**
 * Extract all defined --shell-* custom property names from generated token CSS.
 * Outputs token-names.json — the manifest used by check-shell-tokens.mjs.
 *
 * Run via: node libs/ui/shell-system/scripts/extract-token-names.mjs
 * Or via: pnpm tokens (which runs build-tokens.mjs then this)
 */
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOKENS_DIR = resolve(__dirname, '../src/tokens');
const OUTPUT = join(TOKENS_DIR, 'token-names.json');

function collectCssFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectCssFiles(full));
    } else if (entry.name.endsWith('.css')) {
      results.push(full);
    }
  }
  return results;
}

function extractTokenNames(cssFiles) {
  const names = new Set();
  const definitionPattern = /(--shell-[a-z0-9-]+)\s*:/g;

  for (const file of cssFiles) {
    const content = readFileSync(file, 'utf-8');
    const stripped = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    let match;
    while ((match = definitionPattern.exec(stripped)) !== null) {
      names.add(match[1]);
    }
  }
  return [...names].sort();
}

const ROOT = resolve(__dirname, '..');
const MAPPING_PATH = join(ROOT, 'tokens/token-v2-mapping.json');

const cssFiles = collectCssFiles(TOKENS_DIR);
const tokenNames = extractTokenNames(cssFiles);

if (existsSync(MAPPING_PATH)) {
  const mapping = JSON.parse(readFileSync(MAPPING_PATH, 'utf-8'));
  const v2Set = new Set(mapping.mappings.map((m) => m.v2));
  const compatSet = new Set(mapping.mappings.map((m) => m.v1));

  const v2 = tokenNames.filter((n) => v2Set.has(n));
  const compat = tokenNames.filter((n) => compatSet.has(n));

  writeFileSync(
    OUTPUT,
    JSON.stringify({ v2, compat, all: tokenNames }, null, 2) + '\n',
  );
  console.log(
    `Extracted ${tokenNames.length} token names (${v2.length} v2, ${compat.length} compat) to ${OUTPUT}`,
  );
} else {
  writeFileSync(OUTPUT, JSON.stringify(tokenNames, null, 2) + '\n');
  console.log(`Extracted ${tokenNames.length} token names to ${OUTPUT}`);
}
