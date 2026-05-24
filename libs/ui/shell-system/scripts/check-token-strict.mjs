/**
 * Strict token linting — Phases 2 & 3 of graduated token enforcement.
 *
 * Catches raw colors, font-family, font-size, border-radius, and z-index
 * values in component CSS and TSX files. Only scans production component
 * source — stories, fixtures, tests, examples, and token definitions are
 * excluded.
 *
 * Usage:
 *   node libs/ui/shell-system/scripts/check-token-strict.mjs
 *   node libs/ui/shell-system/scripts/check-token-strict.mjs --self-test
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = resolve(__dirname, '../../../..');
const SHELL_SRC = resolve(__dirname, '../src');
const BASELINE_FILE = resolve(__dirname, '../src/tokens/token-strict-baseline.json');

const EXCLUDE_DIRS = new Set(['node_modules', 'dist', 'coverage', '.nx', 'build']);

const CSS_NAMED_COLORS = new Set([
  'aliceblue','antiquewhite','aqua','aquamarine','azure','beige','bisque','black',
  'blanchedalmond','blue','blueviolet','brown','burlywood','cadetblue','chartreuse',
  'chocolate','coral','cornflowerblue','cornsilk','crimson','cyan','darkblue',
  'darkcyan','darkgoldenrod','darkgray','darkgreen','darkgrey','darkkhaki',
  'darkmagenta','darkolivegreen','darkorange','darkorchid','darkred','darksalmon',
  'darkseagreen','darkslateblue','darkslategray','darkslategrey','darkturquoise',
  'darkviolet','deeppink','deepskyblue','dimgray','dimgrey','dodgerblue','firebrick',
  'floralwhite','forestgreen','fuchsia','gainsboro','ghostwhite','gold','goldenrod',
  'gray','green','greenyellow','grey','honeydew','hotpink','indianred','indigo',
  'ivory','khaki','lavender','lavenderblush','lawngreen','lemonchiffon','lightblue',
  'lightcoral','lightcyan','lightgoldenrodyellow','lightgray','lightgreen','lightgrey',
  'lightpink','lightsalmon','lightseagreen','lightskyblue','lightslategray',
  'lightslategrey','lightsteelblue','lightyellow','lime','limegreen','linen','magenta',
  'maroon','mediumaquamarine','mediumblue','mediumorchid','mediumpurple',
  'mediumseagreen','mediumslateblue','mediumspringgreen','mediumturquoise',
  'mediumvioletred','midnightblue','mintcream','mistyrose','moccasin','navajowhite',
  'navy','oldlace','olive','olivedrab','orange','orangered','orchid','palegoldenrod',
  'palegreen','paleturquoise','palevioletred','papayawhip','peachpuff','peru','pink',
  'plum','powderblue','purple','rebeccapurple','red','rosybrown','royalblue',
  'saddlebrown','salmon','sandybrown','seagreen','seashell','sienna','silver',
  'skyblue','slateblue','slategray','slategrey','snow','springgreen','steelblue',
  'tan','teal','thistle','tomato','turquoise','violet','wheat','white','whitesmoke',
  'yellow','yellowgreen',
]);

const ALLOWED_KEYWORDS = new Set([
  '0','none','transparent','currentcolor','inherit','initial','unset','auto',
  'canvas','canvastext','buttonface','buttontext','linktext',
]);

const RADIUS_PROPERTIES = new Set([
  'border-radius','border-top-left-radius','border-top-right-radius',
  'border-bottom-left-radius','border-bottom-right-radius',
  'border-start-start-radius','border-start-end-radius',
  'border-end-start-radius','border-end-end-radius',
]);

// --- v1 + v2 token-category matchers ---
// Each regex matches var() references for a semantic category across both
// the flat v1 names and the layered v2 names from token-v2-mapping.json.

const FONT_TOKEN_RE = /var\(--shell-(?:font-|ref-typography-font-)/;
const TEXT_TOKEN_RE = /var\(--shell-(?:text-|domain-typography-text-)/;
const RADIUS_TOKEN_RE = /var\(--shell-(?:radius-|ref-radius-|domain-workbench-radius-|component-(?:card|kanban-column)-radius)/;
const SPACE_TOKEN_RE = /var\(--shell-(?:space-|ref-spacing-)/;
const Z_TOKEN_RE = /var\(--shell-(?:z-|ref-z-)/;

// --- File collection ---

function collectCssFiles() {
  const results = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (EXCLUDE_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.css')) {
        const rel = relative(SHELL_SRC, full);
        if (rel.startsWith('tokens/') || rel === 'preset.css') continue;
        results.push(full);
      }
    }
  }
  walk(SHELL_SRC);
  return results;
}

function collectTsxFiles() {
  const results = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (EXCLUDE_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      const rel = relative(SHELL_SRC, full);
      if (entry.isDirectory()) {
        if (rel.startsWith('internal') || rel.startsWith('tokens')) continue;
        walk(full);
      } else if (entry.name.endsWith('.tsx')) {
        if (entry.name.includes('.stories.') || entry.name.includes('.fixtures.')) continue;
        if (rel.includes('tests/') || rel.includes('examples/')) continue;
        results.push(full);
      }
    }
  }
  walk(SHELL_SRC);
  return results;
}

// --- CSS checking ---

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function isInsideVarFallback(value, matchIndex) {
  const before = value.substring(0, matchIndex);
  const varOpens = (before.match(/var\(/g) || []).length;
  const commasAfterLastVar = before.substring(before.lastIndexOf('var(')).includes(',');
  return varOpens > 0 && commasAfterLastVar;
}

function hasRawColor(value) {
  const patterns = [
    /#[0-9a-fA-F]{3,8}\b/g,
    /\brgba?\s*\(/g,
    /\bhsla?\s*\(/g,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(value)) !== null) {
      if (!isInsideVarFallback(value, match.index)) {
        return { found: true, raw: match[0] };
      }
    }
  }

  const words = value.split(/[\s,():;/]+/);
  for (const word of words) {
    const lower = word.toLowerCase();
    if (CSS_NAMED_COLORS.has(lower) && !ALLOWED_KEYWORDS.has(lower)) {
      const idx = value.indexOf(word);
      if (!isInsideVarFallback(value, idx)) {
        return { found: true, raw: word };
      }
    }
  }

  return { found: false };
}

function checkCssFile(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const stripped = stripComments(content);
  const lines = stripped.split('\n');
  const violations = [];
  const rel = relative(WORKSPACE_ROOT, filePath);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('/*') || line.startsWith('*') || line === '}' || line === '{') continue;

    const declMatch = line.match(/^([\w-]+)\s*:\s*(.+?)\s*;?\s*$/);
    if (!declMatch) continue;

    const [, prop, value] = declMatch;
    const propLower = prop.toLowerCase();

    // Rule 1: No raw colors in any declaration value
    const colorCheck = hasRawColor(value);
    if (colorCheck.found) {
      violations.push({ file: rel, line: i + 1, rule: 'no-raw-color', property: prop, value: colorCheck.raw, full: value });
    }

    // Rule 2: No raw font-family
    if (propLower === 'font-family' && !FONT_TOKEN_RE.test(value)) {
      if (!ALLOWED_KEYWORDS.has(value.toLowerCase().trim())) {
        violations.push({ file: rel, line: i + 1, rule: 'no-raw-font-family', property: prop, value, full: value });
      }
    }

    // Rule 3: No raw font-size
    if (propLower === 'font-size') {
      const v = value.trim();
      if (!TEXT_TOKEN_RE.test(v) && v !== '0' && v !== 'inherit' && v !== 'initial' && v !== 'unset') {
        violations.push({ file: rel, line: i + 1, rule: 'no-raw-font-size', property: prop, value: v, full: value });
      }
    }

    // Rule 4: No raw border-radius
    if (RADIUS_PROPERTIES.has(propLower)) {
      const v = value.trim();
      if (v === '0' || v === '50%' || v === '9999px') continue;
      if (RADIUS_TOKEN_RE.test(v)) continue;
      if (SPACE_TOKEN_RE.test(v)) {
        violations.push({ file: rel, line: i + 1, rule: 'no-space-as-radius', property: prop, value: v, full: value });
      } else if (!v.includes('var(--shell-') && v !== 'inherit' && v !== 'initial' && v !== 'unset') {
        violations.push({ file: rel, line: i + 1, rule: 'no-raw-radius', property: prop, value: v, full: value });
      }
    }

    // Rule 5: No raw z-index
    if (propLower === 'z-index') {
      const v = value.trim();
      if (v !== 'auto' && v !== 'inherit' && v !== 'initial' && v !== 'unset' && !Z_TOKEN_RE.test(v)) {
        violations.push({ file: rel, line: i + 1, rule: 'no-raw-z-index', property: prop, value: v, full: value });
      }
    }
  }

  return violations;
}

// --- TSX checking ---

function checkTsxFile(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const violations = [];
  const rel = relative(WORKSPACE_ROOT, filePath);
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Look for inline style properties with raw values
    // color/backgroundColor/borderColor/background/boxShadow with raw colors
    const colorProps = line.match(/(color|backgroundColor|borderColor|background|boxShadow|outlineColor)\s*:\s*['"]([^'"]+)['"]/g);
    if (colorProps) {
      for (const match of colorProps) {
        const valueMatch = match.match(/:\s*['"]([^'"]+)['"]/);
        if (!valueMatch) continue;
        const value = valueMatch[1];
        if (value.includes('var(--shell-')) continue;
        if (ALLOWED_KEYWORDS.has(value.toLowerCase())) continue;
        const colorCheck = hasRawColor(value);
        if (colorCheck.found) {
          const propMatch = match.match(/^(\w+)/);
          violations.push({ file: rel, line: i + 1, rule: 'no-raw-color-tsx', property: propMatch?.[1] ?? 'style', value: colorCheck.raw, full: value });
        }
      }
    }

    // fontFamily with raw value
    const fontMatch = line.match(/fontFamily\s*:\s*['"]([^'"]+)['"]/);
    if (fontMatch && !FONT_TOKEN_RE.test(fontMatch[1])) {
      violations.push({ file: rel, line: i + 1, rule: 'no-raw-font-family-tsx', property: 'fontFamily', value: fontMatch[1], full: fontMatch[1] });
    }

    // fontSize with raw number or px
    const sizeMatch = line.match(/fontSize\s*:\s*(\d+|'[^']+"|"[^"]+")/) ;
    if (sizeMatch) {
      const raw = sizeMatch[1].replace(/['"]/g, '');
      if (!TEXT_TOKEN_RE.test(raw) && raw !== '0' && raw !== 'inherit') {
        violations.push({ file: rel, line: i + 1, rule: 'no-raw-font-size-tsx', property: 'fontSize', value: raw, full: raw });
      }
    }

    // borderRadius with raw number or px
    const radiusMatch = line.match(/borderRadius\s*:\s*(\d+|'[^']+"|"[^"]+"|`[^`]+`)/);
    if (radiusMatch) {
      const raw = radiusMatch[1].replace(/['"`]/g, '');
      if (raw === '0' || raw === '50%' || raw === '9999px') continue;
      if (RADIUS_TOKEN_RE.test(raw)) continue;
      if (SPACE_TOKEN_RE.test(raw)) {
        violations.push({ file: rel, line: i + 1, rule: 'no-space-as-radius-tsx', property: 'borderRadius', value: raw, full: raw });
      } else if (!raw.includes('var(--shell-')) {
        violations.push({ file: rel, line: i + 1, rule: 'no-raw-radius-tsx', property: 'borderRadius', value: raw, full: raw });
      }
    }

    // zIndex with raw number
    const zMatch = line.match(/zIndex\s*:\s*(\d+)/);
    if (zMatch && !Z_TOKEN_RE.test(line)) {
      violations.push({ file: rel, line: i + 1, rule: 'no-raw-z-index-tsx', property: 'zIndex', value: zMatch[1], full: zMatch[1] });
    }
  }

  return violations;
}

// --- Baseline ---

function loadBaseline() {
  if (!existsSync(BASELINE_FILE)) return new Set();
  const raw = JSON.parse(readFileSync(BASELINE_FILE, 'utf-8'));
  const keys = new Set();
  for (const entry of raw.entries) {
    keys.add(`${entry.file}::${entry.rule}::${entry.property}`);
  }
  return keys;
}

function isBaselined(baseline, violation) {
  return baseline.has(`${violation.file}::${violation.rule}::${violation.property}`);
}

// --- Self-test ---

function runSelfTest() {
  console.log('Running self-test...\n');
  let passed = 0;
  let failed = 0;

  function check(desc, fn) {
    try {
      fn();
      console.log(`  PASS: ${desc}`);
      passed++;
    } catch (e) {
      console.log(`  FAIL: ${desc} — ${e.message}`);
      failed++;
    }
  }

  check('raw hex color detected', () => {
    const r = hasRawColor('color: #fff');
    if (!r.found) throw new Error('should detect #fff');
  });
  check('raw rgba detected', () => {
    const r = hasRawColor('background: rgba(0, 0, 0, 0.5)');
    if (!r.found) throw new Error('should detect rgba');
  });
  check('var() token is clean', () => {
    const r = hasRawColor('color: var(--shell-fg-color)');
    if (r.found) throw new Error('should not flag token');
  });
  check('var() fallback is allowed', () => {
    const r = hasRawColor('color: var(--shell-fg-color, #fff)');
    if (r.found) throw new Error('should allow fallback');
  });
  check('named color detected', () => {
    const r = hasRawColor('color: red');
    if (!r.found) throw new Error('should detect named color');
  });
  check('transparent is allowed', () => {
    const r = hasRawColor('background: transparent');
    if (r.found) throw new Error('should allow transparent');
  });
  check('currentColor is allowed', () => {
    const r = hasRawColor('color: currentColor');
    if (r.found) throw new Error('should allow currentColor');
  });

  console.log(`\nSelf-test: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

// --- Main ---

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
}

const baseline = loadBaseline();
const cssFiles = collectCssFiles();
const tsxFiles = collectTsxFiles();

const allViolations = [];
for (const f of cssFiles) allViolations.push(...checkCssFile(f));
for (const f of tsxFiles) allViolations.push(...checkTsxFile(f));

const newErrors = [];
const baselineMatches = [];
const baselineHits = new Set();

for (const v of allViolations) {
  const key = `${v.file}::${v.rule}::${v.property}`;
  if (isBaselined(baseline, v)) {
    baselineMatches.push(v);
    baselineHits.add(key);
  } else {
    newErrors.push(v);
  }
}

// Stale baseline
const staleEntries = [];
for (const key of baseline) {
  if (!baselineHits.has(key)) {
    staleEntries.push(key);
  }
}

// --- Output ---

if (newErrors.length > 0) {
  console.error('\n--- Strict token violations (blocking) ---\n');
  for (const v of newErrors) {
    console.error(`  ERROR [${v.rule}] ${v.file}:${v.line} — ${v.property}: ${v.value}`);
  }
}

if (baselineMatches.length > 0) {
  console.log(`\n--- Baseline-known violations (${baselineMatches.length}, not blocking) ---\n`);
  for (const v of baselineMatches) {
    console.log(`  BASELINE [${v.rule}] ${v.file}:${v.line} — ${v.property}: ${v.value}`);
  }
}

if (staleEntries.length > 0) {
  console.warn('\n--- Stale baseline entries ---\n');
  for (const key of staleEntries) {
    console.warn(`  STALE: ${key}`);
  }
}

console.log(`\n--- Summary ---`);
console.log(`  CSS files scanned: ${cssFiles.length}`);
console.log(`  TSX files scanned: ${tsxFiles.length}`);
console.log(`  New violations: ${newErrors.length}${newErrors.length > 0 ? ' (BLOCKING)' : ''}`);
console.log(`  Baseline-known: ${baselineMatches.length}`);
console.log(`  Stale baseline: ${staleEntries.length}`);

if (newErrors.length > 0) {
  console.error(`\n${newErrors.length} strict token violation(s) found.`);
  process.exit(1);
} else {
  console.log(`\nStrict token check passed.`);
}
