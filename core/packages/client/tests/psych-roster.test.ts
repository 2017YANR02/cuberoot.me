import { expect, it, vi } from 'vitest';
import { buildPsychRoster, sumPsychRanks } from '@/app/[lang]/wca/comp/[slug]/psych-roster';
import { computePsychTieRanks } from '@/app/[lang]/wca/comp/[slug]/comp-ranking';

it('merges registrations and live results without penalizing entrants who have yet to compete', () => {
  const { entrants, userEvents } = buildPsychRoster({
    users: {
      1: { number: 1, eventIds: ['333'] },
      2: { number: 2, eventIds: ['333', '222'] },
      3: { number: 3 },
    },
    events: [{ i: '333', rs: [{ i: '1' }, { i: 'f' }] }, { i: '222', rs: [{ i: 'f' }] }],
    resultsByRound: { '333:1': [{ n: 1 }, { n: 3 }], '333:f': [{ n: 3 }] },
  });
  expect(userEvents.get(2)).toEqual(['333', '222']);
  expect(userEvents.get(3)).toEqual(['333']);
  expect(entrants.get('333')).toEqual(new Set([1, 2, 3]));
  const ranks = [...entrants.values()].map(numbers =>
    computePsychTieRanks([...numbers].map(n => ({ n, average: n * 100 })), false));
  expect(sumPsychRanks(2, ranks)).toMatchObject({ done: 2, total: 3 });
  expect(sumPsychRanks(3, ranks)).toMatchObject({ done: 1, total: 5 });
});

it('fetches just the selected team in sequence, using server pagination and stopping on cancellation', async () => {
  const { fetchTeamMemberIds } = await import('@/lib/wca-teams-api');
  const calls: string[] = [];
  const controller = new AbortController();
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input, 'https://example.test');
    const page = Number(url.searchParams.get('page'));
    calls.push(url.pathname + '?' + url.searchParams.get('team') + '/' + page);
    return Response.json({ team: '7', page, size: 1, total: 2, rows: [{ wcaId: '2025TEST0' + page }] });
  });
  vi.stubGlobal('fetch', fetch);
  try {
    expect([...await fetchTeamMemberIds('7', controller.signal)]).toEqual(['2025TEST01', '2025TEST02']);
    expect(calls).toEqual(['/v1/wca/persons-directory?7/1', '/v1/wca/persons-directory?7/2']);
    controller.abort();
    await expect(fetchTeamMemberIds('7', controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});
