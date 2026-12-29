// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PersonDetail from '@/app/[lang]/wca/persons/[wcaId]/PersonDetailClient';

const api = vi.hoisted(() => ({
  profile: vi.fn(), results: vi.fn(), comps: vi.fn(), recons: vi.fn(), achievements: vi.fn(), panel: vi.fn(),
}));
vi.mock('next/navigation', () => ({ usePathname: () => location.pathname }));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: () => {} }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/lib/wca-person-api', () => ({
  fetchWcaPerson: api.profile, fetchWcaPersonResults: api.results, fetchWcaPersonCompetitions: api.comps,
  fetchWcaPersonFormer: async () => [], fetchWcaPersonAvatar: async () => ({}),
  fetchWcaPersonLiveResults: async () => ({ results: [], comps: [] }),
  fetchWcaPersonChampionshipPodiums: async () => [],
}));
vi.mock('@/lib/country-flags', () => ({ loadFlagData: async () => 0 }));
vi.mock('@/lib/recon-api', () => ({ listPersonRecons: api.recons }));
vi.mock('@/lib/person-achievements', async (original) => ({
  ...await original<typeof import('@/lib/person-achievements')>(),
  fetchFemalePersonRecords: async () => ({
    rows: [{ e: '333', t: 's', c: 'Test2025', v: 455, l: 'FWR', d: '2025-01-01' }], nationalComplete: true,
  }),
}));
vi.mock('@/lib/competition-group-awards', () => ({ useGroupAwards: () => ({}) }));
vi.mock('@/components/AppLink', () => ({ default: ({ children }: {children: ReactNode}) => children }));
vi.mock('@/components/persons/sections/PersonAchievements', () => ({ default: (props: unknown) => { api.achievements(props); return null; } }));
vi.mock('@/components/persons/sections/PersonHero', () => ({ default: () => null }));
vi.mock('@/components/persons/sections/PersonUpcomingComps', () => ({ default: () => null }));
vi.mock('@/components/persons/sections/PersonPRTable', () => ({ default: () => null }));
vi.mock('@/components/persons/sections/PersonPbTable', () => ({ default: () => null }));
vi.mock('@/components/persons/sections/PersonStudents', () => ({ default: () => null }));
vi.mock('@/components/persons/sections/PersonBestCombos', () => ({ default: () => null }));
vi.mock('@/components/persons/sections/PersonResultChanges', () => ({ default: () => null }));
vi.mock('@/components/persons/ProfileTabs', () => ({ ProfileTabs: () => null }));
vi.mock('@/components/persons/sections/timing-review/PrivateReviews', () => ({ default: ({ children }: {children: ReactNode}) => children }));
vi.mock('@/components/persons/sections/results/ResultsTab', () => ({
  default: (props: unknown) => { api.panel(props); return 'History'; },
}));

const id = '2020TEST01';
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  history.replaceState({}, '', '/wca/persons/' + id.toLowerCase());
  host = document.createElement('div');
  root = createRoot(host);
  api.profile.mockResolvedValue({ person: { wca_id: id, gender: 'f', name: 'Tester', country_iso2: 'CN' } });
  api.results.mockResolvedValue([]);
  api.comps.mockResolvedValue([]);
  api.recons.mockResolvedValue([
    { id: 22, personId: id, official: 'wca', compWcaId: 'Test2025', event: '3x3', round: 'f', solveNum: 1 },
    { id: 23, personId: id, official: 'non_wca', recordType: 'timing', pickupTime: 0.234, event: '3x3', value: '6.44' },
  ]);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
async function render(searchParams = '') {
  await act(async () => root.render(createElement(NuqsTestingAdapter, { searchParams, children: createElement(PersonDetail) })));
}

it('matches female records, attempt links and achievement counts for lowercase URLs', async () => {
  await render();
  for (const request of [api.profile, api.results, api.comps, api.recons]) expect(request.mock.calls[0][0]).toBe(id);
  const panel = api.panel.mock.calls.at(-1)![0];
  expect(panel.femaleRecordLookup.get('Test2025:333:s:455')).toBe('FWR');
  expect(panel.reconLookup.get('Test2025|333|f|1')?.id).toBe(22);
  expect(api.achievements.mock.calls.at(-1)![0].credits).toMatchObject({ id, solver: 1 });
});
it('shows unofficial times for lowercase URLs', async () => {
  await render('?records=non_wca');
  expect(host.textContent).toContain('0.234s');
});
it.each(['results', 'comps'] as const)('retries a failed %s request without resetting the other one', async failed => {
  api[failed].mockRejectedValueOnce(new Error('offline'));
  await render();
  const button = host.querySelector<HTMLButtonElement>('[role=alert] button');
  expect(button?.textContent).toBe('Retry');
  await act(async () => button!.click());
  expect(host.textContent).toContain('History');
  expect(api[failed]).toHaveBeenCalledTimes(2);
  expect(api[failed === 'results' ? 'comps' : 'results']).toHaveBeenCalledTimes(1);
  expect(api.profile).toHaveBeenCalledTimes(1);
});
