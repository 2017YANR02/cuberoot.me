import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const distDir = fileURLToPath(new URL('../dist', import.meta.url));
const algEntry = readFileSync(new URL(import.meta.resolve('@cuberoot/shared/alg')), 'utf8');
const compLocalizeDir = new URL('.', import.meta.resolve('@cuberoot/shared/comp-localize'));
const championshipLocalize = readFileSync(new URL('./comp_championship_localize.ts', compLocalizeDir), 'utf8');

describe('installed mobile bundle hygiene', () => {
  it('keeps sanitize-html/postcss out of shared alg runtime and city database out of championship titles', () => {
    expect(algEntry).not.toMatch(/from\s+['"][^'"]*(?:sanitize-html|postcss|alg-html)['"]/);
    expect(championshipLocalize).not.toMatch(/from\s+['"][^'"]*(?:city_localize|place_zh|cn_region)['"]/);
  });

  it('enforces built dist hygiene when mobile dist is present', () => {
    if (!existsSync(distDir)) return;
    const assetsDir = join(distDir, 'assets');
    const assets = existsSync(assetsDir) ? readdirSync(assetsDir) : [];

    // 4x3 flags only: never duplicate 1x1 square SVGs or exceed expected app-shell ceilings.
    const appShellJs = assets.find(name => /^app-shell-[^.]+\.js$/.test(name));
    const appShellCss = assets.find(name => /^app-shell-[^.]+\.css$/.test(name));
    expect(appShellJs).toBeTruthy();
    expect(appShellCss).toBeTruthy();
    if (appShellJs) {
      expect(statSync(join(assetsDir, appShellJs)).size).toBeLessThanOrEqual(2_550_000);
    }
    if (appShellCss) {
      const cssPath = join(assetsDir, appShellCss);
      expect(statSync(cssPath).size).toBeLessThanOrEqual(660_000);
      expect(readFileSync(cssPath, 'utf8')).not.toContain('.fi.fis');
    }

    const searchWorker = join(distDir, 'cubing-chunks', 'search-worker-entry.js');
    if (existsSync(searchWorker)) {
      expect(statSync(searchWorker).size).toBeLessThanOrEqual(1_350_000);
    }

    const rustCrossDir = join(distDir, 'tools', 'solver', 'rust-cross');
    if (existsSync(rustCrossDir)) {
      const files = readdirSync(rustCrossDir);
      expect(files).not.toContain('LICENSE');
      expect(files).not.toContain('README.md');
    }
  });
});
