import { basename, resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { chromium, type Browser } from '@playwright/test';
import { build } from 'esbuild';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { mobileEmbedInitMessage } from '@cuberoot/shared/mobile-embed';

let browser: Browser;
const assets = new Map<string, Buffer>();

beforeAll(async () => {
  // Bundle the actual trainer and its CSS. Only the Next router and the lazy
  // choice of training surface are replaced. No dev server, credentials or API.
  const { outputFiles } = await build({
    entryPoints: ['tests/fixtures/trainer-layout.tsx'], bundle: true, write: false,
    outdir: 'bundle', format: 'esm', jsx: 'automatic', minify: true, conditions: ['style'],
    define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
    external: ['node:*'], loader: { '.ttf': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl' },
    plugins: [{
      name: 'trainer-page',
      setup(builder) {
        // Tailwind consumes these scan directives before CSS imports in Next.
        builder.onLoad({ filter: /[/\\]app[/\\]globals\.css$/ }, async ({ path }) => ({
          contents: (await readFile(path, 'utf8')).replace(/^@source .*;$/gm, ''), loader: 'css',
        }));
        builder.onResolve({ filter: /^\.\/TimerTrainingContent$/ }, () => ({
          path: resolve('app/[lang]/alg/[puzzle]/[set]/run/TrainerRunClient.tsx'),
        }));
        builder.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: 'navigation', namespace: 'fixture' }));
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `
          const search = new URLSearchParams(location.search), router = {};
          export const useRouter = () => router, useParams = () => ({ lang: document.documentElement.lang }),
            usePathname = () => location.pathname, useSearchParams = () => search,
            ReadonlyURLSearchParams = URLSearchParams;
        ` }));
        builder.onResolve({ filter: /^\// }, args => args.kind === 'url-token' ? { external: true } : undefined);
      },
    }],
  });
  for (const file of outputFiles) assets.set('/' + basename(file.path), Buffer.from(file.contents));
  browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
}, 30_000);

afterAll(async () => { await browser?.close(); });

