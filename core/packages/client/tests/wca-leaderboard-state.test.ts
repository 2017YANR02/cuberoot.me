// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Kinch from '@/app/[lang]/wca/kinch/page';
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
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/WcaPersonPicker', () => ({ WcaPersonPicker: ({ value }: { value: { name: string } | null }) => value?.name }));
vi.mock('@/components/WcaSelfLookupButton', () => ({ default: () => null }));
vi.mock('@/components/WcaPersonIdentity', () => ({ WcaPersonIdentity: () => null }));
vi.mock('@/components/PersonLink', () => ({ default: ({ wcaId, name }: { wcaId: string; name?: string }) => createElement('a', { 'data-person': wcaId }, name ?? wcaId) }));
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

it.each([Kinch, AllEvents])('clears %s on query changes and ignores late responses after a 404', async Page => {
  const person = { name: 'Previous', iso2: 'JP', wcaId: '2017TEST01', rank: 1 };
  const payload = Page === Kinch ? { person, score: 72, rank: 1, events: [] } : { rows: [person], total: 1 };
  let complete!: (response: Response) => void;
  const pending = new Promise<Response>(resolve => { complete = resolve; });
  vi.stubGlobal('fetch', vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(payload))
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce(new Response(null, { status: 404 })));
  const render = async (country: string, wcaId: string) => {
    query.current = { country, wcaId };
    await act(async () => root.render(createElement(Page)));
  };
  await render('JP', person.wcaId);
  expect(host.textContent).toContain('Previous');
  await render('IT', '2017TEST02');
  expect(host.textContent).not.toContain('Previous');
  expect(host.querySelector('.kinch-summary, tbody')).toBeNull();
  await render('FR', '2017TEST03');
  await act(async () => complete(Response.json(payload)));
  expect(host.querySelector('.wse-state-error')).not.toBeNull();
  expect(host.querySelector('.kinch-summary, tbody')).toBeNull();
  expect(host.textContent).not.toContain('Previous');
});

it('retries a failed ranking request with the same filters without reloading the page', async () => {
  query.current = { event: '444bf', country: 'JP', page: '2' };
  const request = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ total: 0, rows: [] }));
  vi.stubGlobal('fetch', request);
  await act(async () => root.render(createElement(SuccessRate)));
  const button = host.querySelector<HTMLButtonElement>('[role="alert"] button');
  expect(button?.textContent).toBe('Retry');
  await act(async () => button!.click());
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toEqual(request.mock.calls[0][0]);
  expect(host.querySelector('[role="alert"]')).toBeNull();
  expect(host.querySelector('tbody')).not.toBeNull();
});

it('retries the same Kinch region and keeps the profile reachable from both views', async () => {
  const wcaId = '2017TEST01';
  const person = { wcaId, name: 'Example', iso2: 'JP', rank: 1, score: 88 };
  query.current = { country: 'JP' };
  const request = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ total: 1, rows: [person] }))
    .mockResolvedValueOnce(Response.json({ person, score: 88, rank: 1, events: [] }));
  vi.stubGlobal('fetch', request);
  await act(async () => root.render(createElement(Kinch)));
  await act(async () => host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(request.mock.calls[1][0]).toEqual(request.mock.calls[0][0]);
  expect(host.querySelector('tbody [data-person]')?.textContent).toBe(wcaId);
  query.current = { country: 'JP', wcaId };
  await act(async () => root.render(createElement(Kinch)));
  expect(host.querySelector('.kinch-summary [data-person]')?.getAttribute('data-person')).toBe(wcaId);
});
