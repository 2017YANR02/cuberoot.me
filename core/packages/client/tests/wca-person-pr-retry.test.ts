// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WcaPersonProfile } from '@/lib/wca-person-api';

const mocks = vi.hoisted(() => ({
  fetchPersonBestRanks: vi.fn(),
  fetchPlayerBest: vi.fn(),
  fetchPersonSor: vi.fn(),
  fetchPersonSubset: vi.fn(),
}));

vi.mock('@/lib/wca-person-api', () => ({
  fetchPersonBestRanks: mocks.fetchPersonBestRanks,
  fetchPlayerBest: mocks.fetchPlayerBest,
  fetchPersonSor: mocks.fetchPersonSor,
  fetchPersonSubset: mocks.fetchPersonSubset,
}));
vi.mock('@/components/WcaTeacherCell', () => ({
  WcaTeacherCell: () => createElement('span'),
  WcaTeacherColumnHeader: () => createElement('th'),
  useWcaTeachers: () => ({ ready: true, failed: false, isAdmin: false, teachers: [], assignments: [], retry: vi.fn(), save: vi.fn() }),
}));
vi.mock('@/components/WcaRelationColumnHeader', () => ({
  useTeacherTableFilter: () => ({
    filter: { value: '', onChange: vi.fn(), items: [] },
    matches: () => true,
  }),
}));
vi.mock('@/components/EventIcon/EventIcon', () => ({
  EventIcon: ({ event }: { event: string }) => createElement('span', { 'data-event': event }),
}));
vi.mock('@/components/ClearButton', () => ({
  ClearButton: () => createElement('button', { type: 'button' }, 'x'),
}));
vi.mock('@/components/UnofficialMark', () => ({
  UnofficialMark: () => createElement('span'),
}));
vi.mock('@/components/LoadingIndicator', () => ({
  LoadingIndicator: ({ children }: { children?: unknown }) => createElement('span', {}, String(children ?? '')),
}));
vi.mock('@/i18n/tr', () => ({
  useLang: () => 'en',
  tr: (text: { en: string }) => text.en,
}));

import PersonPRTable from '@/components/persons/sections/PersonPRTable';

const rankingControls = { onInclCancelledChange: vi.fn(), onModeChange: vi.fn() };

const PROFILE: WcaPersonProfile = {
  person: {
    id: '2017TEST01',
    wca_id: '2017TEST01',
    name: 'Test Cuber',
    country_iso2: 'CN',
    gender: 'm',
    url: 'https://www.worldcubeassociation.org/persons/2017TEST01',
  },
  competition_count: 10,
  personal_records: {
    '333': {
      single: { event_id: '333', best: 650, world_rank: 500, continent_rank: 100, country_rank: 50 },
      average: { event_id: '333', best: 750, world_rank: 400, continent_rank: 80, country_rank: 40 },
    },
  },
  medals: { gold: 1, silver: 0, bronze: 0, total: 1 },
  records: { world: 0, continental: 0, national: 0, total: 0 },
};

beforeEach(() => {
  mocks.fetchPersonBestRanks.mockReset();
  mocks.fetchPlayerBest.mockReset().mockResolvedValue(null);
  mocks.fetchPersonSor.mockReset().mockResolvedValue(null);
  mocks.fetchPersonSubset.mockReset().mockResolvedValue(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PersonPRTable historical ranks error guard', () => {
  it('fetches once on failure without looping infinitely and retries cleanly when clicking Retry', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    mocks.fetchPersonBestRanks
      .mockRejectedValueOnce(new Error('HTTP 503'))
      .mockResolvedValueOnce({
        wcaId: '2017TEST01',
        events: {
          '333': {
            single: {
              world: { rank: 120, date: '2024-01-01', value: 650 },
              continent: { rank: 30, date: '2024-01-01', value: 650 },
              country: { rank: 10, date: '2024-01-01', value: 650 },
            },
          },
        },
      });

    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(PersonPRTable, {
          profile: PROFILE,
          results: [],
          isZh: false,
          inclCancelled: false,
          ...rankingControls,
          mode: 'historical',
        }));
      });
      // Drain several microtask/macrotask cycles to verify no infinite retry loop occurs.
      for (let i = 0; i < 5; i++) {
        await act(async () => {
          await new Promise(resolve => setTimeout(resolve, 10));
        });
      }

      expect(mocks.fetchPersonBestRanks).toHaveBeenCalledTimes(1);
      const alert = host.querySelector('[role="alert"]');
      expect(alert).not.toBeNull();
      const retryBtn = host.querySelector<HTMLButtonElement>('.wp-retry-btn');
      expect(retryBtn).not.toBeNull();

      await act(async () => {
        retryBtn!.click();
      });
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      expect(mocks.fetchPersonBestRanks).toHaveBeenCalledTimes(2);
      expect(host.querySelector('[role="alert"]')).toBeNull();
      expect(host.textContent).toContain('120');
    } finally {
      await act(async () => root.unmount());
      host.remove();
    }
  });
});

