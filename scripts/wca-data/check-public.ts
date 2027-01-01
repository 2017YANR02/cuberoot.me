// Read-only post-release check. Keep Playwright out of the server publishers.
import { createRequire } from 'node:module';
import { check, sha, WCA_STATS_USER_AGENT } from './common.ts';

const expectedRun = process.argv[2];
check(process.argv.length <= 3 && (expectedRun === undefined || /^[1-9]\d*$/.test(expectedRun)),
  'Usage: node scripts/wca-data/check-public.ts [run-number]');

const clientRequire = createRequire(new URL('../../core/packages/client/package.json', import.meta.url));
const { chromium } = clientRequire('@playwright/test');
const stat = 'longest_wait_to_break_pr';
const base = 'https://static.cuberoot.me/stats/';
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ userAgent: WCA_STATS_USER_AGENT, locale: 'zh-CN' });
  const response = await context.request.get(base + 'stats-build-manifest.json', { maxRedirects: 0 });
  check(response.status() === 200, `Public manifest HTTP ${response.status()}`);
  const manifest = await response.json();
  const run = manifest.delivery?.run;
  check(manifest.complete === true && run && manifest.stats?.[stat]?.output, 'Incomplete statistics manifest');
  check(!expectedRun || run === expectedRun, `Expected #${expectedRun}, found #${run}`);
  console.log(`Public manifest #${run}, ${Object.keys(manifest.stats).length} statistics listed`);

  const page = await context.newPage();
  const [data] = await Promise.all([
    page.waitForResponse(base + stat + '.json*'),
    page.goto('https://cuberoot.me/zh/wca/' + stat, { waitUntil: 'domcontentloaded' })
      .then((r: { status(): number } | null) => check(r?.status() === 200, `Statistics page HTTP ${r?.status()}`)),
  ]);
  check(data.status() === 200, `Statistics data HTTP ${data.status()}`);
  check(sha(await data.body()) === manifest.stats[stat].output, `Page data differs from #${run}`);
  const rows = page.locator('.wca-stats-page tbody tr');
  await rows.first().waitFor({ state: 'visible' });
  console.log(`${stat} matches #${run}, ${await rows.count()} rows rendered`);
} finally {
  await browser.close();
}
