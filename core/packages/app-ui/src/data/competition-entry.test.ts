import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  competitionEntry,
  competitionEntryId,
  isSameCompetitionDocument,
  resolveCompetitionEntryPath,
  scheduledEntry,
} from './competition-entry';

const now = Date.parse('2026-12-19T17:00:00Z'); // Sunday in China
const event = (id: string, start_date: string, end_date = start_date) => ({ id, start_date, end_date, country: 'CN' });
const previous = event('Previous', '2026-12-06');
const current = event('Current', '2026-12-20');
const next = event('Next', '2026-12-27');

it('opens a registered competition two days before start on its schedule, preferring an ongoing event', () => {
  const soon = event('Soon', '2026-12-22'); // 2 days after 2026-12-20 in China
  const later = event('Later', '2026-12-23'); // 3 days away
  expect(competitionEntry(now, [previous], ['Soon'], [soon])).toEqual({
    path: '/wca/comp/Soon?view=schedule', currentId: 'Soon', fallbackView: 'schedule',
  });
  expect(competitionEntry(now, [previous], ['Later'], [later]).path).toBe('/wca/comp/Previous?view=podium');
  expect(competitionEntry(now, [previous], ['Current', 'Soon'], [current, soon]).path).toBe('/wca/comp/Current?view=result');
  const weekend = event('Weekend', '2026-12-19', '2026-12-20');
  expect(competitionEntry(now, [previous], ['Current'], [next, current]).path).toBe('/wca/comp/Current?view=result');
  expect(competitionEntry(now, [event('Weekend', '2026-12-19')], ['Current'], [current, weekend]).path)
    .toBe('/wca/comp/Weekend?view=result');
});

it('uses the most recent participation before a future registration and ignores stale registrations', () => {
  const live = event('Live', '2026-12-14');
  expect(competitionEntry(now, [live, previous], ['Next', 'Missed'], [current, next, event('Missed', '2026-12-16')]).path)
    .toBe('/wca/comp/Live?view=podium');
});

it('opens the nearest registration for a newcomer, otherwise the competition center', () => {
  const later = event('Later', '2027-01-10');
  expect(competitionEntry(now, [], ['Later', 'Next'], [later, next, current]).path).toBe('/wca/comp/Next');
  expect(competitionEntry(now, [], ['Current'], [{ ...current, cancelled_at: '2026-12-10' }]).path).toBe('/wca/comp');
  expect(competitionEntry(now, [], [], [current]).path).toBe('/wca/comp');
});

const slot = (activityCode: string, start: string, end: string) => ({
  activityCode, startTime: '2026-12-20T' + start + ':00Z', endTime: '2026-12-20T' + end + ':00Z',
});
const at = (time: string) => Date.parse('2026-12-20T' + time + ':00Z');

it('follows the Dongguan schedule through the finals and opens the podium during awards', () => {
  const schedule = [
    slot('222-r3', '09:30', '09:45'), slot('333-r4', '09:45', '10:05'), slot('other-awards', '10:05', '10:40'),
  ];
  const open = (time: string) => scheduledEntry(at(time), 'DongguanDecade2026', schedule);
  expect(open('09:44')).toEqual({
    path: '/wca/comp/DongguanDecade2026?view=result&event=222&round=3', changeAt: at('09:45'),
  });
  expect(open('09:45')).toEqual({
    path: '/wca/comp/DongguanDecade2026?view=result&event=333&round=4', changeAt: at('10:05'),
  });
  expect(open('10:05')).toEqual({ path: '/wca/comp/DongguanDecade2026?view=podium', changeAt: Infinity });
});

