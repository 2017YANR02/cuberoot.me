import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';
import { bundleOfficeUI } from './server.ts';

const { chromium, webkit } = createRequire(resolve(import.meta.dirname, '../../../packages/client/package.json'))(
  '@playwright/test'
);
const assets = await bundleOfficeUI();
const project = { id: 'local', name: 'Fixture' };
const fixture = {
  project,
  projects: [project],
  pins: [],
  jobs: [],
  employees: [],
  members: [],
  workflows: [],
  paused: false,
  sampledAt: Date.now(),
};

// Never connect to a running office or start a model. Only serve an in-memory
// client and record which actions would have left the browser.
for (const engine of [chromium, webkit]) {
  test(engine.name() + ' dispatches only through the explicit assignment button', async (t) => {
    const browser = await engine.launch({ headless: true });
    t.after(() => browser.close());
    const page = await browser.newPage({ serviceWorkers: 'block' });
    page.setDefaultTimeout(4000);
    const actions = [];
    await page.route('**/*', (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (req.method() === 'POST') {
        actions.push(req.postDataJSON());
        return route.fulfill({ json: { ok: true } });
      }
      if (path === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><meta charset="utf-8"><meta name="office-session" content="fixture"><link rel="stylesheet" href="/page.css"><main id="office"></main><script type="module" src="/page.js"></script>',
        });
      if (path === '/api/local/state') return route.fulfill({ json: fixture });
      if (assets.has(path))
        return route.fulfill({
          contentType: path.endsWith('.css') ? 'text/css' : 'text/javascript',
          body: Buffer.from(assets.get(path)),
        });
      return route.fulfill({ status: 204 });
    });
    await page.goto('http://127.0.0.1:41234/');
    const $ = (selector) => page.locator(selector);
    async function draft() {
      await $('.create-task').click();
      await $('.composer .role input[data-initial-focus]').fill('Reviewer');
      await $('.task-text textarea').fill('Read only');
      await $('.composer .role input[data-initial-focus]').press('Enter');
    }
    await draft();
    await page.keyboard.press('Escape');
    await $('.discard .primary').click();
    await $('.composer .panel-bottom:not(.discard)').waitFor();
    assert.equal(await $('.task-text textarea').inputValue(), 'Read only');
    await $('.composer .close').click();
    await $('.discard .primary').press('Enter');
    await $('.composer .panel-bottom:not(.discard)').waitFor();
    await $('.composer .panel-bottom .secondary').click();
    await $('.workflow-input input').fill('Inspection');
    await $('.workflow-input input').press('Enter');
    await $('.composer .panel-bottom .secondary').click();
    await $('.composer .close').click();
    await $('.discard .danger').click();
    await $('dialog').waitFor({ state: 'detached' });
    assert.deepEqual(actions, []);

    await draft();
    await $('.composer .panel-bottom .secondary').click();
    await $('.workflow-input input').fill('Inspection');
    await $('.composer .panel-bottom .primary').click();
    await $('.task-log').waitFor();
    assert.deepEqual(
      actions.map((a) => a.action),
      ['workflow']
    );
    await $('.task-log .close').click();
    await $('dialog').waitFor({ state: 'detached' });

    await draft();
    await $('.composer .panel-bottom .primary').click();
    await $('.task-log').waitFor();
    assert.deepEqual(
      actions.map((a) => a.action),
      ['workflow', 'assign']
    );
    assert.equal(actions[1].assignments.length, 1);
    assert.equal(actions[1].assignments[0].access, 'read-only');
    assert.equal(actions[1].assignments[0].text, 'Read only');
  });
}
