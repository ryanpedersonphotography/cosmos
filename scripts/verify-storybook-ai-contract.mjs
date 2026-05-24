#!/usr/bin/env node

/**
 * Storybook AI contract verification script.
 *
 * Scoped enforcement:
 *   FAIL  for vNext components (Primitives vNext/**, Tools vNext/**, Compositions vNext/**, Foundations/**)
 *   WARN  for Legacy/**, deprecated, manual-only, visual-only
 *   SKIP  if tagged !manifest
 *
 * Checks manifest at storybook-static/manifests/components.json after build-storybook.
 *
 * Usage: node scripts/verify-storybook-ai-contract.mjs [--storybook-static-dir path]
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { argv, exit } from 'node:process';

const staticDir =
  argv.find((a) => a.startsWith('--storybook-static-dir='))?.split('=')[1] ??
  'apps/storybook-host/storybook-static';

const manifestPath = resolve(staticDir, 'manifests/components.json');

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(`FAIL: ${msg}`);
}
function warn(msg) {
  warnings.push(`WARN: ${msg}`);
}

// --- Check 1: manifest exists ---
if (!existsSync(manifestPath)) {
  fail(`Manifest not found at ${manifestPath}. Run build-storybook first.`);
  report();
  exit(1);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
} catch (e) {
  fail(`Failed to parse manifest: ${e.message}`);
  report();
  exit(1);
}

const components = manifest.components ?? manifest.entries ?? [];
const isVNext = (title) =>
  /^(Primitives vNext|Tools vNext|Compositions vNext|Foundations)\//i.test(
    title ?? ''
  );
const isLegacy = (title) => /^Legacy\//i.test(title ?? '');

for (const component of Object.values(components)) {
  const title = component.title ?? component.id ?? 'unknown';
  const enforce = isVNext(title) ? 'fail' : isLegacy(title) ? 'warn' : 'warn';
  const report = enforce === 'fail' ? fail : warn;

  // Check component description
  if (!component.description && !component.summary) {
    report(`${title}: missing component description or @summary`);
  }

  // Check props
  const props = component.props ?? component.argTypes ?? {};
  for (const [propName, propDef] of Object.entries(props)) {
    const desc =
      propDef.description ?? propDef.type?.summary ?? propDef.table?.type?.summary;
    if (!desc) {
      report(`${title}.${propName}: missing prop description`);
    }
  }

  // Check stories
  const stories = component.stories ?? [];
  for (const story of Object.values(stories)) {
    const storyName = story.name ?? story.id ?? 'unnamed';

    if (!story.description && !story.summary) {
      report(`${title}/${storyName}: missing story description or @summary`);
    }

    // Check for opaque wrappers in snippet
    const snippet = story.code ?? story.source ?? '';
    const opaquePatterns = [
      /Demo\s*\/>/,
      /ExampleWrapper/,
      /<\w+Demo\b/,
    ];
    for (const pattern of opaquePatterns) {
      if (pattern.test(snippet)) {
        report(
          `${title}/${storyName}: story snippet contains opaque wrapper (${pattern.source})`
        );
      }
    }
  }
}

report();

function report() {
  if (warnings.length > 0) {
    console.log('\n--- Warnings ---');
    for (const w of warnings) console.log(w);
  }

  if (errors.length > 0) {
    console.log('\n--- Errors ---');
    for (const e of errors) console.log(e);
    console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
    exit(1);
  }

  if (warnings.length > 0) {
    console.log(`\n0 errors, ${warnings.length} warning(s) — pass`);
  } else {
    console.log('\nAll checks passed.');
  }
  exit(0);
}
