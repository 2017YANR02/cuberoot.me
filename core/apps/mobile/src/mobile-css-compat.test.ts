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
const timerUiDir = dirname(fileURLToPath(new URL(import.meta.resolve('@cuberoot/timer-ui/scramble-strip.css'))));
const appUiDir = dirname(appCssPath);
const appCss = readFileSync(appCssPath, 'utf8');
const appearanceCss = readFileSync(new URL(import.meta.resolve('@cuberoot/app-ui/appearance.css')), 'utf8');
const countryFlagCss = readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/country-flag.css')), 'utf8');

function walkCssFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkCssFiles(full));
    else if (entry.name.endsWith('.css') && entry.name !== 'flag-icons-4x3.css') out.push(full);
  }
  return out;
}

function hasBareHasSelector(selectorPart: string): boolean {
  // :has() inside forgiving :is(...) or :where(...) does not invalidate sibling selectors in Chrome 103.
  let idx = selectorPart.indexOf(':has(');
  while (idx >= 0) {
    const before = selectorPart.slice(0, idx);
    let insideForgiving = false;
    let depth = 0;
    for (let i = before.length - 1; i >= 0; i--) {
      if (before[i] === ')') depth++;
      else if (before[i] === '(') {
        if (depth === 0) {
          const prefix = before.slice(Math.max(0, i - 7), i);
          if (prefix.endsWith(':is') || prefix.endsWith(':where')) {
            insideForgiving = true;
            break;
          }
        } else depth--;
      }
    }
    if (!insideForgiving) return true;
    idx = selectorPart.indexOf(':has(', idx + 5);
  }
  return false;
}

function stripSupportsDvhBlocks(css: string): string {
  // Remove @supports (...) { ... } blocks whose condition already guards dvh.
  let out = '';
  let i = 0;
  while (i < css.length) {
    const start = css.indexOf('@supports', i);
    if (start < 0) { out += css.slice(i); break; }
    const brace = css.indexOf('{', start);
    if (brace < 0) { out += css.slice(i); break; }
    const header = css.slice(start, brace);
    if (!/dvh\b/.test(header)) {
      out += css.slice(i, brace + 1);
      i = brace + 1;
      continue;
    }
    out += css.slice(i, start);
    let depth = 1;
    let j = brace + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    i = j;
  }
  return out;
}

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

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

  it('uses the 4x3-only flag stylesheet instead of bundling unused 1x1 square SVGs', () => {
    expect(countryFlagCss).toContain("./flag-icons-4x3.css");
    expect(countryFlagCss).not.toContain('flag-icons/css/flag-icons');
  });

  it('does not mix :has() with plain selectors in comma lists across installed CSS', () => {
    const offenders: string[] = [];
    for (const file of [...walkCssFiles(timerUiDir), ...walkCssFiles(appUiDir)]) {
      const css = stripComments(readFileSync(file, 'utf8'));
      // Inspect top-level and block selector headers before '{'.
      for (const match of css.matchAll(/(?:^|[{}])\s*([^@{}][^{}]*?)\s*\{/g)) {
        const selector = match[1].trim();
        if (!selector.includes(':has(') || !selector.includes(',')) continue;
        // Split top-level commas (outside parentheses).
        const parts: string[] = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < selector.length; i++) {
          const ch = selector[i];
          if (ch === '(') depth++;
          else if (ch === ')') depth = Math.max(0, depth - 1);
          else if (ch === ',' && depth === 0) {
            parts.push(selector.slice(start, i).trim());
            start = i + 1;
          }
        }
        parts.push(selector.slice(start).trim());
        const hasCount = parts.filter(hasBareHasSelector).length;
        if (hasCount > 0 && hasCount < parts.length) {
          offenders.push(`${file.split('/packages/')[1]}: ${selector.replace(/\s+/g, ' ').slice(0, 120)}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('pairs every dvh declaration in installed CSS with a vh fallback', () => {
    const offenders: string[] = [];
    for (const file of [...walkCssFiles(timerUiDir), ...walkCssFiles(appUiDir)]) {
      const css = stripSupportsDvhBlocks(stripComments(readFileSync(file, 'utf8')));
      if (!/\d+(?:\.\d+)?dvh\b/.test(css)) continue;
      for (const match of css.matchAll(/\{([^{}]+)\}/g)) {
        const block = match[1];
        if (!/\d+(?:\.\d+)?dvh\b/.test(block)) continue;
        const decls = block.split(';').map(d => d.trim()).filter(Boolean);
        for (let i = 0; i < decls.length; i++) {
          const colon = decls[i].indexOf(':');
          if (colon < 0) continue;
          const prop = decls[i].slice(0, colon).trim();
          const val = decls[i].slice(colon + 1).trim();
          if (!/\d+(?:\.\d+)?dvh\b/.test(val)) continue;
          // Custom properties inside @supports (height: 100dvh) are allowed.
          if (prop.startsWith('--')) continue;
          const hasPrevFallback = decls.slice(0, i).some(prev => {
            const c = prev.indexOf(':');
            if (c < 0) return false;
            return prev.slice(0, c).trim() === prop && !/\d+(?:\.\d+)?dvh\b/.test(prev.slice(c + 1));
          });
          if (!hasPrevFallback) {
            offenders.push(`${file.split('/packages/')[1]}: ${prop}: ${val}`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
