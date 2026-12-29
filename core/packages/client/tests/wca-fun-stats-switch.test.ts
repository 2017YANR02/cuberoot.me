// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { expect, it, vi } from 'vitest';
import FunStatsPage from '@/app/[lang]/wca/fun-stats/page';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: ({ en }: { en: string }) => en }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/PersonLink', () => ({ default: () => null }));
vi.mock('@/components/RegionPicker', () => ({ RegionPicker: () => null }));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/wca-stats/useCountries', () => ({ useCountries: () => [] }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => undefined }));
vi.mock('@/lib/wca-annual-options', () => ({ loadAnnualParticipationOptions: async () => ({ years: [] }) }));

it('never renders medal rows as annual solves while switching boards, even if the new query fails', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  let rejectAnnual!: (reason: Error) => void;
  const annual = new Promise<Response>((_, reject) => { rejectAnnual = reject; });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.includes('most-solves-person-year') ? annual :
    Response.json({ rows: [{ rank: 1, wcaId: 'a', gold: 22, silver: 1, bronze: 1, sum: 24 }] })));
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, { hasMemory: true, children: createElement(FunStatsPage) })));
    expect(host.querySelector('tbody')?.textContent).toContain('22');
    const nav = host.querySelector<HTMLSelectElement>('.fun-stats-mobile-nav')!;
    await act(async () => {
      nav.value = 'most-solves-person-year';
      nav.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(host.querySelector('tbody')).toBeNull();
    await act(async () => rejectAnnual(new Error('offline')));
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Could not load data');
    expect(host.querySelector('tbody')).toBeNull();
    expect(host.querySelector('.content-skeleton')).toBeNull();
    const failedPath = vi.mocked(fetch).mock.lastCall?.[0];
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ rows: [], total: 0 }));
    await act(async () => host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
    expect(vi.mocked(fetch).mock.lastCall?.[0]).toBe(failedPath);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('.fun-stats-empty')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
