// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workspaceFixturePath } from './workspace-fixture-path';

const HERE = dirname(fileURLToPath(import.meta.url));
const CLIENT = join(HERE, '..');
const CORE = join(CLIENT, '..', '..');
const APP_UI = workspaceFixturePath('@cuberoot/app-ui', 'src');
const read = (path: string) => readFileSync(path, 'utf8');

function walkFiles(dir: string, ext: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.tmp' || entry.name === 'dist') return [];
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walkFiles(full, ext);
    return entry.name.endsWith(ext) ? [full] : [];
  });
}

describe('Apple HIG Layout Step 1: safe areas and layout guides across platforms', () => {
  it('declares viewport-fit=cover once in Web, Mobile, Desktop, and Harmony without blocking zoom', () => {
    const rootLayout = read(join(CLIENT, 'app/layout.tsx'));
    expect(rootLayout).toMatch(/export const viewport\s*:\s*Viewport\s*=/);
    expect(rootLayout).toContain('viewportFit: "cover"');
    expect(rootLayout).not.toMatch(/userScalable\s*:\s*false|maximumScale\s*:\s*1\b/);

    for (const host of ['mobile', 'desktop', 'harmony'] as const) {
      const html = read(join(CORE, 'apps', host, 'index.html'));
      const metas = html.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/gi) ?? [];
      expect(metas, `${host}/index.html must declare exactly one viewport meta`).toHaveLength(1);
      expect(metas[0], `${host}/index.html must include viewport-fit=cover`).toContain('viewport-fit=cover');
      expect(metas[0], `${host}/index.html must not disable user zoom`).not.toMatch(/user-scalable\s*=\s*no/i);
    }

    // No page route may mutate document viewport meta or re-declare viewport-fit=cover.
    const mutators: string[] = [];
    for (const root of ['app', 'components']) {
      for (const file of walkFiles(join(CLIENT, root), '.tsx')) {
        const src = read(file);
        if (/querySelector\(['"]meta\[name=["']viewport["']\]['"]\)/.test(src) || /user-scalable=no/.test(src)) {
          mutators.push(relative(CLIENT, file));
        }
      }
    }
    expect(mutators, 'Pages must not override global viewport meta').toEqual([]);
  });

  it('defines all four safe-area tokens in app-ui without duplicate declarations or raw env() bypasses', () => {
    const appCss = read(join(APP_UI, 'app.css'));
    for (const [token, edge] of [
      ['--sat', 'top'],
      ['--sar', 'right'],
      ['--sab', 'bottom'],
      ['--sal', 'left'],
    ] as const) {
      expect(appCss).toContain(`${token}: max(env(safe-area-inset-${edge}, 0px), var(--safe-area-inset-${edge}, 0px));`);
    }
    // No redundant padding-top double declaration on .app-shell.
    const appShell = appCss.match(/\.app-shell\s*\{([^}]+)\}/)?.[1] ?? '';
    expect(appShell.match(/padding-top\s*:/g) ?? []).toHaveLength(1);
    // Outside the :root token definitions, app.css must read --sat/--sar/--sab/--sal rather than raw env(safe-area-inset-*).
    const stripped = appCss.replace(/--sa[trbl]:\s*max\(env\(safe-area-inset-[^;]+;/g, '');
    expect(stripped).not.toMatch(/env\(safe-area-inset-/);
  });

  it('zeroes safe-area tokens on host-inset installed frames to prevent double safe areas', () => {
    const embedded = read(join(APP_UI, 'embedded-layout.css'));
    expect(embedded).toMatch(/\[data-installed-tools-insets\][\s\S]*?\[data-native-account-frame\][\s\S]*?--sat:\s*0px;[\s\S]*?--sal:\s*0px;[\s\S]*?--sar:\s*0px;[\s\S]*?--sab:\s*0px;/);
  });

  it('provides unified 3-tier layout guide tokens, scroll edge effects, size classes, and 4-edge safe-area defaults', () => {
    const globals = read(join(CLIENT, 'app/globals.css'));
    expect(globals).toContain('@import "../components/site-layout.css";');
    expect(globals).not.toContain('.lang-toggle--fixed');
    const layoutCss = read(join(CLIENT, 'components/site-layout.css'));
    expect(layoutCss).toContain('--layout-max-reading: 820px;');
    expect(layoutCss).toContain('--layout-max-standard: 1120px;');
    expect(layoutCss).toContain('--layout-max-wide: 1440px;');
    expect(layoutCss).toContain('--layout-bp-compact: 640px;');
    expect(layoutCss).toContain('--layout-bp-medium: 1024px;');
    expect(layoutCss).toContain('--layout-bp-compact-height: 500px;');
    expect(layoutCss).toContain('.scroll-edge--soft');
    expect(layoutCss).toContain('.scroll-edge--hard');
    expect(layoutCss).toContain('--page-safe-top: var(--sat, 0px);');
    expect(layoutCss).toContain('--page-safe-right: var(--sar, 0px);');
    expect(layoutCss).toContain('--page-safe-bottom: var(--sab, 0px);');
    expect(layoutCss).toContain('--page-safe-left: var(--sal, 0px);');
  });

  it('keeps bottom floating controls clear of bottom safe area and avoids dead fixed language styles', () => {
    expect(read(join(CLIENT, 'app/[lang]/regulation/regulation.css'))).toContain('--reg-fab-bottom: max(26px, calc(16px + var(--sab, 0px)));');
    expect(read(join(CLIENT, 'app/[lang]/wiki/wiki.css'))).toContain('--wiki-fab-bottom: max(20px, calc(16px + var(--sab, 0px)));');
    expect(read(join(CLIENT, 'app/[lang]/wiki/wiki.css'))).toContain('--deskpet-min-bottom:');
    expect(read(join(CLIENT, 'app/[lang]/alg/alg.css'))).toContain('bottom: max(16px, var(--sab, 0px), var(--embedded-nav-clearance, 0px));');
  });

  it('keeps Mini Program native lookup pages and shared .page clear of bottom and horizontal safe areas', () => {
    for (const rel of [
      'src/app.wxss',
      'src/pages/alg-library/index.wxss',
      'src/pages/records/index.wxss',
      'src/pages/players/index.wxss',
      'src/pages/glossary/index.wxss',
    ]) {
      const wxss = read(workspaceFixturePath('@cuberoot/miniprogram', rel));
      expect(wxss, `${rel} must include safe-area-inset-bottom`).toContain('env(safe-area-inset-bottom)');
      expect(wxss, `${rel} must include safe-area-inset-left`).toContain('env(safe-area-inset-left)');
      expect(wxss, `${rel} must include safe-area-inset-right`).toContain('env(safe-area-inset-right)');
    }
  });
});
