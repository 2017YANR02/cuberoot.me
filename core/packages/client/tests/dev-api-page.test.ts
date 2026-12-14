import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PUBLIC_ENDPOINTS, PUBLIC_TOPICS, buildPublicCurl } from '../app/[lang]/dev/api/public-catalog';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiPagePath = join(ROOT, 'app', '[lang]', 'dev', 'api', 'page.tsx');

describe('/dev/api public vs admin separation', () => {
  it('keeps the curated public catalog focused and provides runnable examples for every entry', () => {
    expect(PUBLIC_TOPICS.length).toBeLessThanOrEqual(10);
    expect(PUBLIC_ENDPOINTS.length).toBeGreaterThanOrEqual(40);
    expect(PUBLIC_ENDPOINTS.length).toBeLessThanOrEqual(80);
    for (const ep of PUBLIC_ENDPOINTS) {
      const curl = buildPublicCurl(ep);
      expect(curl).toContain('https://api.cuberoot.me/v1/');
      expect(ep.zh.trim().length).toBeGreaterThan(0);
      expect(ep.en.trim().length).toBeGreaterThan(0);
      expect(ep.exampleResponse?.trim().length ?? 0).toBeGreaterThan(0);
    }
  });

  it('gates the internal directory toggle behind useIsAdmin() and keeps public mode free of internal access gates', () => {
    const src = readFileSync(apiPagePath, 'utf8');
    expect(src).toContain('useIsAdmin');
    expect(src).toContain('LiquidGlassChips');
    expect(src).toContain("scope === 'public'");
    // Public ReferenceCatalog should not pass the internal method/gate facets dropdown.
    const publicBranch = src.slice(src.indexOf("scope === 'public' ?"), src.indexOf(') : ('));
    expect(publicBranch).not.toContain('facets=');
    expect(publicBranch).not.toContain('GATE_LABEL');
  });
});
