import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { expect, it } from 'vitest';

// Run against the Mobile preview and/or the website's /zh/timer page.
// Chromium controls env(), while Capacitor updates the root properties independently.
for (const [host, url] of [['App', process.env.TIMER_APP_URL], ['Web', process.env.TIMER_WEB_URL]] as const) {
  const userAgent = host === 'Web' ? 'CubeRoot/1.0 (timer-layout)' : undefined;
  it.runIf(url)(`${host} keeps ZBLL controls on one row without overlap`, async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ userAgent, viewport: { width: 1337, height: 935 }, locale: 'zh-CN' });
      const data = new URL('../public/data/double-zbll/', import.meta.url);
      const { casesFile } = JSON.parse(readFileSync(new URL('manifest.json', data), 'utf8'));
      await page.route('**/v1/alg/sets/3x3/zbll*', route => route.fulfill({
        contentType: 'application/json', body: readFileSync(new URL(casesFile, data)),
      }));
      if (host === 'App') await page.addInitScript(androidGuest);
      const target = new URL(url!);
      if (host === 'Web') target.search = 'content=zbll&source=random';
      await page.goto(target.href, { waitUntil: 'domcontentloaded' });
      if (host === 'App') {
        await page.locator('.timer-practice-control--content button:visible').first().click();
        for (const item of ['ZB', 'ZBLL']) await page.locator('[role=menuitem]').getByText(item, { exact: true }).first().click();
      }
      const bar = page.locator('.timer-training-workspace__toolbar:visible');
      await bar.locator('.trainer-progress-link').waitFor();
      await bar.locator('.trainer-opts-gear').waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      for (const width of [1337, 768, 360]) {
        await page.setViewportSize({ width, height: 800 });
        // Resizing can also load a different font face and reposition portal controls.
        await expect.poll(() => bar.evaluate(el => {
          const controls = Array.from(el.querySelectorAll([
            '.shell-topbar-home', '.solver-light-trigger', '.shell-device-center-trigger',
            '.pp-trigger', '.compact-select-trigger', '.trainer-progress-link', '.trainer-opts-gear', '.trainer-more-trigger',
          ].join(','))).map(node => node.getBoundingClientRect()).filter(rect => rect.width);
          const centers = controls.map(r => r.top + r.height / 2);
          return {
            visible: controls.length >= 8,
            overflow: el.scrollWidth - el.clientWidth,
            overlap: controls.some((a, i) => controls.slice(i + 1).some(b =>
              a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1)),
            oneRow: Math.max(...centers) - Math.min(...centers) <= 1,
          };
        }), { message: host + ' ZBLL at ' + width + 'px' }).toMatchObject({
          visible: true, overflow: 0, overlap: false, oneRow: true,
        });
      }
    } finally {
      await browser.close();
    }
  });

  it.runIf(url)(`${host} keeps the timer toolbar below the cutout exactly once`, async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ userAgent, viewport: { width: 412, height: 910 } });
      const session = await page.context().newCDPSession(page);
      if (host === 'App') await page.addInitScript(androidGuest);
      await page.goto(url!, { waitUntil: 'domcontentloaded' });
      const shell = page.locator(host === 'App' ? '.app-shell[data-floating-navigation]' : '.timer-shell');
      const toolbar = shell.locator('.timer-solo-topbar');
      await toolbar.waitFor();
      const settings = toolbar.locator('.settings-popover-trigger');
      const origin = (await shell.boundingBox())!.y;
      const setTop = async (env: number, native: number) => {
        await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: env } });
        if (host === 'App') await page.evaluate(top => {
          document.documentElement.style.setProperty('--safe-area-inset-top', top + 'px');
        }, native);
      };

      for (const [env, native] of [[0, 37], [37, 37], [49, 37], [0, 0]]) {
        await setTop(env, native);
        const expected = Math.max(origin, env, host === 'App' ? native : 0);
        expect((await toolbar.boundingBox())?.y).toBe(expected);
        expect((await settings.boundingBox())!.y).toBeGreaterThanOrEqual(expected);
        expect(await toolbar.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      }

      await setTop(host === 'App' ? 0 : 37, 37);
      await settings.click();
      const close = page.locator('.settings-modal-close');
      await close.waitFor();
      expect((await close.boundingBox())!.y).toBeGreaterThanOrEqual(37);
      await close.click();
      await setTop(0, 0);
      await page.setViewportSize({ width: 910, height: 412 });
      for (const edge of ['left', 'right'] as const) {
        if (host === 'App') await page.evaluate(side => {
          for (const key of ['left', 'right']) {
            document.documentElement.style.setProperty('--safe-area-inset-' + key, key === side ? '48px' : '0px');
          }
        }, edge);
        else await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { [edge]: 48 } });
        expect(await toolbar.evaluate((el, side) => getComputedStyle(el).getPropertyValue('padding-' + side), edge)).toBe('48px');
      }
    } finally {
      await browser.close();
    }
  });
}

