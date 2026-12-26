import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const viteConfig = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const scrambleCss = readFileSync(
  new URL(import.meta.resolve('@cuberoot/timer-ui/scramble-strip.css')),
  'utf8',
);
const appCssPath = fileURLToPath(new URL(import.meta.resolve('@cuberoot/app-ui/app.css')));
const appUiSrcDir = dirname(appCssPath);
const appCss = readFileSync(appCssPath, 'utf8');
const appearanceCss = readFileSync(new URL(import.meta.resolve('@cuberoot/app-ui/appearance.css')), 'utf8');

function listCssFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listCssFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.css')) results.push(full);
  }
  return results.sort();
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function splitTopLevelCommas(selectorList: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selectorList.length; i++) {
    const ch = selectorList[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(selectorList.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(selectorList.slice(start).trim());
  return parts.filter(Boolean);
}

/**
 * Minimal CSS block walker tracking enclosing `@supports` conditions so Chrome 103
 * guards (`color-mix(`, `:has(`, `dvh`) can be verified reliably without external deps.
 */
function inspectChrome103Rules(css: string) {
  const clean = stripCssComments(css);
  const stack: Array<{ prelude: string; kind: 'at' | 'rule' }> = [];
  const findings = {
    unguardedCustomPropColorMix: [] as string[],
    unguardedColorMixWithoutFallback: [] as string[],
    unguardedDvhWithoutFallback: [] as string[],
    unguardedHasSelector: [] as string[],
    mixedHasSelectorList: [] as string[],
  };

  const hasSupports = (needle: string) => stack.some(
    frame => frame.kind === 'at' && frame.prelude.startsWith('@supports') && frame.prelude.includes(needle),
  );

  let cursor = 0;
  let tokenStart = 0;
  let blockBodyStart = -1;

  while (cursor < clean.length) {
    const ch = clean[cursor];
    if (ch === '{') {
      const prelude = clean.slice(tokenStart, cursor).trim();
      const kind = prelude.startsWith('@') ? 'at' : 'rule';
      if (kind === 'rule' && prelude.includes(':has(')) {
        const selectors = splitTopLevelCommas(prelude);
        const hasAnyPlainSelector = selectors.some(sel => !sel.includes(':has('));
        if (hasAnyPlainSelector) findings.mixedHasSelectorList.push(prelude);
        if (!hasSupports(':has(')) findings.unguardedHasSelector.push(prelude);
      }
      stack.push({ prelude, kind });
      blockBodyStart = cursor + 1;
      tokenStart = cursor + 1;
    } else if (ch === '}') {
      const top = stack.pop();
      if (top?.kind === 'rule' && blockBodyStart >= 0) {
        const body = clean.slice(blockBodyStart, cursor);
        const decls = body.split(';').map(part => part.trim()).filter(Boolean);
        const seenProps = new Map<string, string[]>();
        for (const decl of decls) {
          const colon = decl.indexOf(':');
          if (colon <= 0) continue;
          const prop = decl.slice(0, colon).trim().toLowerCase();
          const val = decl.slice(colon + 1).trim();
          const prior = seenProps.get(prop) ?? [];

          if (val.includes('color-mix(') && !hasSupports('color-mix(')) {
            if (prop.startsWith('--')) {
              findings.unguardedCustomPropColorMix.push(`${top.prelude} { ${prop}: ${val} }`);
            } else if (!prior.some(prev => !prev.includes('color-mix('))) {
              findings.unguardedColorMixWithoutFallback.push(`${top.prelude} { ${prop}: ${val} }`);
            }
          }
          if (/\bdvh\b/.test(val) && !hasSupports('dvh')) {
            if (!prior.some(prev => !/\bdvh\b/.test(prev))) {
              findings.unguardedDvhWithoutFallback.push(`${top.prelude} { ${prop}: ${val} }`);
            }
          }
          prior.push(val);
          seenProps.set(prop, prior);
        }
      }
      blockBodyStart = -1;
      tokenStart = cursor + 1;
    }
    cursor++;
  }
  return findings;
}

describe('installed mobile WebView build targets', () => {
  it('targets OPPO WebView 103 and iOS WebKit when generating CSS prefixes', () => {
    expect(viteConfig).toContain("target: 'chrome103'");
    expect(viteConfig).toContain("cssTarget: ['chrome103', 'safari15', 'ios15']");
  });

  it('keeps the loading spinner visible when color-mix is unsupported', () => {
    const spinner = scrambleCss.match(/\.scramble-status-spinner\s*\{([^}]+)\}/)?.[1] ?? '';
    expect(spinner).toContain('border: 2px solid var(--border-default);');
    expect(spinner).not.toContain('color-mix(');
    expect(spinner).toContain('border-top-color: var(--accent);');
    expect(scrambleCss).toMatch(/@supports \(color: color-mix\([^)]+\)\)\s*\{[\s\S]*?\.scramble-status-spinner\s*\{[\s\S]*?border-color: color-mix\(/);
    expect(appCss).toContain("@import './appearance.css';");
    expect(appearanceCss).toMatch(/--border-default:\s*#[0-9a-f]{6};/);
  });

  it('prevents Chrome 103 regressions across all app-ui stylesheets', () => {
    const cssFiles = listCssFiles(appUiSrcDir);
    expect(cssFiles.length).toBeGreaterThan(5);

    const strictFiles = new Set([
      'app.css',
      'appearance-surfaces.css',
      'wallpaper.css',
      'chat/chat.css',
      'auth/credential-forms.css',
    ]);

    // Pre-existing non-shell baseline tracked separately; no new unguarded custom-property color-mix() may be added.
    const knownCustomPropBaseline = new Set([
      'appearance-material.css::root, body, [data-af-glass-theme] { --navigation-curtain-bg: color-mix(in srgb, var(--background) 40%, transparent) }',
    ]);

    for (const file of cssFiles) {
      const rel = relative(appUiSrcDir, file).replace(/\\/g, '/');
      const findings = inspectChrome103Rules(readFileSync(file, 'utf8'));

      // Never allow new custom-property color-mix() outside @supports (breaks variables in Chrome 103)
      // or mixed :has() + non-:has() comma selector lists (causes Chrome 103 to drop the whole rule).
      const unexpectedCustomPropColorMix = findings.unguardedCustomPropColorMix.filter(
        entry => !knownCustomPropBaseline.has(`${rel}:${entry}`),
      );
      expect(unexpectedCustomPropColorMix, `${rel}: custom-property color-mix() must be inside @supports`).toEqual([]);
      expect(findings.mixedHasSelectorList, `${rel}: do not mix :has() with plain selectors in one list`).toEqual([]);

      if (strictFiles.has(rel)) {
        expect(findings.unguardedColorMixWithoutFallback, `${rel}: color-mix() needs a preceding solid fallback or @supports`).toEqual([]);
        expect(findings.unguardedDvhWithoutFallback, `${rel}: dvh needs a preceding vh fallback`).toEqual([]);
        expect(findings.unguardedHasSelector, `${rel}: :has() must be wrapped in @supports selector(:has(*))`).toEqual([]);
      }
    }
  });
});
