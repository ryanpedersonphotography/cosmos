#!/usr/bin/env node
/**
 * Ensures shell-system's dist/ is built and fresher than src/.
 *
 * Why: examples/* scripts (predev/prebuild/pretypecheck/pree2e) all invoke
 * `pnpm --filter shell-system build`. When pnpm runs example scripts in
 * parallel (e.g. `pnpm --filter './examples/*' build`), three concurrent
 * tsup invocations race on the shared dist/ (clean:true wipes it each time).
 *
 * This script:
 *   1. Compares dist/index.js mtime against the newest file under src/.
 *      If dist is up-to-date, exit 0 immediately.
 *   2. Otherwise, acquire an exclusive lock file in the repo root.
 *      The lock-holder runs `pnpm --filter shell-system build`.
 *      Other callers poll until the lock is released, then re-check
 *      freshness and exit 0 without rebuilding.
 *
 * Pure Node — no deps. Resolves the repo root via this file's location
 * so it works from any example's cwd.
 */
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..');
const DIST_ENTRY = join(REPO_ROOT, 'dist', 'index.js');
const SRC_DIR = join(REPO_ROOT, 'src');
const LOCK_PATH = join(REPO_ROOT, '.shell-build.lock');
const LOCK_TIMEOUT_MS = 30_000;
const POLL_INTERVAL_MS = 250;

function newestMtime(dir) {
  let newest = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = newestMtime(full);
      if (sub > newest) newest = sub;
    } else if (entry.isFile()) {
      const m = statSync(full).mtimeMs;
      if (m > newest) newest = m;
    }
  }
  return newest;
}

function isFresh() {
  if (!existsSync(DIST_ENTRY)) return false;
  const distMtime = statSync(DIST_ENTRY).mtimeMs;
  const srcMtime = newestMtime(SRC_DIR);
  return distMtime >= srcMtime;
}

function runBuild() {
  console.log('[ensure-shell-built] dist/ is stale or missing — rebuilding.');
  const result = spawnSync('pnpm', ['--filter', 'shell-system', 'build'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function main() {
  if (isFresh()) {
    process.exit(0);
  }

  let fd;
  try {
    fd = openSync(LOCK_PATH, 'wx');
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    // Another process holds the lock — poll until it disappears.
    const deadline = Date.now() + LOCK_TIMEOUT_MS;
    while (existsSync(LOCK_PATH)) {
      if (Date.now() > deadline) {
        console.error(
          '[ensure-shell-built] timed out waiting for ' +
            LOCK_PATH +
            ' — removing stale lock and retrying.',
        );
        try {
          unlinkSync(LOCK_PATH);
        } catch {
          /* best-effort cleanup */
        }
        return main();
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
    // Lock released. Re-check freshness; the holder likely just built.
    if (isFresh()) process.exit(0);
    return main();
  }

  try {
    closeSync(fd);
    runBuild();
  } finally {
    try {
      unlinkSync(LOCK_PATH);
    } catch {
      /* best-effort cleanup */
    }
  }
}

main().catch((err) => {
  console.error('[ensure-shell-built] error:', err);
  try {
    unlinkSync(LOCK_PATH);
  } catch {
    /* best-effort cleanup */
  }
  process.exit(1);
});
