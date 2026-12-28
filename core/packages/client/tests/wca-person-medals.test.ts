import { expect, it } from 'vitest';
import { countPodiumByEvent } from '@/components/persons/logic/podium';
import { buildMilestones } from '@/components/persons/logic/milestones';
import type { WcaPersonProfile, WcaResultRow } from '@/lib/wca-person-api';

it('keeps failed and B finals out of the PR table and first-medal timeline', () => {
  const round = (competition_id: string, round_type_id: string, best: number, pos = 1): WcaResultRow => ({
    competition_id, round_type_id, best, pos, event_id: '333', format_id: 'a', average: -1, attempts: [],
  });
  const results = [
    round('BFinal', 'b', 870), round('DNF', 'f', -1), round('DNS', 'c', -2),
    { ...round('Dual', 'f', 900), dual_round_pos: 4 },
    round('Gold', 'c', 800), round('Bronze', 'f', 900, 3), round('GoldAgain', 'f', 780),
  ];
  const comps = results.map(({ competition_id: id }, i) => ({
    id, name: id, city: '', country_iso2: 'CN', start_date: '2026-01-0' + (i + 1), end_date: '2026-01-0' + (i + 1),
  }));
  expect(countPodiumByEvent(results).get('333')).toEqual({ gold: 2, silver: 0, bronze: 1 });
  const milestones = buildMilestones({} as WcaPersonProfile, results, comps, {
    improvementThreshold: 0.33, eventZh: {}, eventEn: {}, compName: id => id,
  });
  expect(milestones.filter(m => m.type === 'first_podium').map(m => m.date).sort())
    .toEqual(['2026-01-05', '2026-01-06']);
});
