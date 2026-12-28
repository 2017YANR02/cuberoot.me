// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import SuccessRate from '@/app/[lang]/wca/success-rate/page';
import AllEvents from '@/app/[lang]/wca/all-events-done/page';

const query = vi.hoisted(() => ({ current: {} as Record<string, string> }));
vi.mock('nuqs', () => ({ parseAsString: {}, useQueryStates: () => [query.current, vi.fn()] }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: (pair: { en: string }) => pair.en, useLang: () => 'en' }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: vi.fn() }));
vi.mock('@/components/wca-stats/WcaStatsPageHeader', () => ({ WcaStatsPageHeader: () => null }));
vi.mock('@/components/wca-stats/Paginator', () => ({ default: () => null }));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/wca-stats/RegionCountrySelect', () => ({ default: () => null }));
vi.mock('@/components/wca-stats/useCountries', () => ({ useCountries: () => [] }));
vi.mock('@/components/wca-stats/WcaStatsTable', () => ({
  WcaStatsTable: ({ children }: { children: ReactNode }) => createElement('table', {}, children),
  WcaStatsTableSection: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/components/PersonLink', () => ({ default: ({ name }: { name: string }) => name }));
vi.mock('@/components/Flag', () => ({ Flag: () => null }));
vi.mock('@/components/ContentSkeleton', () => ({ ContentSkeleton: () => null }));
vi.mock('@/components/CompCell/CompCell', () => ({ CompCell: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  root = createRoot(host);
  query.current = {};
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it.each([SuccessRate, AllEvents])('renders cross-page ties from %s, independent of the row offset', async Page => {
  query.current = { page: '2', size: '50' };
  const rows = [49, 49, 53].map((rank, i) => ({ rank, wcaId: 'id' + i, name: 'Person' + i, percentage: i < 2 ? 80 : 50, daysToComplete: i < 2 ? 10 : 20 }));
  vi.stubGlobal('fetch', async () => Response.json({ total: 53, rows }));
  await act(async () => root.render(createElement(Page)));
  expect(Array.from(host.querySelectorAll('tbody .wse-rank-col'), cell => cell.textContent)).toEqual(['49', '49', '53']);
});
