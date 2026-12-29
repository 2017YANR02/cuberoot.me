// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import Prediction333View from '@/app/[lang]/wca/prediction/_components/Prediction333View';
import MedalRankings from '@/app/[lang]/wca/results/_components/MedalRankings';

const push = vi.fn();
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ push }) }));
vi.mock('next/navigation', () => ({ usePathname: () => location.pathname }));
vi.mock('@/i18n/tr', () => ({
  useLang: () => location.pathname.startsWith('/zh/') ? 'zh' : 'en',
  tr: ({ en }: { en: string }) => en, T: () => null,
}));
vi.mock('@/components/LangToggle', () => ({ default: () => null }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/LiquidGlassChips', () => ({ default: () => null }));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/wca-stats/RegionCountrySelect', () => ({ default: () => null }));
vi.mock('@/components/WcaPersonIdentity', () => ({ WcaPersonIdentity: () => null }));

it.each(['', '/zh', '/en'])('keeps %j on medal bars and prediction keyboard navigation', async prefix => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const profile = '2017YANR02';
  const path = prefix + '/wca/prediction/333/';
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('fetch', async () => Response.json({
    total: 1, medal: 'gold',
    rows: [{ rank: 1, wcaId: profile, name: 'A', gold: 2, silver: 0, bronze: 0, sum: 2 }],
  }));
  try {
    history.replaceState(null, '', prefix + '/wca/results');
    await act(async () => root.render(createElement(MedalRankings, {
      medal: 'gold', country: '', countries: [], eventId: '', page: 1, size: 50,
      leadingControls: null, teamFilter: '', teamControl: null, isZh: prefix === '/zh',
      onCountryChange: vi.fn(), onEventChange: vi.fn(), onMedalChange: vi.fn(),
      onSizeChange: vi.fn(), onPageChange: vi.fn(),
    })));
    expect(host.querySelector('.t10h-bar')?.getAttribute('href')).toBe(prefix + '/wca/persons/' + profile);
    history.replaceState(null, '', path + 'history?view=full');
    await act(async () => root.render(createElement(Prediction333View, { sectionId: 'history' })));
    for (const [key, section] of [['ArrowLeft', 'tldr'], ['ArrowRight', 'reconstructions']]) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      expect(push).toHaveBeenLastCalledWith(path + section + '?view=full');
    }
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
    history.replaceState(null, '', '/');
  }
});

it('avoids legacy language redirects on WCA links localized by AppLink', () => {
  for (const file of ['components/wca-stats/WcaStatsPageHeader.tsx', 'components/persons/sections/LitCitiesTab.tsx',
    'app/[lang]/wca/comp/[slug]/CompDetailPage.tsx', 'components/persons/sections/results/AttemptsList.tsx']) {
    expect(readFileSync(file, 'utf8'), file).not.toMatch(/[?&]lang=/);
  }
});