// Keep native plugin calls local and simulate only window geometry, not a device model.
function androidGuest() {
  Object.assign(window, {
    CapacitorCustomPlatform: { name: 'android' },
    Capacitor: {
      PluginHeaders: [
        { name: 'SecureStorage', methods: ['getPrefixedKeys', 'internalGetItem'].map(name => ({ name, rtype: 'promise' })) },
        { name: 'TimerStorage', methods: [{ name: 'records', rtype: 'promise' }, { name: 'addListener', rtype: 'callback' }] },
        { name: 'ViewportLayout', methods: [{ name: 'getLayout', rtype: 'promise' }, { name: 'addListener', rtype: 'callback' }] },
      ],
      nativeCallback: (_: string, method: string, options: { eventName: string }, callback: (frame: unknown) => void) => {
        if (options.eventName === 'layoutChanged') {
          window.addEventListener('cuberoot:fold-frame', event => callback((event as CustomEvent).detail));
        }
        return method;
      },
      nativePromise: async (_: string, method: string) => {
        if (method === 'records') return { rows: [] };
        if (method === 'getLayout') return { width: 412, height: 910, expanded: false };
        return method === 'getPrefixedKeys' ? { keys: [] } : { data: null };
      },
    },
  });
}

function harmonyGuest() {
  Object.assign(window, { cubeRootHarmony: new Proxy({}, {
    get: (_, method) => async () => JSON.stringify({ ok: true, value: method === 'takeLaunchUrls' || method === 'timerRecords' ? [] : null }),
  }) });
}

