// Run from core/: pnpm --filter @cuberoot/client exec node scripts/audit-glass-menus.mts
// Uses an existing dev/preview server; never starts or rebuilds it.
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const base = process.env.AUDIT_BASE_URL ?? 'http://127.0.0.1:3000';
const output = process.env.AUDIT_OUTPUT_DIR ?? join(tmpdir(), 'cuberoot-glass-audit');
mkdirSync(output, { recursive: true });

type Fixture = { name: string; path: string; panel: string; open: (page: Page) => Promise<unknown> };
const fixtures: Fixture[] = [
  { name: 'f2l-settings', path: '/zh/alg/3x3/f2l', panel: '.alg-list-settings .settings-popover-panel',
    open: p => p.locator('.alg-list-settings .settings-popover-trigger').click() },
  { name: 'f2l-puzzles', path: '/zh/alg/3x3/f2l', panel: '.pp-popup',
    open: p => p.locator('.pp-trigger').first().click() },
  { name: 'home-competition-countries', path: '/zh', panel: '.home-country-competitions .region-picker-popup',
    open: p => p.locator('.home-country-competitions .region-picker-trigger').click() },
  { name: 'sim-workspace', path: '/zh/sim', panel: '.sim-select-menu', open: p =>
    p.getByRole('button', { name: '工作模式', exact: true }).click() },
  { name: 'sim-playback', path: '/zh/sim', panel: '.sim-playback-settings-panel', open: p =>
    p.getByRole('button', { name: '播放设置', exact: true }).click() },
  { name: 'appearance', path: '/zh/account?settings=general', panel: '.compact-select-popup.accent-color-menu',
    open: p => p.getByRole('button', { name: '外观', exact: true }).click() },
  { name: 'scramble-competition-search', path: '/zh/scramble/gen', panel: '.comp-picker-popup', open: async p => {
    await p.locator('.gen-comp-header-slot .comp-picker-input').fill('Shanghai');
  } },
  ...['calendar', 'list'].flatMap(view => [
    { name: `competition-${view}-countries`, path: `/zh/wca/comp?year=2026&month=10&view=${view}`, panel: '.region-picker-popup', open: (p: Page) => p.locator('.toolbar .region-picker-trigger').click() },
    { name: `competition-${view}-filters`, path: `/zh/wca/comp?year=2026&month=10&view=${view}`, panel: '.comp-filters-panel', open: (p: Page) => p.locator('.comp-filters-btn').click() },
  ]),
  { name: 'sum-of-ranks', path: '/zh/wca/results?events=all', panel: '.wse-country .region-picker-popup', open: async p => {
    await p.locator('.wse-country .region-picker-trigger').click();
  } },
  { name: 'person-distribution', path: '/zh/wca/persons/2017YANR02?tab=results', panel: '.viz-page .wca-pp-results', open: async p => {
    await p.getByRole('button', { name: '分布', exact: true }).click();
    await p.locator('.viz-page .viz-compare').click();
    await p.locator('.viz-page .wca-pp-input').fill('Feliks');
    await p.locator('.viz-page .wca-pp-item').first().waitFor();
  } },
  { name: 'space-puzzles', path: '/zh/space', panel: '.space-top-tools .pp-popup', open: p => p.locator('.space-top-tools .pp-trigger').first().click() },
];

const requested = process.argv.slice(2);
for (const name of requested) {
  if (!fixtures.some(fixture => fixture.name === name)) throw new Error(`Unknown fixture: ${name}`);
}
const selected = requested.length ? fixtures.filter(fixture => requested.includes(fixture.name)) : fixtures;

const modes = [
  { name: 'system-light', theme: 'system', os: 'light', width: 1440, image: false },
  { name: 'system-dark', theme: 'system', os: 'dark', width: 1440, image: false },
  { name: 'explicit-light', theme: 'light', os: 'dark', width: 1440, image: false },
  { name: 'explicit-dark', theme: 'dark', os: 'light', width: 1440, image: false },
  { name: 'mobile', theme: 'dark', os: 'dark', width: 390, image: false },
  { name: 'image', theme: 'dark', os: 'dark', width: 1440, image: true },
  { name: 'failed-image', theme: 'dark', os: 'dark', width: 1440, image: true },
] as const;

// Inspect actual computed styles, including ancestors outside the known static
// toolbar registry. A nested root is a defect when the menu extends beyond it.
function inspectMenu(element: Element, compareGlisse: boolean) {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const issues: string[] = [];
  const surface = element.matches('.af-glass-surface') ? getComputedStyle(element, '::before') : style;
  if (surface.backdropFilter === 'none' || (surface !== style && surface.content === 'none')) issues.push('Menu has no backdrop filter');
  if (compareGlisse) {
    // A live lens also blurs, so compare against the installed Glisse menu.
    const reference = document.createElement('div');
    reference.className = 'lg-menu-surface lg-glass';
    reference.hidden = true;
    document.body.append(reference);
    const expected = getComputedStyle(reference);
    for (const key of ['backdropFilter', 'backgroundColor', 'boxShadow'] as const) {
      if (surface[key] !== expected[key]) issues.push(`${key}: expected ${expected[key]}, got ${surface[key]}`);
    }
    reference.remove();
    if (element.querySelector(':scope > .site-liquid-slot')) issues.push('Menu mounted a liquid layer');
  }
  // An opaque tint hides the sampled backdrop even when a filter is present.
  const paint = document.createElement('canvas').getContext('2d')!;
  paint.fillStyle = surface.backgroundColor;
  paint.fillRect(0, 0, 1, 1);
  if (paint.getImageData(0, 0, 1, 1).data[3] === 255) issues.push('Menu has an opaque background');
  if (rect.left < -1 || rect.right > innerWidth + 1) issues.push('Menu exceeds viewport width');
  for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
    const s = getComputedStyle(ancestor), r = ancestor.getBoundingClientRect();
    const root = s.backdropFilter !== 'none' || s.filter !== 'none' || Number(s.opacity) < 1
      || s.maskImage !== 'none' || s.clipPath !== 'none' || /filter|opacity|mask|clip-path/.test(s.willChange);
    if (root && (rect.left < r.left - 1 || rect.right > r.right + 1 || rect.top < r.top - 1 || rect.bottom > r.bottom + 1)) {
      issues.push(`Menu escapes backdrop root: ${ancestor.tagName}.${ancestor.className}`);
    }
  }
  // A later chart's stacking context must not cover the visible menu body.
  for (const fraction of [0.25, 0.5, 0.75]) {
    const x = rect.left + rect.width / 2, y = rect.top + rect.height * fraction;
    if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) continue;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit !== element && !element.contains(hit)) issues.push(`Menu covered by ${hit.tagName}.${hit.className}`);
  }
  return { blur: surface.backdropFilter, issues };
}

