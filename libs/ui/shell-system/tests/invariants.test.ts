import { describe, it, expect } from 'vitest';
import * as ts from 'typescript';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';

const REPO = resolve(__dirname, '..');

const PRIMITIVES = [
  'shell',
  'panel',
  'toolbar',
  'splitter',
  'split-surface',
  'dock-surface',
] as const;

const RUNTIME_DEPS_ALLOWLIST = new Set([
  'dockview-react',
  'react-resizable-layout',
  'react-resizable-panels',
]);

const UI_LIB_BAN = [
  '@radix-ui',
  '@base-ui/react',
  'styled-components',
  '@emotion/react',
  '@emotion/styled',
  '@mui/material',
  '@chakra-ui/react',
  '@mantine/core',
  '@headlessui/react',
];

function walk(dir: string, predicate: (path: string) => boolean): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full, predicate));
    } else if (predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function extractModuleSpecifiers(sf: ts.SourceFile): string[] {
  const out: string[] = [];
  ts.forEachChild(sf, (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      out.push(node.moduleSpecifier.text);
    }
  });
  return out;
}

function extractValueModuleSpecifiers(sf: ts.SourceFile): string[] {
  const out: string[] = [];
  ts.forEachChild(sf, (node) => {
    if (
      ts.isImportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      !node.importClause?.isTypeOnly
    ) {
      out.push(node.moduleSpecifier.text);
    }
  });
  return out;
}

function getValueModuleEdges(filePath: string): string[] {
  const source = readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);
  return extractValueModuleSpecifiers(sf);
}

function getStaticModuleEdges(filePath: string): string[] {
  const source = readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);
  return extractModuleSpecifiers(sf);
}

function rel(p: string): string {
  return relative(REPO, p);
}

