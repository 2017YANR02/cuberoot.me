import { chromium, type Page } from '@playwright/test';
import { expect, it } from 'vitest';

const preview = process.env.WCA_TABLE_PREVIEW;
const userAgent = 'CubeRoot/1.0 (wca-table)';
const rows = Array.from({ length: 52 }, (_, index) => ({
  rank: index + 1, resultId: String(index), wcaId: '2020TEST' + String(index + 10), name: 'Player ' + index,
  value: 803, compName: 'Example 2025', compDate: '2025-01-04', compId: 'Example2025', countryId: 'China',
  iso2: 'CN', attempts: [870, 801, 803, 804, 800], eventsDone: 17, totalWorldRank: 300, ranks: [],
}));

async function fixtures(page: Page) {
  page.setDefaultTimeout(15000);
  await page.routeWebSocket('**/*', () => {});
  await page.route('**/v1/**', route => {
    const u = new URL(route.request().url());
    const ranking = /\/(sum-of-ranks|all-results)$/.test(u.pathname);
    return route.fulfill({ json: ranking ? { type: u.searchParams.get('type'), event: '333', rows, total: rows.length }
      : { teachers: [], institutions: [], teams: [], assignments: [] } });
  });
  await page.route('**/stats/records/history/**', route => route.fulfill({ json: { rows: rows.map(row => ({
    p: row.wcaId, pc: row.iso2, pn: row.name, e: '333', t: 'a', v: row.value, l: 'WR', c: row.compId,
    cn: row.compName, d: row.compDate, a: row.attempts,
  })) } }));
}

it.skipIf(!preview)('rejects stale multi-blind average sorts while keeping single rankings sortable', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ userAgent, serviceWorkers: 'block' });
    await fixtures(page);
    for (const type of ['average', 'single']) {
      const req = page.waitForRequest('**/wca/sum-of-ranks?*');
      await page.goto(preview + '/zh/wca/results?events=all&type=' + type + '&ssort=333mbo&sdir=desc', { waitUntil: 'domcontentloaded' });
      const params = new URL((await req).url()).searchParams;
      expect(params.get('sort')).toBe(type === 'single' ? '333mbo' : null);
      expect(params.get('dir')).toBe(type === 'single' ? 'desc' : null);
      const columns = page.locator('thead .wse-th-sort-ev');
      await columns.first().waitFor();
      expect(await columns.evaluateAll(buttons => buttons.flatMap((b, i) => b.matches(':disabled') ? [i] : [])))
        .toEqual(type === 'single' ? [] : [16, 20]);
    }
  } finally { await browser.close(); }
}, 90000);

it.skipIf(!preview).each(['results?show=results', 'records?show=history&event=333'])('keeps attempt headers pinned on desktop and scrollable on narrow screens for %s', async path => {
  const browser = await chromium.launch();
  try {
    for (const [lang, colorScheme] of [['zh', 'dark'], ['en', 'light']] as const) {
      const page = await browser.newPage({ userAgent, serviceWorkers: 'block', colorScheme });
      await fixtures(page);
      await page.goto(preview + (lang === 'zh' ? '/zh' : '') + '/wca/' + path, { waitUntil: 'domcontentloaded' });
      if (path.startsWith('records')) await page.locator('.records-column-toggle').getByRole('switch').click();
      const heading = page.locator('.sticky-thead th.wse-attempts-col').first();
      await heading.waitFor();
      await page.evaluate(async () => { await document.fonts.ready; });
      await heading.evaluate(th => window.scrollBy(0, th.getBoundingClientRect().top + 180));
      await page.waitForFunction(() => window.scrollY > 150);
      const header = await heading.evaluate(th => ({ y: th.getBoundingClientRect().top, bg: getComputedStyle(th).backgroundColor }));
      expect(Math.abs(header.y)).toBeLessThan(1);
      expect(header.bg).not.toBe('rgba(0, 0, 0, 0)');
      await page.setViewportSize({ width: 390, height: 840 });
      const scrolled = await page.locator('.wse-table-wrapper.sticky-scroll').first().evaluate(box => {
        box.scrollLeft = 120;
        return { x: box.scrollLeft, page: document.documentElement.scrollWidth };
      });
      expect(scrolled).toEqual({ x: 120, page: 390 });
      await page.close();
    }
  } finally { await browser.close(); }
}, 90000);
