import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SITE_ICON_ATLAS,
  SITE_ICON_CACHE_STORAGE_PREFIX,
  resolveSiteIcon,
  siteIconLookupKeys,
  siteIconSources,
} from '@/app/[lang]/site/site-icons';

describe('site icon atlas & fallback', () => {
  it('ships the referenced content-hashed sprite sheet in public/', () => {
    const publicFile = join(process.cwd(), 'public', SITE_ICON_ATLAS.spriteUrl.replace(/^\//, ''));
    expect(SITE_ICON_ATLAS.spriteUrl).toMatch(/^\/icons\/nav-sites\/sprite-[a-f0-9]+\.webp$/);
    expect(existsSync(publicFile)).toBe(true);
  });

  it('resolves path-specific GitHub Pages and Google Workspace sites straight to sprite slots', () => {
    const cuberScore = resolveSiteIcon('https://cuber-feng.github.io/cuberlevel/');
    const zblsTrainer = resolveSiteIcon('https://morganyeh06.github.io/zbls-trainer/');
    const googleSheet = resolveSiteIcon('https://docs.google.com/spreadsheets/d/1AbJ2EZm8l5vRG6WyLVo0IvBedz0wPHQ8yBrNlwfuaj0');
    const colab = resolveSiteIcon('https://colab.research.google.com/drive/1NwOFAwFkXaTofk-rD7bikJoQDfJAGNFq');

    expect(cuberScore.kind).toBe('sprite');
    expect(zblsTrainer.kind).toBe('sprite');
    expect(googleSheet.kind).toBe('sprite');
    expect(colab.kind).toBe('sprite');
    if (cuberScore.kind === 'sprite' && zblsTrainer.kind === 'sprite') {
      expect(cuberScore.slot).not.toBe(zblsTrainer.slot);
    }
  });

  it('returns instant letter avatar for sites confirmed to have no real favicon', () => {
    const missingKey = SITE_ICON_ATLAS.missing[0];
    expect(missingKey).toBeTruthy();
    const resolved = resolveSiteIcon(`https://${missingKey}/`);
    expect(resolved).toEqual({ kind: 'letter' });
    expect(siteIconSources(`https://${missingKey}/`)).toEqual([]);
  });

  it('never falls back to placeholder-producing third-party aggregators for newly added domains', () => {
    const resolved = resolveSiteIcon('https://brand-new-unindexed-cubing-site.example/tools');
    expect(resolved).toEqual({
      kind: 'probe',
      sources: ['https://brand-new-unindexed-cubing-site.example/favicon.ico'],
    });
    const sources = siteIconSources('https://brand-new-unindexed-cubing-site.example/tools');
    expect(sources.every((s) => !s.includes('googleusercontent.com') && !s.includes('duckduckgo.com'))).toBe(true);
  });

  it('produces path-aware lookup keys for multi-tenant hosts and shorteners', () => {
    expect(siteIconLookupKeys('https://docs.google.com/spreadsheets/d/abc')).toEqual(['brand:google-sheets']);
    expect(siteIconLookupKeys('https://cuber-feng.github.io/cuberlevel/index.html')).toEqual([
      'cuber-feng.github.io/cuberlevel',
      'cuber-feng.github.io',
    ]);
    expect(siteIconLookupKeys('https://bit.ly/FAZPBS')).toEqual(['bit.ly/FAZPBS']);
  });

  it('invalidates cached results from the legacy placeholder-producing source chain', () => {
    expect(SITE_ICON_CACHE_STORAGE_PREFIX).toBe('cuberoot.site-icon.v3:');
  });

  it('falls back to the letter avatar when the site URL is invalid', () => {
    expect(resolveSiteIcon('not a url')).toEqual({ kind: 'letter' });
    expect(siteIconSources('not a url')).toEqual([]);
  });
});