describe('library invariants', () => {
  describe('module-edge helper', () => {
    it('walks both ImportDeclaration and ExportDeclaration with module specifiers', () => {
      const fixture =
        "import { a } from './a';\n" +
        "export { b } from './b';\n" +
        'export const c = 1;\n' +
        "export type { D } from './d';\n";
      const sf = ts.createSourceFile('fixture.ts', fixture, ts.ScriptTarget.Latest, true);
      expect(extractModuleSpecifiers(sf)).toEqual(['./a', './b', './d']);
    });
  });

  describe('tool zero-imports', () => {
    const toolDirs = ['examples/showcase/src/tools', 'examples/starter-workspace/src/tools'];

    it('files under example tool folders have zero shell-system value imports', () => {
      const files = toolDirs.flatMap((dir) =>
        walk(resolve(REPO, dir), (p) => /\.(ts|tsx)$/.test(p)),
      );
      const violations: string[] = [];
      for (const f of files) {
        const offending = getValueModuleEdges(f).filter(
          (spec) => spec === 'shell-system' || spec.startsWith('shell-system/'),
        );
        if (offending.length > 0) {
          violations.push(`${rel(f)}: ${offending.join(', ')}`);
        }
      }
      expect(
        violations,
        'tools must have zero shell-system value imports — type-only (import type) is OK',
      ).toEqual([]);
    });

    it('toolDirs covers every tools/ directory under examples/', () => {
      const discovered: string[] = [];
      for (const example of readdirSync(resolve(REPO, 'examples'))) {
        const toolsPath = resolve(REPO, 'examples', example, 'src', 'tools');
        try {
          if (statSync(toolsPath).isDirectory()) {
            discovered.push(`examples/${example}/src/tools`);
          }
        } catch {
          // no tools dir — fine
        }
      }
      const missing = discovered.filter((d) => !toolDirs.includes(d));
      expect(
        missing,
        'New tool directories found under examples/ — add them to toolDirs in this test',
      ).toEqual([]);
    });
  });

  describe('primitive isolation', () => {
    it('no primitive directory imports from a sibling primitive directory', () => {
      const violations: string[] = [];
      for (const primitive of PRIMITIVES) {
        const dir = resolve(REPO, 'src', primitive);
        const files = walk(dir, (p) => /\.(ts|tsx)$/.test(p));
        for (const f of files) {
          for (const spec of getStaticModuleEdges(f)) {
            for (const other of PRIMITIVES) {
              if (other === primitive) continue;
              const looksLikeSibling =
                spec === `../${other}` ||
                spec.startsWith(`../${other}/`) ||
                spec === `./${other}` ||
                spec.startsWith(`./${other}/`);
              if (looksLikeSibling) {
                violations.push(`${rel(f)} → ${spec} (sibling primitive '${other}')`);
              }
            }
          }
        }
      }
      expect(
        violations,
        'primitives must be independently liftable — share via src/internal/ only',
      ).toEqual([]);
    });
  });

  describe('public/private boundary', () => {
    it('src/index.ts does not import from src/internal/', () => {
      const imports = getStaticModuleEdges(resolve(REPO, 'src/index.ts'));
      const leaked = imports.filter(
        (spec) => spec === './internal' || spec.startsWith('./internal/'),
      );
      expect(
        leaked,
        'src/index.ts must export through primitive barrels, not directly from internal/',
      ).toEqual([]);
    });
  });

  describe('CSS tokenization', () => {
    function tokenizedCssFiles(): string[] {
      const out: string[] = [];
      for (const p of PRIMITIVES) {
        out.push(...walk(resolve(REPO, 'src', p), (f) => f.endsWith('.css')));
      }
      // Non-primitive library CSS that ships in components.css (see TOOL_CATALOG_CSS
      // in tsup.config.ts) must obey the same tokenization invariant — anything
      // that ends up in the consumer's bundle has to be variable-driven.
      out.push(resolve(REPO, 'src/tool-catalog/add-tool-menu.css'));
      out.push(resolve(REPO, 'src/tokens/dockview-theme.css'));
      return out;
    }

    it('CSS files contain no bare hex literals outside generated token CSS', () => {
      const violations: string[] = [];
      for (const f of tokenizedCssFiles()) {
        const lines = readFileSync(f, 'utf8').split('\n');
        lines.forEach((line, i) => {
          const stripped = line.replace(/\/\*[\s\S]*?\*\//g, '');
          for (const m of stripped.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
            violations.push(`${rel(f)}:${i + 1} bare hex ${m[0]}`);
          }
        });
      }
      expect(violations, 'hex literals must live only in generated token CSS').toEqual([]);
    });

    it('CSS files contain no bare px sizes except the 1px outline idiom', () => {
      const violations: string[] = [];
      for (const f of tokenizedCssFiles()) {
        const lines = readFileSync(f, 'utf8').split('\n');
        lines.forEach((line, i) => {
          const stripped = line.replace(/\/\*[\s\S]*?\*\//g, '');
          for (const m of stripped.matchAll(/\b\d+px\b/g)) {
            if (m[0] === '1px') continue;
            violations.push(`${rel(f)}:${i + 1} bare ${m[0]}`);
          }
        });
      }
      expect(
        violations,
        'bare px sizes (except 1px outline idiom) must use var(--shell-*) tokens',
      ).toEqual([]);
    });

    it('non-generated CSS does not use deprecated --shell-pad-* aliases', () => {
      const cssFiles = [
        ...walk(resolve(REPO, 'src'), (f) => f.endsWith('.css')),
        ...walk(resolve(REPO, 'examples'), (f) => f.endsWith('.css')),
      ].filter((f) => !rel(f).startsWith('src/tokens/styles/'));
      const violations: string[] = [];
      for (const f of cssFiles) {
        const lines = readFileSync(f, 'utf8').split('\n');
        lines.forEach((line, i) => {
          for (const m of line.matchAll(/--shell-pad-(2xs|xs|sm|md|lg|xl)\b/g)) {
            violations.push(`${rel(f)}:${i + 1} ${m[0]}`);
          }
        });
      }
      expect(
        violations,
        'deprecated padding aliases are compatibility-only; new CSS should use --shell-space-* or component-specific pad tokens',
      ).toEqual([]);
    });
  });

  describe('dependency closure', () => {
    function pkg(path: string): {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    } {
      return JSON.parse(readFileSync(path, 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        peerDependencies?: Record<string, string>;
      };
    }

    it('library runtime dependencies are the approved closed set', () => {
      const root = pkg(resolve(REPO, 'package.json'));
      const extra = Object.keys(root.dependencies ?? {}).filter(
        (d) => !RUNTIME_DEPS_ALLOWLIST.has(d),
      );
      expect(
        extra,
        'only the three approved external libs may be runtime deps of shell-system',
      ).toEqual([]);
    });

    it('no banned UI libs appear in any dep section of the library', () => {
      const root = pkg(resolve(REPO, 'package.json'));
      const all = {
        ...root.dependencies,
        ...root.devDependencies,
        ...root.peerDependencies,
      };
      const found = Object.keys(all).filter((dep) =>
        UI_LIB_BAN.some((b) => dep === b || dep.startsWith(`${b}/`)),
      );
      expect(
        found,
        'shell-system is UI-lib-free — no Radix, Base UI, MUI, Chakra, Mantine, Headless UI, Emotion, styled-components',
      ).toEqual([]);
    });
  });
});
