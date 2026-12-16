import { expect, it } from 'vitest';
import { PLATFORM_COURSE_EVENT_IDS, PLATFORM_TIMER_EVENTS } from '@cuberoot/shared/platform';
import { recommendHomeCourses } from '@/components/platform/home/course-recommendations';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { CSTIMER_EVENT_IDS } from '@/lib/cstimer-scramble';
import { NATIVE_SCRAMBLE_EVENT_IDS } from '@/lib/native-scramble';
import { TWIZZLE_NONWCA_APPEND } from '@/lib/non-wca-events';
import { SHAPE_MOD_EVENT_IDS } from '@/lib/shape-mod-scramble';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { platformPuzzleGroups } from '@/lib/platform-skill-puzzles';
import { learningStage } from '@/lib/platform-learning-path';
import { emptySkillProfile, matchesMethod, platformSkillEvents, skillCourseTags, skillDefinitions, solvingMethodsFor } from '@/lib/platform-skills';

function tagged(event: string, skill: string, id = skill) {
  return { id, title: id, status: 'published', data: { lessonCount: 1, presentation: { tags: skillCourseTags(event, skill) } } };
}

it('covers every registered course puzzle, with no duplicate or unreachable skills', () => {
  const expected = new Set([...ALL_EVENT_IDS, ...CSTIMER_EVENT_IDS, ...NATIVE_SCRAMBLE_EVENT_IDS,
    ...TWIZZLE_NONWCA_APPEND.map(item => item.id), ...SHAPE_MOD_EVENT_IDS]);
  expect(platformSkillEvents).toEqual(expected);
  expect(PLATFORM_COURSE_EVENT_IDS.length).toBe(expected.size);
  for (const lang of [true, false]) {
    const items = platformPuzzleGroups(lang).flatMap(group => group.items);
    expect(items).toHaveLength(expected.size);
    expect(new Set(items.map(item => item.id))).toEqual(expected);
    expect(items.filter(item => !item.label || !item.iconClass)).toEqual([]);
  }
  for (const event of expected) {
    const available = new Set<string>();
    for (const skill of skillDefinitions(event)) {
      expect(available.has(skill.id)).toBe(false);
      expect(skill.requires.every(key => available.has(key))).toBe(true);
      available.add(skill.id);
      expect(courseCatalogDetails(tagged(event, skill.id)).puzzles).toEqual([event]);
    }
    expect(available.has('solve')).toBe(true);
  }
});

it('matches knowledge gaps, even when the time stage is the same', () => {
  const courses = ['solve', 'f2l', 'advanced-f2l', 'oll', 'pll', 'pll-recognition', 'cmll'].map(id => tagged('333', id));
  const choose = (skills: ReturnType<typeof emptySkillProfile>['skills']) => recommendHomeCourses(courses, '333',
    learningStage('sub30'), new Set(), { ...emptySkillProfile('333'), method: 'cfop', skills }).map(row => row.id);
  expect(choose({ solve: 'mastered', f2l: 'learning', 'advanced-f2l': 'unlearned' })).toEqual(['f2l']);
  expect(choose({ solve: 'fluent', f2l: 'mastered', 'two-oll': 'mastered', oll: 'learning', pll: 'mastered',
    'pll-recognition': 'unlearned', blocks: 'mastered', cmll: 'learning' })).toEqual(['oll', 'pll-recognition']);
  expect(choose({ solve: 'mastered', f2l: 'fluent', 'advanced-f2l': 'learning' })).toEqual(['advanced-f2l']);
});

it('removes dismissed, completed, foreign and unrecognized courses before ranking', () => {
  const courses = [tagged('sq1', 'shape', 'hidden'), tagged('sq1', 'shape', 'finished'), tagged('sq1', 'shape'),
    tagged('sq1', 'shape', 'owned'), tagged('333', 'solve'), { id: 'old', title: 'SQ1' }];
  const results = recommendHomeCourses(courses, 'sq1', learningStage('sub20'), new Set(), {
    ...emptySkillProfile('sq1'), skills: { solve: 'mastered', shape: 'unlearned' }, dismissed: ['hidden'],
    evidence: [{ courseId: 'finished', tags: [], progressBps: 10000, quizPassed: true, homeworkCompleted: true }],
  }, new Map([['owned', { id: 'owned', title: '', data: { progressBps: 10000 } }]]));
  expect(results.map(item => item.id)).toEqual(['shape']);
});

