// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { assessmentAverage, stageFromAo5, stageProgress, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { assessmentEvent, assessmentScore, practiceMilestone, resolveStageSource, stageAssessmentReturn } from '@/lib/platform-stage-assessment';
import { checkInOnce } from '@/lib/platform-today';

it.each([[60000, 'sub60'], [60010, 'first-solve'], [30000, 'sub30'], [20000, 'sub20'], [15000, 'sub15'], [10000, 'sub10'], [null, 'first-solve']])(
  'assigns an Ao5 of %s to %s',
  (ms, stage) => expect(stageFromAo5(ms)).toBe(stage),
);

it('uses the WCA trimmed average with +2 and one or two DNFs', () => {
  const solves: AssessmentSolve[] = [
    { ms: 10000, penalty: 'ok' }, { ms: 11000, penalty: 'ok' }, { ms: 12000, penalty: '+2' },
    { ms: 13000, penalty: 'ok' }, { ms: 14000, penalty: 'dnf' },
  ];
  expect(assessmentAverage(solves)).toBe(12670);
  expect(assessmentAverage(solves.map((solve, i) => i === 0 ? { ...solve, penalty: 'dnf' } : solve))).toBeNull();
  expect(assessmentAverage(solves.slice(1))).toBeNull();
});

it('reports the next threshold and gap in milliseconds', () => {
  expect(stageProgress('sub60', 34280)).toEqual({ next: 'sub30', limit: 30000, gap: 4280, progress: 25720 / 30000 });
  expect(stageProgress('first-solve', 300000)?.progress).toBe(0);
  expect(stageProgress('first-solve', null)?.gap).toBeNull();
  expect(stageProgress('sub10', 9000)).toBeNull();
});

it('prefers assessed server, assessed device, legacy, reference, and untested in order', () => {
  const assessment = { ao5Ms: 34280, solves: [], measuredAt: '2026-12-09T09:00:00.000Z' };
  const local = { ...assessment, stage: 'sub60' as const };
  expect(resolveStageSource({ stage: 'sub30', assessment: { ...assessment, ao5Ms: 23000 } }, local, 'sub10').stage).toBe('sub30');
  expect(resolveStageSource({ stage: 'sub30' }, local, 'sub10')).toMatchObject({ source: 'assessed', stage: 'sub60' });
  expect(resolveStageSource({ stage: 'sub30' }, undefined, 'sub10')).toMatchObject({ source: 'legacy', stage: 'sub30' });
  expect(resolveStageSource(undefined, undefined, 'sub10')).toMatchObject({ source: 'reference', stage: 'sub10' });
  expect(resolveStageSource().source).toBe('untested');
});

it.each(['//evil.com', 'https://evil.com', '/timer', '/platformish', '/platform/../timer', '/platform/\\evil.com', '/zh/platform/%2e%2e/%2e%2e/timer'])(
  'rejects unsafe return %s', value => expect(stageAssessmentReturn(value)).toBe('/platform'),
);
it('keeps the localized platform return path, query and anchor', () => {
  expect(stageAssessmentReturn('/zh/platform/courses?category=speed#title')).toBe('/zh/platform/courses?category=speed#title');
});

it('coalesces concurrent check-ins and preserves a successful submission for the day', async () => {
  const submit = vi.fn().mockResolvedValue(undefined);
  await Promise.all([checkInOnce('u123', '2026-12-09', submit), checkInOnce('u123', '2026-12-09', submit)]);
  await checkInOnce('u123', '2026-12-09', submit);
  expect(submit).toHaveBeenCalledOnce();
});

it.each([
  ['pyram', 'pyra'], ['minx', 'mega'], ['redi_cube', 'redi'], ['mirror_333', '333mr'],
  ['mpyrso', 'mpyram'], ['333bf', '333bld'], ['444bf', '444bld'], ['555bf', '555bld'],
])('keeps the same test across selector and timer spellings for %s', (puzzle, event) => {
  expect(assessmentEvent(puzzle)).toEqual(assessmentEvent(event));
  expect(assessmentEvent(event)).toMatchObject({ event, puzzle });
});

it('scores only valid times in a best-of-three and resolves the closest reached milestone', () => {
  const fail = { ms: 120000, penalty: 'dnf' as const };
  expect(assessmentScore([fail, fail, fail], 3)).toBeNull();
  expect(assessmentScore([fail, fail, { ms: 84009, penalty: '+2' }], 3)).toBe(86000);
  expect(practiceMilestone(null)).toBe(0);
  expect(practiceMilestone(90000)).toBe(90);
  expect(practiceMilestone(90010)).toBe(120);
});
