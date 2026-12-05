import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/wca-events', () => ({ eventDisplayName: (id: string) => id }));
import { contestEventName } from '@/app/[lang]/contests/catalog';
import { personalBests } from '@/app/[lang]/contests/personal-bests';
import { contestsHref } from '@/lib/contests-api';

describe('Contests display contracts', () => {
  it('preserves external IDs when translating uncommon event names', () => {
    const event = { eventId: '101010bf', name: '10x10x10 Blindfolded', format: 'time' as const, category: { categoryId: 'extreme-bld', name: 'Extreme BLD', videoBased: true } };
    expect(contestEventName(event, true)).toBe('10阶盲拧');
    expect(contestEventName(event, false)).toBe('10x10x10 Blindfolded');
    expect(event.eventId).toBe('101010bf');
  });
  it('links by stable person identity and retains China filters', () => {
    expect(contestsHref({ view: 'person', id: '2017BRYA06' })).toBe('/contests/persons/2017BRYA06');
    expect(contestsHref({ view: 'person', id: 32, section: 'records', event: 'fto' })).toBe('/contests/persons/32?section=records&event=fto');
    expect(contestsHref({ view: 'rankings', event: '333_mirror_blocks', region: 'CN' })).toBe('/contests?view=rankings&event=333_mirror_blocks&region=CN');
  });
});

it('selects single and standard-format average independently and keeps the first tied result', () => {
  const event = { eventId: 'fto', name: 'FTO', format: 'time', defaultRoundFormat: 'a',
    category: { categoryId: 'main', name: 'Main', videoBased: false } } as const;
  const average = { eventId: 'fto', date: '2026-03-01', best: 800, average: 900, attemptsText: Array(5).fill('9.00') };
  const single = { ...average, date: '2025-01-01', best: 700, average: 750, attemptsText: Array(3).fill('7.50') };
  const [best] = personalBests([event], [{ ...single, date: '2026-02-01' }, single, average, { ...average, best: -1, average: -1 }]);
  expect(best.single).toBe(single);
  expect(best.average).toBe(average);
});