it.each([
  { lang: 'zh', set: 'mix', width: 402, height: 714, bottom: 86 },
  { lang: 'zh', set: 'zbll', width: 402, height: 714, bottom: 72 },
  { lang: 'en', set: 'mix', width: 360, height: 600, bottom: 96 },
])('keeps $lang $set controls and history usable at $width px with a $bottom px overlay', async ({
  lang, set, width, height, bottom,
}) => {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true });
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const mix = set === 'mix';
  const url = 'http://127.0.0.1:3000/' + lang + '/timer?source=cases&content=' + (mix ? 'mix&sets=pll%2Czbll' : 'zbll');
  const init = mobileEmbedInitMessage('tools', { chrome: { bottom } });
  try {
    // The bar lives OUTSIDE the frame. Exercise the host handshake rather
    // than setting a CSS variable directly or clicking through an overlay.
    await page.route('**/*', route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <style>body{margin:0}iframe{width:100%;height:100dvh;border:0;display:block}
          nav{position:fixed;inset:auto 20% 0;height:${bottom}px}</style>
        <script>onmessage = e => {
          if (e.data.type === 'cuberoot:mobile:request-init') e.source.postMessage(${JSON.stringify(init)}, e.origin)
        }</script>
        <iframe name="cuberoot-mobile-tools" src="${url}"></iframe><nav></nav>` });
      if (pathname === '/' + lang + '/timer') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <html lang="${lang}"><link rel="stylesheet" href="/trainer-layout.css">
        <div id="app" data-installed-route></div><script type="module" src="/trainer-layout.js"></script></html>` });
      const body = assets.get(pathname);
      if (body) return route.fulfill({ body, contentType: pathname.endsWith('.css') ? 'text/css' : 'text/javascript' });
      if (pathname === '/icons/CubeRoot.png' || pathname === '/icons/CubeRoot-mark.svg') {
        return route.fulfill({ path: 'public' + pathname });
      }
      return route.abort();
    });
    await page.addInitScript(() => localStorage.setItem('trainer:manual-timing', 'off'));
    await page.goto('http://127.0.0.1:1420/');
    const frame = page.frameLocator('iframe');
    const stage = frame.locator('.trainer-stage');
    const toolbar = frame.locator('.timer-training-workspace__toolbar');
    const progress = toolbar.locator('.trainer-progress-ring');
    const history = frame.getByRole('button', { name: lang === 'zh' ? '历史' : 'History', exact: true });
    await stage.locator('.trainer-scramble-text').first().waitFor();
    expect(await history.count()).toBe(0);
    if (!mix) {
      // Document capture can close the picker before the stage receives that
      // same pointerdown. Neither that press nor keyboard input may advance.
      const pickers = toolbar.locator('.pp-trigger, .compact-select-trigger');
      expect(await pickers.count()).toBe(3);
      const method = toolbar.locator('.timer-practice-control--method');
      await method.locator('.pp-trigger').click();
      await method.locator('.pp-group-items [aria-current=page]').click();
      const activeRows = method.locator('.pp-item[aria-current=page]');
      await expect.poll(() => activeRows.count()).toBe(2);
      expect(await activeRows.evaluateAll(rows => rows.every(row =>
        !row.querySelector('.lucide-check') && getComputedStyle(row, '::before').content === 'none',
      ))).toBe(true);
      await method.locator('.pp-trigger').click();
      const initial = await progress.getAttribute('aria-label');
      for (const picker of await pickers.all()) {
        await picker.click();
        await expect.poll(() => picker.getAttribute('aria-expanded')).toBe('true');
        await stage.evaluate(el => el.ownerDocument.defaultView!.dispatchEvent(
          new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })));
        const rect = (await stage.boundingBox())!;
        await page.mouse.click(rect.x + 4, Math.min(rect.y + rect.height - 20, height - bottom - 20));
        await expect.poll(() => picker.getAttribute('aria-expanded')).toBe('false');
        expect(await progress.getAttribute('aria-label')).toBe(initial);
      }
    }
    for (let i = 1; i <= 3; i++) {
      await stage.tap({ position: { x: 4, y: 4 } });
      const count = mix ? i * 3 + '/493' : i + '/472';
      await expect.poll(() => progress.getAttribute('aria-label')).toBe((lang === 'zh' ? '进度 ' : 'Progress ') + count);
      expect(await progress.textContent()).toBe((mix ? i * 0.6 : i * 0.2).toFixed(1) + '%');
    }

    const more = toolbar.locator('.trainer-more-trigger');
    if (width === 402) expect(await more.isVisible()).toBe(false);
    if (await more.isVisible()) await more.click();
    await toolbar.locator('.trainer-opts-gear').waitFor();
    const issues = await toolbar.evaluate(bar => {
      const selectors = [
        '.shell-topbar-home', '.shell-device-center-trigger', '.pp-trigger', '.timer-practice-control--method .pp-trigger',
        '.trainer-progress-ring', '.trainer-opts-gear',
      ];
      if (bar.querySelector('.trainer-more-trigger[aria-expanded=true]')) selectors.push('.trainer-more-trigger');
      const controls = [...bar.querySelectorAll<HTMLElement>(selectors.join(','))];
      const problems: string[] = [];
      for (const selector of selectors) {
        if (!bar.querySelector(selector)) problems.push('missing: ' + selector);
      }
      const row = bar.getBoundingClientRect();
      const panel = bar.querySelector('.trainer-more-panel')!.getBoundingClientRect();
      const trigger = bar.querySelector('.trainer-more-trigger')!.getBoundingClientRect();
      if (trigger.width && Math.abs(panel.right - trigger.right) > 1) problems.push('overflow menu detached from trigger');
      if (trigger.width && (panel.top < row.bottom || panel.bottom > innerHeight)) problems.push('overflow menu out of bounds');
      const rects = controls.map(el => el.getBoundingClientRect());
      controls.forEach((el, index) => {
        const r = rects[index];
        const bounds = trigger.width && el.closest('.trainer-more-panel') ? panel : row;
        if (bounds === row && Math.abs((r.top + r.bottom - row.top - row.bottom) / 2) > 1) {
          problems.push('misaligned control: ' + el.className);
        }
        const name = el.textContent || el.className;
        // ::after hit-target expansion intentionally extends past compact
        // .touch-target boxes and inflates scrollWidth; measure real contents.
        const contentClipped = (() => {
          if (!el.classList.contains('touch-target')) return el.scrollWidth > el.clientWidth + 1;
          const range = document.createRange();
          range.selectNodeContents(el);
          const content = range.getBoundingClientRect();
          return content.width > 0 && (content.left < r.left - 1 || content.right > r.right + 1);
        })();
        if (!r.width || !r.height || r.left < 0 || r.right > innerWidth || r.top < bounds.top || r.bottom > bounds.bottom ||
            contentClipped) problems.push('clipped: ' + name);
        if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) problems.push('covered: ' + name);
        for (let j = 0; j < index; j++) {
          const other = rects[j];
          if (Math.min(r.right, other.right) - Math.max(r.left, other.left) > 1 &&
              Math.min(r.bottom, other.bottom) - Math.max(r.top, other.top) > 1) problems.push('overlap: ' + name);
        }
      });
      return problems;
    });
    expect.soft(issues).toEqual([]);
    const editLabel = lang === 'zh' ? '调整布局' : 'Edit layout';
    expect(await toolbar.getByRole('button', { name: editLabel }).count()).toBe(0);
    const beforeEditing = await progress.getAttribute('aria-label');
    await toolbar.locator('.trainer-opts-gear').tap();
    const settings = frame.getByRole('dialog', { name: lang === 'zh' ? '训练设置' : 'Trainer settings' });
    await settings.getByRole('button', { name: editLabel }).tap();
    await frame.locator('.solo-layout-done').waitFor();
    expect(await settings.isVisible()).toBe(false);
    expect(await more.getAttribute('aria-expanded')).toBe('false');
    await frame.locator('.solo-layout-done').tap();
    expect(await progress.getAttribute('aria-label')).toBe(beforeEditing);
    const barTop = (await page.locator('nav').boundingBox())!.y;
    await history.waitFor();
    const button = (await history.boundingBox())!;
    expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(44);
    expect(button.y + button.height).toBeLessThanOrEqual(barTop);
    await history.tap();
    const dialog = frame.getByRole('dialog');
    const entries = dialog.locator('.trainer-hist-item');
    await entries.first().waitFor();
    expect(await entries.count()).toBe(mix ? 9 : 3);
    expect(await dialog.locator('.trainer-solve-card').count()).toBe(mix ? 3 : 1);
    const box = (await dialog.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(barTop);
    await entries.last().scrollIntoViewIfNeeded();
    await entries.last().tap();
    await dialog.locator('.trainer-hist-item').first().waitFor({ state: 'hidden' });
    expect(errors).toEqual([]);
  } catch (error) {
    if (errors.length) throw new Error(errors.join('\n'), { cause: error });
    throw error;
  } finally {
    await page.close();
  }
});

