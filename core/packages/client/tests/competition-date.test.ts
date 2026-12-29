import { expect, it } from 'vitest';
import { competitionDateIso, competitionDateMs } from '@/lib/competition-date';

it('interprets settlement and schedule inputs with or without seconds in Beijing time', () => {
  expect(competitionDateIso('2026-12-01T00:01')).toBe('2026-11-30T16:01:00.000Z');
  expect(competitionDateIso('2026-12-01T00:01:23')).toBe('2026-11-30T16:01:23.000Z');
  expect(competitionDateIso('2026-12-01T00:01:23.49')).toBe('2026-11-30T16:01:23.490Z');
  expect(competitionDateMs('2026-12-01T00:01')).toBe(competitionDateMs('2026-12-01T00:01:00'));
});

it.each(['', '2026-02-30T00:01', '2026-12-01T24:00', '2026-12-01T00:01:60', '2026-12-01T00:01Z'])('rejects invalid local timestamp %s', input => {
  expect(competitionDateMs(input)).toBeNaN();
});