const browser = await chromium.launch({ channel: process.env.AUDIT_BROWSER_CHANNEL ?? 'chrome', headless: true });
const results: { fixture: string; mode: string; issues: string[]; blur?: string }[] = [];
try {
  for (const mode of modes) {
    const context = await browser.newContext({ userAgent: 'CubeRoot/1.0 (glass-check)', viewport: { width: mode.width, height: 1000 }, colorScheme: mode.os, locale: 'zh-CN' });
    await context.addInitScript(({ theme, image }) => {
      if (window !== window.top) return;
      localStorage.setItem('theme', theme);
      localStorage.setItem('cuberoot_guided', 'true');
      localStorage.setItem('home-background.v1.dark', image ? '07' : 'transparent');
      localStorage.setItem('home-background.v1.light', image ? '07' : 'transparent');
    }, mode);
    if (mode.name === 'failed-image') {
      await context.route('**/home-backgrounds/v1/07.webp', route => route.abort());
    }
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    for (const fixture of selected) {
      const row = { fixture: fixture.name, mode: mode.name, issues: [] as string[], blur: undefined as string | undefined };
      try {
        const response = await page.goto(base + fixture.path, { waitUntil: 'domcontentloaded' });
        if (!response?.ok()) throw new Error(`HTTP ${response?.status()}`);
        if (mode.name === 'failed-image') {
          await page.waitForFunction(() => document.body.hasAttribute('data-site-scenery-failed')
            && document.body.dataset.siteScenery === 'transparent');
        } else if (mode.image) {
          await page.waitForFunction(() => document.body.dataset.siteScenery === '07'
            && !!document.querySelector<HTMLImageElement>('.site-scenery img')?.naturalWidth);
        }
        if (fixture.name.startsWith('competition-')) {
          const hasToolbarSurface = await page.locator('.calendar-page .toolbar').evaluate(element =>
            [null, '::before', '::after'].some(pseudo => {
              const style = getComputedStyle(element, pseudo);
              if (pseudo && (style.content === 'none' || style.content === 'normal')) return false;
              return style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none'
                || style.boxShadow !== 'none' || style.backdropFilter !== 'none'
                || [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].some(width => parseFloat(width) > 0);
            }),
          );
          if (hasToolbarSurface) row.issues.push('Competition toolbar has an extra decorative surface');
        }
        // The F2L trigger is server-rendered before the case list and click handlers are ready.
        if (fixture.name.startsWith('f2l-')) await page.locator('.alg-case').first().waitFor();
        await fixture.open(page);
        const panel = page.locator(fixture.panel);
        await panel.waitFor({ state: 'visible' });
        // Let menu transitions and clamp layout settle before hit testing.
        await page.waitForTimeout(250);
        const inspection = await panel.evaluate(inspectMenu, fixture.name.startsWith('f2l-'));
        if (fixture.name === 'f2l-settings') {
          // Exercise the opt-in and then simulate a component omitting its material.
          await panel.evaluate(el => el.setAttribute('data-af-glass-optics', 'lens'));
          const layer = panel.locator(':scope > .site-liquid-slot > .lg-glass');
          if (mode.name === 'failed-image') {
            // A failed backdrop disables all live lenses, including explicit ones.
            await page.waitForTimeout(250);
            if (await layer.count()) row.issues.push('Liquid lens mounted after backdrop failure');
          } else {
            await layer.waitFor({ state: 'attached', timeout: 3000 });
          }
          await panel.evaluate(el => el.removeAttribute('data-af-glass-optics'));
          await layer.waitFor({ state: 'detached', timeout: 3000 });
          const defaults = await panel.evaluate(inspectMenu, true);
          row.issues.push(...defaults.issues.map(issue => 'Default: ' + issue));
        }
        row.blur = inspection.blur;
        row.issues.push(...inspection.issues);
        if (mode.name === 'explicit-dark' || row.issues.length) {
          await page.screenshot({ path: join(output, `${mode.name}-${fixture.name}.png`) });
        }
      } catch (error) { row.issues.push(String(error)); }
      results.push(row);
      console.log(JSON.stringify(row));
      writeFileSync(join(output, 'report.json'), JSON.stringify(results, null, 2));
    }
    await context.close();
  }
} finally { await browser.close(); }
const failures = results.filter(row => row.issues.length);
console.log(`${results.length} cases, ${failures.length} failures; report: ${output}`);
if (failures.length) process.exitCode = 1;
