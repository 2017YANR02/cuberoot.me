import { chromium } from '@playwright/test';
import { expect, it } from 'vitest';

const preview = process.env.COMPETITION_PREVIEW;
const userAgent = 'CubeRoot/1.0 (competition-retry)';
const competition = {
  id: 'paid', slug: 'paid', titleZh: '往期测试', titleEn: 'Past event', status: 'completed', format: 'advancement', hasResults: true,
  startsAt: '2026-11-04T12:00:00Z', endsAt: '2026-11-05T12:00:00Z', finalizedAt: '2026-11-06T12:00:00Z',
  registrationOpensAt: '2026-11-02T03:00:00Z', registrationClosesAt: '2026-11-03T03:00:00Z',
  organizationId: 'org', organizationSlug: 'org', organizationName: 'Host', refundPolicy: '', recordingPolicy: '',
  projects: [{ id: 'ticket', project: '333', device: 'ordinary', amountMinor: 1200, currency: 'CNY', capacity: 10 }], sessions: [],
};
const current = { weekKey: '2026-W53', startsAt: '2026-12-28T00:00:00Z', endsAt: '2027-01-04T00:00:00Z', status: 'active' };
const season = { weekKey: '2026-W51', startsAt: '2026-12-14T00:00:00Z', endsAt: '2026-12-21T00:00:00Z', status: 'finalized' };
const row = { entryId: 'entry', displayName: 'Test', totalAttempts: 21, top20MeanCs: 950, bestSingleCs: 788, rank: 1 };

it.runIf(preview)('retries archived brackets, static weekly standings and the selected entry without reloading', async () => {
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  try {
    for (const lang of ['zh', 'en']) for (const colorScheme of ['dark', 'light'] as const) for (const width of [390, 1280]) {
      const page = await browser.newPage({ userAgent, viewport: { width, height: 860 }, colorScheme, locale: lang, timezoneId: 'UTC', serviceWorkers: 'block' });
      page.setDefaultTimeout(7000);
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      const recovered = new Set<string>();
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        const path = u.pathname;
        if (u.origin === preview && !/\/(api|v1)\//.test(path)) return route.continue();
        const key = path.split('/').at(-1)!;
        if (['brackets', 'meta', 'leaderboard', 'entry'].includes(key) && !recovered.has(key)) {
          return route.fulfill({ status: 503, json: { error: 'temporarily unavailable '.repeat(10) } });
        }
        const json = key === 'meta' ? { current, serverNow: '2026-12-28T12:00:00Z', history: [season], projects: [{ project: '333', enabled: true, driver: 'smart-333' }] }
          : key === 'leaderboard' ? { season, rows: [row], totalQualified: 1 }
          : key === 'entry' ? { entry: row, top20Attempts: [] }
          : key === 'brackets' ? { generated: false, matches: [], standings: [] }
          : { competitions: [competition], competition, registrations: [], notifications: [], count: 0 };
        return route.fulfill({ json });
      });
      const goto = (suffix: string) => page.goto(preview + (lang === 'zh' ? '/zh' : '') + '/competitions' + suffix, { waitUntil: 'domcontentloaded', timeout: 60000 });
      const retry = async (scope: string, key: string) => {
        const button = page.locator(scope + ' [role="alert"] button').first();
        await button.waitFor();
        expect(await button.textContent()).toBe(lang === 'zh' ? '重试' : 'Retry');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        recovered.add(key);
        await button.click();
        await button.waitFor({ state: 'detached' });
      };
      await goto('');
      const date = page.locator('.competition-archive .competition-list-calendar span').first();
      await date.waitFor();
      expect(await date.evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getClientRects().length === 1 && node.scrollWidth <= node.clientWidth;
      })).toBe(true);
      await goto('/paid');
      await retry('#competition-bracket', 'brackets');
      await page.locator('.competition-public-finished-information > summary').click();
      await page.locator('.competition-public-projects').waitFor();
      expect(await page.locator('.competition-public-projects').innerText()).toContain(lang === 'zh' ? '+¥12' : '+CN¥12');
      await page.locator('#competition-bracket .competition-muted').first().waitFor();
      await goto('/weekly?week=2026-W51');
      await retry('.weekly-arena .competition-arena-loading', 'meta');
      if (width < 960) await page.locator('.weekly-mobile-board summary').first().click();
      await retry('.weekly-board', 'leaderboard');
      await page.locator('.weekly-row-detail').first().click();
      await retry('.weekly-modal', 'entry');
      await page.locator('.weekly-detail-attempts').waitFor({ state: 'attached' });
      expect(errors).toEqual([]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}, 240000);

it.runIf(preview)('recovers weekly personal progress in place and removes the error in both layouts', async () => {
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  const user = { uid: 7, name: 'Test', wcaId: '', avatar: '', country: 'CN' };
  try {
    for (const lang of ['en', 'zh']) for (const width of [1280, 390]) {
      const page = await browser.newPage({ userAgent, viewport: { width, height: 860 }, locale: lang,
        colorScheme: width === 390 ? 'dark' : 'light', serviceWorkers: 'block' });
      page.setDefaultTimeout(10000);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(value => {
        localStorage.setItem('wca_user', JSON.stringify(value));
        localStorage.setItem('cuberoot_web_session_marker', 'web-session:fixture');
      }, user);
      let recovered = false;
      let retries = 0;
      await page.route('**/*', route => {
        const { origin, pathname } = new URL(route.request().url());
        if (origin === preview && !/\/(api|v1)\//.test(pathname)) return route.continue();
        const personal = pathname.endsWith('/weekly/' + current.weekKey + '/me');
        const serverNow = '2026-12-28T12:00:00Z';
        if (personal && !recovered) return route.fulfill({ status: 503, json: { error: 'offline' } });
        if (personal) retries++;
        const json = /web-session|workspace\/session/.test(pathname) ? { token: 'fixture'.repeat(15), user, generation: 'fixture' }
          : pathname.endsWith('/meta') ? { current, serverNow, history: [], projects: [{ project: '333', enabled: true, driver: 'smart-333' }] }
          : pathname.endsWith('/leaderboard') ? { season: current, rows: [], totalQualified: 0 }
          : personal ? { serverNow, entry: { validAttempts: 7 }, recentAttempts: [], top20Attempts: [], locationStatus: { locked: true } }
          : { notifications: [], count: 0 };
        return route.fulfill({ json });
      });
      await page.goto(preview + (lang === 'zh' ? '/zh' : '') + '/competitions/weekly', { waitUntil: 'domcontentloaded' });
      const alert = page.locator('.weekly-arena [role="alert"]:visible').first();
      await alert.waitFor();
      expect(await alert.innerText()).toMatch(/个人进度|your progress/);
      expect(await page.locator('.weekly-arena').innerText()).not.toMatch(/同步个人进度|Loading your progress/);
      recovered = true;
      await alert.getByRole('button', { name: lang === 'zh' ? '重试' : 'Retry' }).click();
      await page.locator(width < 960 ? '.weekly-dock-summary' : '.weekly-self').getByText(/7 \/ 20/).first().waitFor();
      expect(retries).toBe(1);
      expect(await page.locator('.weekly-arena [role="alert"]').count()).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(errors).toEqual([]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}, 180000);
