/** Opt-in, developer-only local window. See README.md. */
import { parseArgs } from 'node:util';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { attachLocalFour, siteUrl } from './connect.mjs';
const { values } = parseArgs({
  options: { python: { type: 'string' }, threads: { type: 'string' }, help: { type: 'boolean' } },
});
if (values.help) {
  console.log(
    'node --import tsx packages/client/scripts/video-recon-data/four/site.mts [--python python3] [--threads 3]',
  );
} else {
  const threads = Number(values.threads ?? 3);
  if (!Number.isInteger(threads) || threads < 1 || threads > 4) throw Error('Expected 1 to 4 threads');
  const python = values.python ?? process.env.VIDEO_RECON_PYTHON ?? 'python3';
  const browser = await chromium.launch({ headless: false });
  try {
    const page = await browser.newPage({ viewport: null, acceptDownloads: true, serviceWorkers: 'block' });
    await attachLocalFour(page, { threads, python: python.includes('/') ? path.resolve(python) : python });
    const response = await page.goto(siteUrl, { waitUntil: 'domcontentloaded' });
    if (!response?.ok()) throw Error('Start the local CubeRoot website first');
    console.log('4x4 local reader enabled in this window. Close the window to quit.');
    await page.waitForEvent('close', { timeout: 0 });
  } finally {
    await browser.close();
  }
}