it('shows unofficial Mo3 only for the event with three completed attempts', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const profile = { ...PROFILE, personal_records: { '333mbf': {}, '333mbo': {} } };
  const round = (event_id: string, best: number, attempts = [best, best, best]) => ({
    event_id, best, attempts, average: 0, competition_id: 'Test', round_type_id: 'f', pos: 1, format_id: '3',
  });
  const average = (id: string) => host.querySelector(`[data-event="${id}"]`)?.closest('tr')?.querySelectorAll('.wp-cell-result')[1].textContent;
  const render = async (legacy: number[]) => act(async () => {
    root.render(createElement(PersonPRTable, { profile, ...rankingControls, mode: 'pr', inclCancelled: true, isZh: false,
      results: [round('333mbf', 890300000), round('333mbo', 970100000, legacy)] }));
  });
  try {
    await render([970100000]);
    expect(average('333mbf')).toContain('10/10');
    expect(average('333mbo')).toBe('—');
    await render([970100000, 970100000, 970100000]);
    expect(average('333mbo')).toContain('2/2');
    expect(average('333mbf')).toContain('10/10');
  } finally {
    await act(async () => root.unmount());
  }
});

it('stops both subset requests and the progress clock on timeout, then recovers on selection change', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  mocks.fetchPersonSor.mockResolvedValue({ single: {} });
  mocks.fetchPlayerBest.mockResolvedValue({ best: { single: { combos: [['333', '222']] } } });
  mocks.fetchPersonSubset.mockImplementation(() => new Promise(() => {}));
  try {
    await act(async () => root.render(createElement(PersonPRTable, { profile: PROFILE, ...rankingControls, mode: 'pr', inclCancelled: false, isZh: false, results: [] })));
    await act(async () => vi.advanceTimersByTimeAsync(20449).then(() => {}));
    expect(host.querySelector('.wp-sor-custom-progress')).toBeTruthy();
    await act(async () => vi.advanceTimersByTimeAsync(1).then(() => {}));
    expect(mocks.fetchPersonSubset).toHaveBeenCalledTimes(2);
    for (const call of mocks.fetchPersonSubset.mock.calls) expect(call[3].aborted).toBe(true);
    expect(host.querySelector('.wp-sor-custom-progress')).toBeNull();
    expect(host.textContent).toContain('timed out');
    await act(async () => host.querySelector<HTMLTableRowElement>('.wp-row-selectable')!.click());
    expect(host.textContent).not.toContain('timed out');
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
  }
});

it.each(['HTTP 500', 'offline'])('retries the same selection after a subset request fails (%s)', async message => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  mocks.fetchPersonSor.mockResolvedValue({ single: {} });
  mocks.fetchPlayerBest.mockResolvedValue({ best: { single: { combos: [['333', '222']] } } });
  mocks.fetchPersonSubset.mockRejectedValueOnce(new Error(message))
    .mockResolvedValue({ sowr: { total: 123, rank: 456 } });
  try {
    await act(async () => root.render(createElement(PersonPRTable, { profile: PROFILE, ...rankingControls, mode: 'pr', inclCancelled: false, isZh: false, results: [] })));
    await act(async () => { await vi.advanceTimersByTimeAsync(450); });
    expect(host.querySelector('[role=alert]')?.textContent).toContain('Failed to load custom ranking');
    expect(host.querySelector('.wp-sor-custom-progress')).toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('.wp-sor-custom .wp-retry-btn')!.click());
    await act(async () => { await vi.advanceTimersByTimeAsync(450); });
    expect(mocks.fetchPersonSubset.mock.calls.map(call => call.slice(0, 3)).slice(2)).toEqual(
      mocks.fetchPersonSubset.mock.calls.slice(0, 2).map(call => call.slice(0, 3)));
    expect(host.querySelector('[role=alert]')).toBeNull();
    expect(host.querySelector('.wp-sor-custom')?.textContent).toContain('123');
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
  }
});
