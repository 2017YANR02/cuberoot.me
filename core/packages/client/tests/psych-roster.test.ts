import { expect, it } from 'vitest';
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
