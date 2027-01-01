import { chromium } from '@playwright/test';
import { expect, it } from 'vitest';

// Use the running preview and a local portrait clip. Wheel input catches a
// locked document even when script-driven scrollTo() can still move it.
const url = process.env.FRAME_COUNT_URL;
const userAgent = 'CubeRoot/1.0 (frame-count)';
const clip = process.env.FRAME_COUNT_VIDEO;

it.runIf(url && clip)('scrolls to the bottom of both stacked editing panels', async () => {
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  try {
    const page = await browser.newPage({ userAgent, viewport: { width: 390, height: 680 } });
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

it.runIf(url && clip)('ends forward and reverse holds when focus is lost without keyup', async () => {
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
  try {
    const page = await browser.newPage({ userAgent });
    await page.goto(url!);
    await page.locator('.fc-file-input').first().setInputFiles(clip!);
    const video = page.locator('video').first();
    await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 2);
    const paused = () => video.evaluate(node => (node as HTMLVideoElement).paused);
    await expect.poll(paused).toBe(true);

    // Playwright repeats a key if it is already down. Blur must release it
    // without waiting for the operating system to send the corresponding keyup.
    await page.keyboard.down('d');
    await page.keyboard.down('d');
    await expect.poll(paused).toBe(false);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect.poll(paused).toBe(true);
    await page.keyboard.press('Space');
    await expect.poll(paused).toBe(false);
    await page.keyboard.press('k');
    await expect.poll(paused).toBe(true);
    await page.keyboard.up('d');

    await page.keyboard.down('a');
    await page.keyboard.down('a');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      Reflect.deleteProperty(document, 'hidden');
    });
    await page.keyboard.press('k');
    await expect.poll(paused).toBe(false);
    await page.keyboard.up('a');
    await page.keyboard.press('Space');
    await expect.poll(paused).toBe(true);
  } finally {
    await browser.close();
  }
}, 45_000);
