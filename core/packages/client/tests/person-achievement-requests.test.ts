// @vitest-environment jsdom
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import PersonAchievements from '@/components/persons/sections/PersonAchievements';
import type { WcaResultRow } from '@/lib/wca-person-api';

const members = vi.hoisted(() => vi.fn(async () => []));
vi.mock('@/lib/membership-api', () => ({ listPublicMembers: members, publicMemberBadgeKind: () => null }));
vi.mock('@/lib/wca-person-api', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/wca-person-api')>(), fetchWcaPersonChampionshipPodiums: async () => [] }));
vi.mock('@/lib/person-achievements', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/person-achievements')>(), fetchExplorerAchievements: async () => [],
}));
vi.mock('@/components/persons/sections/AchievementBadge', () => ({ AchievementBadge: ({ kind }: { kind: string }) => kind }));
vi.mock('next/navigation', () => ({ useParams: () => ({ lang: 'en' }), usePathname: () => '/wca/persons' }));

it('skips ordinary profiles, shares concurrent and cached Grand Slam data and leaves the member list alone on tab switches', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const request = vi.fn().mockResolvedValue(Response.json({ rows: [{ wcaId: 'B', eventId: '333', isOnlyFirst: true }] }));
  vi.stubGlobal('fetch', request);
  const host = document.createElement('div');
  const root = createRoot(host);
  const person = (wcaId: string, record: string) => createElement(PersonAchievements, {
    key: wcaId, wcaId, isZh: false, records: {}, comps: [],
    results: [{ event_id: '333', competition_id: 'Example', best: 1000, attempts: [1000], regional_single_record: record } as WcaResultRow],
  });
  try {
    await act(async () => root.render(person('A', 'NR')));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(members).toHaveBeenCalledTimes(1);
    expect(request).not.toHaveBeenCalled();
    await act(async () => root.render(createElement(Fragment, null, person('B', 'WR'), person('C', 'WR'))));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toContain('/wca/grand-slam');
    expect(host.textContent).toMatch(/gold/i);
    await act(async () => root.render(person('D', 'WR')));
    expect(request).toHaveBeenCalledTimes(1);
    expect(host.textContent).not.toMatch(/gold/i);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
