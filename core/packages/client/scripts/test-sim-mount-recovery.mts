// Run against a local Next dev server, which exposes the diagnostic World.
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import type World from '@cuberoot/puzzle-render-core/engine/world';
import type Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';

type Probe = Window & { __simWorld?: World; failedWorld?: World; injectFailure?: boolean };
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
try {
  for (const fault of ['webgl', 'observer']) {
    const page = await browser.newPage({ userAgent: 'CubeRoot/1.0 (sim-check)' });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(mode => {
      const probe = window as Probe;
      probe.injectFailure = true;
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
        if (mode === 'webgl' && probe.injectFailure && probe.__simWorld && String(args[0]).startsWith('webgl')) {
          probe.failedWorld = probe.__simWorld;
          return null;
        }
        return Reflect.apply(getContext, this, args);
      } as typeof getContext;
      const observe = ResizeObserver.prototype.observe;
      ResizeObserver.prototype.observe = function (target, options) {
        if (mode === 'observer' && probe.injectFailure && probe.__simWorld && target.matches('.sim-canvas-wrap') && target.querySelector(':scope > canvas')) {
          probe.failedWorld = probe.__simWorld;
          throw Error('sim mount fault injection');
        }
        observe.call(this, target, options);
      };
    }, fault);
    await page.goto('http://127.0.0.1:3000/en/sim?puzzle=3', { waitUntil: 'domcontentloaded' });
    const viewport = page.locator('.sim-canvas-wrap');
    const retry = viewport.getByRole('button', { name: 'Retry' });
    await retry.waitFor({ timeout: 60_000 });
    assert.equal(await viewport.locator(':scope > canvas').count(), 0);
    assert.equal(await page.evaluate(async () => {
      const probe = window as Probe;
      if (!probe.failedWorld || probe.__simWorld) return false;
      let updates = 0;
      probe.failedWorld.controller.update = () => { updates++; };
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      probe.injectFailure = false;
      return updates === 0;
    }), true, 'the failed controller must stop ticking');
    await retry.click();
    await viewport.locator(':scope > canvas').waitFor();
    await page.waitForFunction(() => {
      const world = (window as Probe).__simWorld;
      return !!world && world !== (window as Probe).failedWorld && world.width > 1;
    });
    assert.equal(await viewport.locator(':scope > canvas').count(), 1);
    assert.equal(await page.evaluate(async () => {
      const world = (window as Probe).__simWorld!;
      const cube = world.cube as Cube;
      cube.twister.push('R');
      for (let i = 0; i < 300 && (cube.busy || cube.twister.length); i++) await new Promise(requestAnimationFrame);
      return !cube.busy && !cube.complete;
    }), true, 'the new canvas must play a turn');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(fault + ': cleanup, retry and playback passed');
  }
} finally {
  await browser.close();
}