it('allows a first step before a complete solve but gates later skills on the same puzzle', () => {
  const courses = ['shape', 'csp', 'pbl'].map(id => tagged('sq1', id));
  const choose = (skills: ReturnType<typeof emptySkillProfile>['skills']) => recommendHomeCourses(courses, 'sq1',
    learningStage('sub10'), new Set(), { ...emptySkillProfile('sq1'), skills }).map(row => row.id);
  expect(choose({ shape: 'learning', csp: 'unlearned' })).toEqual(['shape']);
  expect(choose({ shape: 'mastered', csp: 'learning', cp: 'mastered', pbl: 'unlearned' })).toEqual(['csp']);
  expect(choose({ cp: 'mastered', ep: 'mastered', pbl: 'learning' })).toEqual(['pbl']);
});


it.each([...PLATFORM_TIMER_EVENTS, '333fm', '333mbf', 'fto'])('keeps method-specific skills reachable for %s', eventId => {
  const options = solvingMethodsFor(eventId);
  const ids = new Set(options.map(option => option.id));
  expect(ids.size).toBe(options.length);
  expect(ids.size).toBeGreaterThan(0);
  const skills = skillDefinitions(eventId);
  for (const skill of skills) {
    expect(skill.methods?.every(id => ids.has(id)) ?? true, skill.id).toBe(true);
  }
  for (const option of options) {
    const visible = skills.filter(skill => matchesMethod(skill, option.id));
    const available = new Set(visible.map(skill => skill.id));
    for (const skill of visible) {
      expect(skill.requires.filter(id => !available.has(id)), option.id + '/' + skill.id).toEqual([]);
    }
    expect((option.includes ?? []).filter(id => !available.has(id))).toEqual([]);
  }
});

it('keeps even-cube parity, odd-cube midges and big blindfolded centers distinct', () => {
  const ids = (event: string) => skillDefinitions(event).map(item => item.id);
  for (const event of ['444', '666']) {
    expect(ids(event)).toEqual(expect.arrayContaining(['oll-parity', 'pll-parity']));
    expect(ids(event)).not.toContain('midges');
  }
  for (const event of ['555', '777']) {
    expect(ids(event)).toEqual(expect.arrayContaining(['midges', 'edge-parity']));
    expect(ids(event)).not.toContain('pll-parity');
  }
  expect(ids('444bf')).not.toContain('t-centers');
  expect(ids('555bf')).toEqual(expect.arrayContaining(['x-centers', 't-centers', 'wings', 'midges']));
});

it('keeps Lin and Vandenbergh recommendations separate when the learner switches methods', () => {
  const courses = [tagged('sq1', 'pll-plus-one'), tagged('sq1', 'pbl')];
  const choose = (method: string) => recommendHomeCourses(courses, 'sq1', learningStage('sub20'), new Set(), {
    ...emptySkillProfile('sq1'), method, skills: {
      shape: 'fluent', blocks: 'mastered', csp: 'mastered', cp: 'mastered', ep: 'mastered',
      'pll-plus-one': 'learning', pbl: 'learning',
    },
  }).map(item => item.id);
  expect(choose('lin')).toEqual(['pll-plus-one']);
  expect(choose('vandenbergh')).toEqual(['pbl']);
});

it('distinguishes flip and no-flip in legacy Clock course names', () => {
  const courses = ['7-Simul 不翻面', '7-Simul Flip'].map((title, i) =>
    ({ id: String(i), title, data: { presentation: { tags: ['puzzle:clock'] } } }));
  for (const [i, method] of ['7-simul', '7-simul-flip'].entries()) {
    const result = recommendHomeCourses(courses, 'clock', learningStage('first-solve'), new Set(), {
      ...emptySkillProfile('clock'), method,
      skills: { simul: 'mastered', flip: 'mastered', '7-simul': 'learning', '7-simul-flip': 'learning' },
    });
    expect(result.map(item => item.id)).toEqual([String(i)]);
  }
});
