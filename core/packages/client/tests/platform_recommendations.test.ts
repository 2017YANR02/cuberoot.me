import { describe, expect, it } from 'vitest';
import { PLATFORM_TIMER_EVENTS, type PlatformSkillProfile, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { learningStage } from '@/lib/platform-learning-path';
import { emptySkillProfile, skillCourseTags } from '@/lib/platform-skills';
import { recommendHomeCourses, type LearningContext } from '@/components/platform/home/course-recommendations';
import { recommendationLevel, type Performance } from '@/components/platform/home/recommendation-level';
import type { PlatformEntity } from '@/lib/platform-types';

const measuredAt = '2026-12-14T00:00:00.000Z';
const events = [...PLATFORM_TIMER_EVENTS, '333fm', '333mbf'];
function score(eventId: string, advanced: boolean): Performance {
  if (eventId === '333fm') return { eventId, moves: advanced ? 26 : 52, measuredAt };
  if (eventId === '333mbf') {
    const solved = advanced ? 13 : 2;
    return { eventId, attempted: solved, solved, points: solved, seconds: 1000, measuredAt };
  }
  return { eventId, ms: advanced ? 1000 : 3600000 };
}

function course(event: string, id: string, level: string, skill?: string): PlatformEntity {
  const tags = skill ? skillCourseTags(event, skill).filter(tag => !tag.startsWith('level:')) : ['puzzle:' + event];
  return { id, title: id, status: 'published', data: { lessonCount: 3, presentation: { tags: [...tags, 'level:' + level] } } };
}

function select(event: string, catalog: PlatformEntity[], profile: Partial<PlatformSkillProfile> = {},
  context: LearningContext = {}, owned?: PlatformEntity[]) {
  return recommendHomeCourses(catalog, event, undefined, new Set(), { ...emptySkillProfile(event), ...profile },
    new Map(owned?.map(item => [item.id, item])), context);
}

describe.each(events)('personalized course ordering for %s', event => {
  const topic = event === '333fm' ? 'niss' : 'practice';
  const courses = [course(event, 'high', 'advanced', topic), course(event, 'low', 'beginner', topic)];
  const profile = { skills: { solve: 'mastered', [topic]: 'learning' } } as const;
  it('uses results even when a skill is marked and reacts to a new result without writing to the profile', () => {
    const before = JSON.stringify(profile);
    expect(select(event, courses, profile, { performance: score(event, false) })[0]?.id).toBe('low');
    expect(select(event, courses, profile, { performance: score(event, true) })[0]?.id).toBe('high');
    expect(JSON.stringify(profile)).toBe(before);
  });
  it('can introduce unrated skills, suppresses mastered ones and never borrows another puzzle’s result', () => {
    const performance = score(event, true);
    expect(select(event, courses, {}, { performance })[0]?.id).toBe('high');
    expect(select(event, courses, { skills: { [topic]: 'fluent' } }, { performance })).toEqual([]);
    const foreign = score(event === '222' ? '333' : '222', true);
    // Without a result or evidence of a first solve, both practice courses require a missing skill.
    expect(select(event, courses, {}, { performance: foreign })).toEqual([]);
    expect(select(event, courses, profile, { performance: foreign })[0]?.id).toBe('low');
  });
  it('responds to progress and an outstanding quiz even without manual ratings', () => {
    const catalog = [course(event, 'one', 'intermediate', topic), course(event, 'two', 'intermediate', 'theory')];
    const performance = score(event, true);
    const evidence = { courseId: 'two', tags: ['puzzle:' + event, 'skill:theory'], progressBps: 0, quizPassed: false, homeworkCompleted: false };
    expect(select(event, catalog, {}, { performance })[0]?.id).toBe('one');
    expect(select(event, catalog, { evidence: [{ ...evidence, progressBps: 3300 }] }, { performance })[0]?.id).toBe('two');
    expect(select(event, catalog, { evidence: [{ ...evidence, quizNeedsReview: true }] }, { performance })[0]?.reason.zh).toContain('测验');
    expect(select(event, catalog, { evidence: [{ ...evidence, quizPassed: true }] }, { performance })[0]?.id).toBe('one');
  });
});

it('calibrates the same solve time differently and treats zero multi-blind points as a valid result', () => {
  const time = (eventId: string) => recommendationLevel(eventId, undefined, { eventId, ms: 30000 })!.difficulty;
  expect(time('222')).toBeLessThan(time('333'));
  expect(time('333')).toBeLessThan(time('444'));
  expect(recommendationLevel('333mbf', undefined, {
    eventId: '333mbf', points: 0, solved: 2, attempted: 4, seconds: 1200, measuredAt,
  })).toMatchObject({ measured: true, completedSolve: true, target: 0 });
});

it('uses prerequisite courses before advanced goals, then takes positive evidence into account without rating skills', () => {
  const catalog = [course('444', 'pair', 'beginner', 'pairing'), course('444', 'parity', 'advanced', 'oll-parity')];
  const skills = { 'oll-parity': 'learning' } as const;
  const evidence = { courseId: 'other', tags: ['puzzle:444', 'skill:pairing'], progressBps: 2000, quizPassed: false, homeworkCompleted: true };
  expect(select('444', catalog, { skills }).map(item => item.id)).toEqual(['pair']);
  expect(select('444', catalog, { skills, evidence: [evidence] })[0]?.id).toBe('parity');
  expect(select('444', catalog, { skills: { ...skills, pairing: 'unlearned' }, evidence: [evidence] })[0]?.id).toBe('pair');
  const mixed = { ...evidence, tags: [...evidence.tags, 'puzzle:555'] };
  expect(select('444', catalog, { skills, evidence: [mixed] })[0]?.id).toBe('pair');
  expect(skills).toEqual({ 'oll-parity': 'learning' });
});

it('prioritizes attempted but unfinished drills and ignores homework from other puzzles', () => {
  const catalog = [course('444', 'centers', 'beginner', 'centers'), course('444', 'pair', 'beginner', 'pairing')];
  const task: PlatformTimerAssignment = { courseId: 'old', lessonId: 'old-lesson', titleZh: '', titleEn: '', taskVersion: '1',
    timerTask: { eventId: '444', drill: 'edges', targetCount: 5, maxMs: null }, attemptCount: 3, qualifiedCount: 1, completed: false };
  const choose = (item: PlatformTimerAssignment) => select('444', catalog, {}, { homework: [item] })[0];
  expect(choose(task)?.id).toBe('pair');
  expect(choose(task)?.reason.zh).toContain('作业');
  expect(choose({ ...task, completed: true })?.id).toBe('centers');
  expect(choose({ ...task, timerTask: { ...task.timerTask, eventId: '555' } })?.id).toBe('centers');
});

it('keeps the resumed course out of recommendations but retains its learning signals', () => {
  const catalog = [course('444', 'current', 'beginner', 'centers'), course('444', 'next', 'beginner', 'centers')];
  const context = { currentCourseId: 'current', records: [{ id: 'chapter', title: '', data: { courseId: 'current', status: 'in_progress' } }] };
  const suggestions = select('444', catalog, {}, context);
  expect(suggestions.map(item => item.id)).toEqual(['next']);
  expect(suggestions[0]?.reason.zh).toContain('继续练习');
});

it('keeps exact completions hidden but does not mistake rounded progress for completion', () => {
  const c = course('222', 'c', 'beginner', 'layer');
  const data = { totalLessons: 3, progressBps: 10000 };
  expect(select('222', [c], {}, {}, [{ ...c, data: { ...data, completedLessons: 2 } }])).toHaveLength(1);
  expect(select('222', [c], { evidence: [{ courseId: c.id, progressBps: 5000, tags: [], quizPassed: false, homeworkCompleted: false }] },
    {}, [{ ...c, data: { ...data, completedLessons: 3 } }])).toHaveLength(0);
});

it('uses bilingual summaries before generic method names without crossing events', () => {
  const identify = (title: string, summary: string) => courseCatalogDetails({ id: 'test', title, summary }, { inferPuzzle: true }).puzzles;
  expect(identify('OLL parity', '四阶翻棱特')).toEqual(['444']);
  expect(identify('F2L', '单手入槽')).toEqual(['333oh']);
  expect(identify('PLL parity', '')).toEqual([]);
  expect(identify('F2L', '单手和四阶')).toEqual([]);
  expect(identify('7-Simul Flip', '')).toEqual(['clock']);
  for (const [event, title, id] of [['333fm', 'NISS', 'niss'], ['333fm', 'HTR', 'htr'], ['333oh', '单手 F2L', 'oh-f2l']]) {
    expect(select(event, [{ id, title }], { skills: { [id]: 'mastered' } }, { performance: score(event, true) })).toEqual([]);
  }
});

it('puts playable beginner previews first even when past results and ratings suggest advanced study', () => {
  const intro = course('333', 'intro', 'beginner', 'solve');
  const trial = { ...intro, id: 'trial', data: { ...intro.data, firstTrialLessonId: 'video' } };
  const catalog = [intro, course('333', 'fast', 'advanced', 'lookahead'), { ...trial, id: 'hidden' },
    { ...trial, id: 'done' }, course('222', 'other', 'beginner', 'solve'), trial, trial];
  const profile = { ...emptySkillProfile('333'), dismissed: ['hidden'], method: 'cfop',
    skills: { solve: 'fluent', lookahead: 'learning' } as const,
    evidence: [{ courseId: 'done', tags: [], progressBps: 10000, quizPassed: true, homeworkCompleted: false }] };
  const results = recommendHomeCourses(catalog, '333', learningStage('sub10'), new Set(['fast']), profile, undefined,
    { beginnerOnly: true, performance: score('333', true) });
  expect(results.map(row => row.id)).toEqual(['trial', 'intro']);
  expect(results[0].reason.zh).toBe('从基础开始');
  const ongoing = recommendHomeCourses(catalog, '333', undefined, new Set(['intro']), profile, undefined, { beginnerOnly: true });
  expect(ongoing.map(row => row.id)).toEqual(['intro', 'trial']);
  expect(select('333', catalog, profile, { beginnerOnly: true, currentCourseId: 'intro' }).map(row => row.id)).toEqual(['trial']);
});
