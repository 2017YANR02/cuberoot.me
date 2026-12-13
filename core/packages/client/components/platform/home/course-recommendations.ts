import { courseCatalogDetails, courseLevelTag, courseTitleText } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import type { learningStage } from '@/lib/platform-learning-path';
import type { PlatformEntity } from '@/lib/platform-types';

type Stage = ReturnType<typeof learningStage>;

function stageFit(details: ReturnType<typeof courseCatalogDetails>, title: string, stage: Stage) {
  const { category, query } = stage.course;
  const level = courseLevelTag(details);
  const target = stage.id === 'first-solve' ? 'level:beginner'
    : stage.id === 'sub60' || stage.id === 'sub30' ? 'level:intermediate' : 'level:advanced';
  const seconds = title.match(/(?:\bsub[ -]?(\d+)\b|(?:^|\D)(\d+)\s*(?:秒|s\b))/);
  if (seconds) return (seconds[1] ?? seconds[2]) === query ? 3 : -1;
  if (level) return level === target ? 2 : -1;
  if (details.topics.includes(category)) return 2;
  if (/入门|基础|初级|基本手法|beginner|basics/.test(title)) return category === 'beginner' ? 1 : -1;
  if (/十字|cross|f2l/.test(title)) return target === 'level:intermediate' ? 1 : 0;
  if (/cfop|pll|oll/.test(title)) return target === 'level:advanced' ? 1 : 0;
  if (/提速|进阶|专项|speed/.test(title)) return category === 'speed' ? 1 : -1;
  return 0;
}

export function recommendHomeCourses(courses: PlatformEntity[], eventId: string, stage: Stage, studied: ReadonlySet<string>) {
  const candidates = [...new Map(courses.map(course => [course.id, course])).values()].flatMap((course, order) => {
    const details = courseCatalogDetails(course, { inferPuzzle: true });
    if (details.lessonCount === 0 || (course.status && course.status !== 'published')) return [];
    const title = courseTitleText(course);
    const puzzle = details.puzzles.includes(eventId);
    const legacy = !details.puzzles.length && eventId === '333';
    const fit = (puzzle || legacy) && eventId === '333' ? stageFit(details, title, stage) : 0;
    const instructors = course.data?.instructors;
    const teacher = Array.isArray(instructors) ? commerceRecord(instructors[0]) : {};
    const instructor = String(teacher.id ?? teacher.teacherEntryId ?? details.instructors[0] ?? '');
    return [{ course, order, puzzle: puzzle || (legacy && fit > 0), fit, started: studied.has(course.id), instructor }];
  });

  // The API supplies newest first. Stable ties keep that order, including
  // when filling any remaining slots from other puzzles.
  const chosen: PlatformEntity[] = [];
  const seen = new Set<string>();
  while (candidates.length && chosen.length < 4) {
    candidates.sort((a, b) => Number(b.puzzle) - Number(a.puzzle)
      || b.fit - a.fit || Number(a.started) - Number(b.started)
      || Number(seen.has(a.instructor)) - Number(seen.has(b.instructor))
      || a.order - b.order);
    const next = candidates.shift()!;
    chosen.push(next.course);
    if (next.instructor) seen.add(next.instructor);
  }
  return chosen;
}
