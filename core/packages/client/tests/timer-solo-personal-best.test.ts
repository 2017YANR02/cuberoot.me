import { expect, it } from 'vitest';
import { averageOfN, bestAverageOfN, bestSingle, type Solve } from '@cuberoot/shared/timer';
import { appendWithPersonalBests, soloPersonalBests } from '@/app/[lang]/timer/_shell/soloPersonalBest';

function solve(timeMs: number, penalty: Solve['penalty'] = 'ok'): Solve {
  return { event: '333', timeMs, penalty, id: String(timeMs), ts: 1, scramble: '' };
}

it('matches the full history after appends, DNFs, ties, penalty edits and deletions', () => {
  let history: Solve[] = [];
  for (let i = 0; i < 44; i++) {
    if (i === 20) history = history.map((s, j) => j % 3 ? s : { ...s, penalty: '+2' });
    if (i === 31) history = history.slice(8);
    const last = solve(10000 - Math.floor(i / 3) * 50, i % 9 === 0 ? 'DNF' : 'ok');
    const expected = [...history, last];
    const record = (list: Solve[]) => [bestSingle(list), bestAverageOfN(list, 5), bestAverageOfN(list, 12)]
      .map(x => x ?? Infinity);
    const prev = record(history), next = record(expected);
    const result = appendWithPersonalBests(history, last);
    expect(result.improved).toBe(next.some((v, j) => v < prev[j]));
    expect(soloPersonalBests(result.after)).toMatchObject({ single: next[0], ao5: next[1], ao12: next[2] });
    history = result.after;
  }
});

it('ranks multi-blind by points even when a better attempt is slower', () => {
  const multi = (solved: number, attempted: number, ms: number): Solve => ({
    ...solve(ms), event: '333mbld', mbld: { solved, attempted },
  });
  const first = appendWithPersonalBests([multi(5, 6, 300000)], multi(11, 13, 600000));
  expect(first.improved).toBe(true);
  expect(appendWithPersonalBests(first.after, multi(5, 6, 100000)).improved).toBe(false);
});

it('reads only the new tail windows after loading 5,000 results', () => {
  let reads = 0;
  const history = Array.from({ length: 5000 }, (_, i) => ({
    ...solve(i), get timeMs() { reads++; return 8000 + i; },
  }));
  soloPersonalBests(history);
  reads = 0;
  const once = appendWithPersonalBests(history, solve(14000));
  const twice = appendWithPersonalBests(once.after, solve(15000));
  expect(reads).toBeLessThan(40);
  expect(averageOfN(twice.after, 12)).toBeGreaterThan(12000);
});
