import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const startupCss = readFileSync(new URL('./startup.css', import.meta.url), 'utf8');
const androidActivity = readFileSync(new URL(
  '../android/app/src/main/java/me/cuberoot/app/WebAppActivity.java',
  import.meta.url,
), 'utf8');

describe('Mobile startup shell', () => {
  it('supports own-key checks before timer modules load on Mate 30 without replacing native implementations', () => {
    const head = html.split('<script type="module"')[0];
    const bootstrap = [...head.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).join('\n');
    expect(runInNewContext(`
      delete Object.hasOwn;
      delete Array.prototype.at;
      ${bootstrap}
      const settings = Object.assign(Object.create({ inherited: true }), { precision: 0, hasOwnProperty: null });
      Object.hasOwn(settings, 'precision') && !Object.hasOwn(settings, 'inherited')
        && Object.hasOwn({ [Symbol.iterator]: 1 }, Symbol.iterator)
        && !Object.keys(Object).includes('hasOwn')
        && [1, 2, 3].at(-1) === 3 && [].at(-1) === undefined
        && [1].at(-2) === undefined && !Object.keys(Array.prototype).includes('at')
    `)).toBe(true);
    expect(runInNewContext(`const original = Object.hasOwn, at = Array.prototype.at; ${bootstrap}\nObject.hasOwn === original && Array.prototype.at === at`)).toBe(true);
  });

  it('keeps the static launch mark while the native host prepares the timer', () => {
    expect(html).toContain('<link rel="stylesheet" href="/src/startup.css" />');
    expect(startupCss).toContain("@import '@cuberoot/app-ui/loading-brand.css'");
    expect(html).toMatch(/<main class="loading-screen"><span class="loading-brand-mark"[^>]*><img src="\/startup-mark\.svg"/);
    expect(html).toContain('<img class="loading-brand-colours" src="/startup-mark.svg"');
    expect(main).toContain("import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand'");
    expect(main).toContain('mountInstalledApp(async () => {');
    expect(main).toContain('}, <LoadingBrandMark src="/startup-mark.svg" />);');
    expect(main).not.toContain('lazy(');
  });

  it('routes launcher and app links through the public notification gate', () => {
    const manifest = readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
    const gate = readFileSync(new URL('../android/app/src/main/java/me/cuberoot/app/MainActivity.java', import.meta.url), 'utf8');
    const launcher = manifest.match(/<activity\s+android:name="\.MainActivity"[\s\S]*?<\/activity>/)?.[0] ?? '';
    expect(launcher).toContain('android:exported="true"');
    expect(launcher).toContain('android.intent.action.MAIN');
    for (const path of ['/callback', '/open', '/bind', '/control']) {
      expect(launcher).toContain(path);
      expect(gate).toContain(`"${path}".equals(path)`);
    }
    expect(manifest).toMatch(/android:name="\.WebAppActivity"[^>]*android:exported="false"/);
    expect(gate).toContain('new Intent(this, WebAppActivity.class)');
  });

  it('fails closed instead of exposing the legacy all-frame Android bridge', () => {
    expect(androidActivity).toContain('WebViewFeature.WEB_MESSAGE_LISTENER');
    expect(androidActivity).toContain('WebViewCompat.addWebMessageListener');
    expect(androidActivity).toContain('WebViewCompat.removeWebMessageListener');
    expect(androidActivity).toMatch(/if \(!canInstallMainFrameBridge\(\)\)[\s\S]*return;[\s\S]*super\.load\(\)/);
  });
});