it.each(['zh', 'en'])('only clears trainer results after confirming in %s', async lang => {
  const page = await browser.newPage({ viewport: { width: 390, height: 760 }, hasTouch: true });
  page.setDefaultTimeout(4000);
  try {
    await page.route('**/*', route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/' + lang + '/timer') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <html lang="${lang}"><link rel="stylesheet" href="/trainer-layout.css">
        <div id="app" data-installed-route></div><script type="module" src="/trainer-layout.js"></script></html>` });
      const body = assets.get(pathname);
      if (body) return route.fulfill({ body, contentType: pathname.endsWith('.css') ? 'text/css' : 'text/javascript' });
      return route.abort();
    });
    await page.goto('http://127.0.0.1:3000/' + lang + '/timer?source=cases&content=zbll&timed=1');
    await page.locator('.timer-training-stats-toggle').tap();
    const clear = page.locator('.trainer-results-clear');
    const confirm = page.getByRole('alertdialog');
    await clear.tap();
    await confirm.waitFor();
    await page.keyboard.press('Escape');
    await confirm.waitFor({ state: 'hidden' });
    await clear.tap();
    await confirm.locator('[data-confirm-accept]').tap();
    await clear.waitFor({ state: 'hidden' });
    expect(await page.getByRole('dialog').isVisible()).toBe(true);
  } finally {
    await page.close();
  }
}, 15_000);