for (const [host, url] of [['Android', process.env.TIMER_APP_URL], ['Harmony', process.env.TIMER_HARMONY_URL]] as const) {
  it.runIf(url)(`${host} keeps timer, settings and navigation clear of both fold axes`, async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 412, height: 910 }, locale: 'zh-CN' });
      await page.addInitScript(host === 'Android' ? androidGuest : harmonyGuest);
      await page.addInitScript(() => localStorage.setItem('timer.fold.solverOpen', '0'));
      await page.goto(url!, { waitUntil: 'domcontentloaded' });
      const toolbar = page.locator('.timer-solo-topbar');
      const settings = toolbar.locator('.settings-popover-trigger');
      await toolbar.waitFor();
      for (const [width, height, axis, start, gap] of [
        [840, 880, 'flat', 0, 0],
        [840, 880, 'vertical', 410, 20],
        [840, 880, 'horizontal', 425, 30],
        [570, 800, 'vertical', 285, 0],
        [412, 910, 'horizontal', 440, 30],
        [467, 682, 'cover', 0, 0],
        [412, 910, 'cover', 0, 0],
      ] as const) {
        await page.setViewportSize({ width, height });
        const hinge = axis === 'vertical' ? { x: start, y: 0, width: gap, height }
          : axis === 'horizontal' ? { x: 0, y: start, width, height: gap } : undefined;
        await page.evaluate(detail => window.dispatchEvent(new CustomEvent('cuberoot:fold-frame', { detail })),
          { width, height, expanded: axis !== 'cover', hinge });
        if (axis === 'cover') {
          await page.locator('.app-shell:not([data-side-navigation])').waitFor();
          expect((await toolbar.boundingBox())!.x).toBe(0);
          const stats = page.locator('.timer-results-entry > button:last-child');
          await stats.waitFor();
          await expect.poll(async () => {
            const button = (await stats.boundingBox())!;
            const nav = (await page.locator('.primary-nav').boundingBox())!;
            return button.y + button.height <= nav.y || button.x + button.width <= nav.x;
          }).toBe(true);
          continue;
        }
        await page.locator('.app-shell[data-side-navigation]').waitFor();
        if (hinge) await page.locator(`[data-fold-axis="${axis}"]`).waitFor();
        const nav = (await page.locator('.primary-nav').boundingBox())!;
        const tools = (await page.locator('.primary-nav [data-destination="tools"]').boundingBox())!;
        const main = (await page.locator('.timer-solo-main').boundingBox())!;
        const bar = (await toolbar.boundingBox())!;
        for (const box of [nav, tools]) {
          expect(box.x + box.width).toBeLessThanOrEqual(main.x);
          expect(box.y + box.height).toBeLessThanOrEqual(height);
          if (axis === 'horizontal') expect(box.y).toBeGreaterThanOrEqual(start + gap);
          if (axis === 'vertical') expect(box.x + box.width).toBeLessThanOrEqual(start);
        }
        if (axis === 'vertical') expect(bar.x).toBe(start + gap);
        if (axis === 'horizontal') expect(bar.y).toBe(start + gap);
        const button = (await settings.boundingBox())!;
        expect(button.x + button.width).toBeLessThanOrEqual(width);
        if (width === 412) {
          // Exercise enlarged text without changing the WebView's CSS pixel width.
          const large = await page.addStyleTag({ content: `
            .timer-results-entry .shell-stat, .timer-solo-topbar :is(.pp-trigger-label, .timer-scramble-source-current, .timer-difficulty-trigger) {
              font-size: 28px !important;
            }
          ` });
          const source = toolbar.locator('.timer-scramble-source-current');
          const mode = toolbar.locator('.pp-trigger-label').first();
          expect(await source.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
          const label = (await mode.boundingBox())!;
          const next = (await source.boundingBox())!;
          expect(label.x + label.width <= next.x || label.y + label.height <= next.y).toBe(true);
          expect(await toolbar.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
          const labels = page.locator('.timer-results-entry .shell-stat-lbl:visible');
          await labels.first().waitFor();
          expect(await labels.evaluateAll(items => items.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true);
          await large.evaluate(el => el.parentNode?.removeChild(el));
        }
        if (start === 410) {
          await settings.click();
          const close = page.locator('.settings-modal-close');
          await close.waitFor();
          expect((await close.boundingBox())!.x).toBeGreaterThanOrEqual(start + gap);
          expect(await page.locator('.settings-category-rail').isVisible()).toBe(true);
          const form = page.locator('.settings-main');
          // The modal can still be scaling into place when the close button appears.
          await expect.poll(async () => (await form.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(width - start - gap - 4);
          expect(await form.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
          await close.click();
        }
      }

      // Reverse the physical order as on the landscape panel, then rotate it.
      for (const stacked of [false, true]) {
        const width = stacked ? 680 : 1050;
        const height = stacked ? 1050 : 680;
        const strip = (at: number) => stacked ? { x: 0, y: at, width, height: 40 } : { x: at, y: 0, width: 40, height };
        await page.setViewportSize({ width, height });
        await page.evaluate(detail => window.dispatchEvent(new CustomEvent('cuberoot:fold-frame', { detail })),
          { width, height, expanded: true, hinge: strip(700), secondHinge: strip(280) });
        const workspace = page.locator('[data-triple-fold][data-fold-axis="' + (stacked ? 'horizontal' : 'vertical') + '"]');
        await workspace.waitFor();
        if (!stacked) await toolbar.locator('.solver-light-trigger').click();
        const solver = workspace.locator('.timer-solver-rail');
        const panel = workspace.locator('.timer-workspace-panel');
        await solver.waitFor();
        await panel.waitFor();
        const first = (await solver.boundingBox())!;
        const last = (await panel.boundingBox())!;
        expect(stacked ? first.y + first.height : first.x + first.width).toBeLessThanOrEqual(281);
        expect(stacked ? last.y : last.x).toBeGreaterThanOrEqual(739);
        for (const locator of [toolbar, workspace.locator('.timer-solo-main')]) {
          const box = (await locator.boundingBox())!;
          expect(stacked ? box.y : box.x).toBeGreaterThanOrEqual(319);
          expect(stacked ? box.y + box.height : box.x + box.width).toBeLessThanOrEqual(701);
        }
        if (!stacked) {
          await solver.locator('.solver-layout-action').first().click();
          await expect.poll(() => page.evaluate(() => localStorage.getItem('timer.fold.solverOpen'))).toBe('1');
          expect(await solver.isVisible()).toBe(true);
        }
      }
    } finally {
      await browser.close();
    }
  });
}