it('ignores breaks and invalid slots, opens schedule before round one, and resumes the longer round', () => {
  const schedule = [
    slot('other-lunch', '05:00', '06:00'), slot('555-r1', '05:40', '05:30'),
    slot('333-r2-g1', '06:00', '06:40'), slot('333bf-r1-a2', '06:10', '06:20'),
  ];
  const open = (time: string) => scheduledEntry(at(time), 'Test', schedule);
  expect(open('05:15')).toEqual({ path: '/wca/comp/Test?view=schedule', changeAt: at('06:00') });
  expect(open('06:05').changeAt).toBe(at('06:10'));
  expect(open('06:10').path).toBe('/wca/comp/Test?view=result&event=333bf&round=1');
  expect(open('06:20').path).toBe('/wca/comp/Test?view=result&event=333&round=2');
  expect(scheduledEntry(now, 'Test', [])).toEqual({ path: '/wca/comp/Test?view=result', changeAt: Infinity });
  expect(scheduledEntry(now, 'Test', [], 'schedule')).toEqual({ path: '/wca/comp/Test?view=schedule', changeAt: Infinity });
});

it('keeps a visited or active competition document stable across live schedule round transitions', () => {
  expect(competitionEntryId('/wca/comp/DongguanDecade2026?view=result&event=222&round=3')).toBe('DongguanDecade2026');
  expect(competitionEntryId('/wca/comp')).toBeNull();
  expect(isSameCompetitionDocument(
    '/wca/comp/DongguanDecade2026?view=result&event=222&round=3',
    '/wca/comp/DongguanDecade2026?view=result&event=333&round=4',
  )).toBe(true);
  expect(isSameCompetitionDocument(
    '/wca/comp/DongguanDecade2026?view=result',
    '/wca/comp/OtherComp2026?view=result',
  )).toBe(false);

  // Initial resolution adopts the live round immediately.
  expect(resolveCompetitionEntryPath({
    currentPath: null,
    nextPath: '/wca/comp/DongguanDecade2026?view=result&event=222&round=3',
    visited: false,
    active: false,
  })).toBe('/wca/comp/DongguanDecade2026?view=result&event=222&round=3');

  // Unvisited background preload advances to the fresh round before first open.
  expect(resolveCompetitionEntryPath({
    currentPath: '/wca/comp/DongguanDecade2026?view=result&event=222&round=3',
    nextPath: '/wca/comp/DongguanDecade2026?view=result&event=333&round=4',
    visited: false,
    active: false,
  })).toBe('/wca/comp/DongguanDecade2026?view=result&event=333&round=4');

  // Once visited, live round transitions on the same competition never remount or reload.
  expect(resolveCompetitionEntryPath({
    currentPath: '/wca/comp/DongguanDecade2026?view=result&event=222&round=3',
    nextPath: '/wca/comp/DongguanDecade2026?view=result&event=333&round=4',
    visited: true,
    active: true,
  })).toBe('/wca/comp/DongguanDecade2026?view=result&event=222&round=3');
  expect(resolveCompetitionEntryPath({
    currentPath: '/wca/comp/DongguanDecade2026?view=result&event=222&round=3',
    nextPath: '/wca/comp/DongguanDecade2026?view=podium',
    visited: true,
    active: false,
  })).toBe('/wca/comp/DongguanDecade2026?view=result&event=222&round=3');

  // While actively viewing, even a midnight rollover to another competition waits until user leaves.
  expect(resolveCompetitionEntryPath({
    currentPath: '/wca/comp/DongguanDecade2026?view=result',
    nextPath: '/wca/comp/NextDayComp2026?view=result',
    visited: true,
    active: true,
  })).toBe('/wca/comp/DongguanDecade2026?view=result');
  expect(resolveCompetitionEntryPath({
    currentPath: '/wca/comp/DongguanDecade2026?view=result',
    nextPath: '/wca/comp/NextDayComp2026?view=result',
    visited: true,
    active: false,
  })).toBe('/wca/comp/NextDayComp2026?view=result');

  // App.tsx keys the competition iframe by scope+revision (not the changing schedule URL)
  // and resets webSurfaceLoadedRef.current.competition on deliberate remounts.
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  expect(app).toContain('key: surface === \'competition\'\n                    ? `competition-${competitionFrameKey}`');
  expect(app).not.toContain("competitionOwner + '/' + competitionWebUrl");
  expect(app).toMatch(/webSurfaceLoadedRef\.current\.competition = false;\s*\}, \[competitionFrameKey/);
});
