import { chromium } from '@playwright/test';
import { expect, it } from 'vitest';

// Use the running preview and a local portrait clip. Wheel input catches a
// locked document even when script-driven scrollTo() can still move it.
const url = process.env.FRAME_COUNT_URL;
const clip = process.env.FRAME_COUNT_VIDEO;

it.runIf(url && clip)('scrolls to the bottom of both stacked editing panels', async () => {
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 680 } });
    await page.goto(url!);
    await page.locator('.fc-file-input').first().setInputFiles(clip!);
    await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 2);
    for (const selector of ['.fc-solve-col', '.fc-cut-panel']) {
      if (selector === '.fc-cut-panel') await page.locator('.fc-header .segment-fieldset button').nth(1).click();
      const panel = page.locator(selector);
      await panel.waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      const bottom = () => panel.evaluate(node => node.getBoundingClientRect().bottom);
      await expect.poll(bottom).toBeGreaterThan(680);
      await page.mouse.move(370, 640);
      await page.mouse.wheel(0, 1400);
      await expect.poll(bottom).toBeLessThanOrEqual(681);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    }
  } finally {
    await browser.close();
  }
}, 45_000);
