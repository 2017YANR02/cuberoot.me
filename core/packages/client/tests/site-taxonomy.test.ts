import { describe, expect, it } from 'vitest';
import type { Site } from '@/app/[lang]/site/data/types';
import {
  SITE_CATEGORIES,
  attributeForTag,
  extraPuzzleForTag,
  formatSiteInlineTags,
  siteCategoryIds,
  siteMatchesAttributes,
  siteMatchesCategory,
  siteMatchesSubcategories,
  splitBilingualTag,
  subcategoryForTag,
} from '@/app/[lang]/site/site-taxonomy';

function makeSite(partial: Partial<Site>): Site {
  return {
    id: 1,
    group: 'competition',
    position: 0,
    name: 'Test Site',
    url: 'https://example.com',
    ...partial,
  };
}

describe('site 2-level taxonomy and canonical tags', () => {
  it('fixes truncated PB Sheet and normalizes duplicate Chinese/mixed tags', () => {
    expect(splitBilingualTag('PB Sheet PB表')).toEqual({ en: 'PB Sheet', zh: 'PB 表' });
    expect(splitBilingualTag('Mobile App 手机app')).toEqual({ en: 'Mobile App', zh: '手机 App' });
    expect(splitBilingualTag('智能')).toEqual({ en: 'Smart Cube', zh: '智能魔方' });
    expect(splitBilingualTag('统计')).toEqual({ en: 'Statistics', zh: '统计' });
    expect(splitBilingualTag('计时器')).toEqual({ en: 'Timer', zh: '计时器' });
  });

  it('merges overlapping smart-cube, mobile-app, and stats tags cleanly', () => {
    expect(attributeForTag('Smart Cube 智能魔方')?.id).toBe('smart-cube');
    expect(attributeForTag('智能魔方')?.id).toBe('smart-cube');
    expect(attributeForTag('智能')?.id).toBe('smart-cube');

    expect(attributeForTag('Mobile App 手机app')?.id).toBe('mobile-app');
    expect(attributeForTag('Android')?.id).toBe('mobile-app');
    expect(attributeForTag('iOS')?.id).toBe('mobile-app');

    expect(subcategoryForTag('Statistics 统计')?.id).toBe('stats');
    expect(subcategoryForTag('统计')?.id).toBe('stats');
    expect(subcategoryForTag('Timer 计时器')?.id).toBe('timer');
    expect(subcategoryForTag('计时器')?.id).toBe('timer');
    expect(subcategoryForTag('PB Sheet PB表')?.id).toBe('pb-sheet');
  });

  it('routes big-cube, non-wca, and hypercube into extra puzzle event filters', () => {
    expect(extraPuzzleForTag('Big Cube 高阶')?.id).toBe('big-cube');
    expect(extraPuzzleForTag('Non-WCA 异形')?.id).toBe('non-wca');
    expect(extraPuzzleForTag('Hypercube 高维')?.id).toBe('hypercube');
  });

  it('classifies sites into Level-1 categories with group fallback when functional tags are absent', () => {
    const timerSite = makeSite({ group: 'timer', tags: ['Timer 计时器', 'Open Source 开源'] });
    expect(siteMatchesCategory(timerSite, 'timing')).toBe(true);
    expect(siteMatchesSubcategories(timerSite, new Set(['timer']))).toBe(true);
    expect(siteMatchesAttributes(timerSite, new Set(['open-source']))).toBe(true);

    const untaggedAlg = makeSite({ group: 'algorithms', tags: ['SQ1'] });
    expect([...siteCategoryIds(untaggedAlg)]).toEqual(['algorithms']);

    const smartCubeTimer = makeSite({ group: 'timer', tags: ['智能魔方'] });
    expect([...siteCategoryIds(smartCubeTimer)]).toEqual(['timing']);
  });

  it('deduplicates formatted inline tags that map to the same canonical display label', () => {
    const formatted = formatSiteInlineTags(
      ['Smart Cube 智能魔方', '智能', 'PB Sheet PB表', 'Timer 计时器', '计时器'],
      'zh',
    );
    expect(formatted.map((t) => t.label)).toEqual(['智能魔方', 'PB 表', '计时器']);
  });

  it('keeps Level-1 categories concise (6 core categories)', () => {
    expect(SITE_CATEGORIES).toHaveLength(6);
  });
});
