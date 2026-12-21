import type { PlatformSkillProfile, PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { courseSkillId, knows, matchesMethod, skillDefinitions, solvingMethodsFor, type SkillDefinition } from '@/lib/platform-skills';
import { courseCatalogDetails, courseLevelTag, courseTitleText, firstPlatformTrialLessonId, hasCompletedCourse } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import type { PlatformEntity, PlatformLocaleText } from '@/lib/platform-types';
import { recommendationLevel, type Performance, type Stage } from './recommendation-level';

type Details = ReturnType<typeof courseCatalogDetails>;
export type RecommendedCourse = PlatformEntity & { reason: PlatformLocaleText };
export type LearningContext = {
  currentCourseId?: string;
  beginnerOnly?: boolean;
  performance?: Performance;
  homework?: readonly PlatformTimerAssignment[];
  records?: readonly PlatformEntity[];
};

// Existing courses keep their original tags. Infer only a specific teaching goal.
function legacySkill(details: ReturnType<typeof courseCatalogDetails>, title: string, eventId: string) {
  if (details.topics.includes('beginner') || /层先法|零基础|入门复原|基础复原|first solve|how to solve/.test(title)) return 'solve';
  if (eventId === '333fm') {
    if (/\bhtr\b|半圈转动降群/.test(title)) return 'htr';
    if (/\bniss\b|正逆打乱/.test(title)) return 'niss';
    if (/dr ?trigger|dr ?触发器/.test(title)) return 'dr-trigger';
    if (/\bdr\b|多米诺降群/.test(title)) return 'dr';
    if (/插入|insertion/.test(title)) return 'insertion';
    if (/筑砖|block ?building/.test(title)) return 'blocks';
  }
  if (['333bf', '444bf', '555bf', '333mbf'].includes(eventId)) {
    if (/记忆宫殿|memory palace/.test(title)) return 'palaces';
    if (/定桩|method of loci/.test(title)) return 'loci';
    if (/字母对|letter pair/.test(title)) return 'letter-pairs';
    if (/speffz/.test(title)) return 'speffz';
    if (/彳亍|chichu/.test(title)) return 'chichu';
    const threeCycle = /三循环|3[ -]?style/.test(title);
    if (/翼棱|\bwings?\b/.test(title)) return threeCycle ? 'wing-3style' : 'wings';
    if (/中棱|\bmidges?\b/.test(title)) return threeCycle ? 'midge-3style' : 'midges';
    if (/\bm2\b/.test(title)) return 'm2';
    if (threeCycle && /角块|\bcorner/.test(title)) return 'corner-3style';
    if (threeCycle && /棱块|\bedge/.test(title)) return 'edge-3style';
    if (threeCycle || /换位子|commutator/.test(title)) return 'commutators';
    if (/记忆|编码|\bmemo/.test(title)) return 'memo';
  }
  if (eventId === '222') {
    if (/面先法|ortega/.test(title)) return /pbl|双层排列/.test(title) ? 'ortega-pbl' : 'ortega';
    if (/\bcll\b/.test(title)) return 'cll';
    const eg = title.match(/\beg[ -]?([12])?\b/);
    if (eg) return 'eg' + (eg[1] ?? '');
  }
  if (eventId === 'skewb' && /sarah/.test(title)) return /高级|advanced/.test(title) ? 'l2l' : 'sarah';
  if (eventId === 'minx' && /westlund|韦斯特隆德/.test(title)) return 'westlund';
  if (eventId === 'minx' && /b[áa]lint/.test(title)) return 'balint';
  if (eventId === 'pyram' && /直观 *l4e|intuitive l4e/.test(title)) return 'intuitive-l4e';
  if (eventId === 'pyram' && /公式 *l4e|algorithmic l4e/.test(title)) return 'alg-l4e';
  if (eventId === 'clock' && /sheerin/.test(title)) return 'sheerin';
  if (eventId === '333oh') {
    if (/f2l/.test(title)) return 'oh-f2l';
    if (/\bpll\b/.test(title)) return 'oh-pll';
  }
  if (eventId === 'sq1') {
    if (/复形奇偶|\bcsp\b/.test(title)) return 'csp';
    if (/复形|cube ?shape/.test(title)) return 'shape';
    if (/pll\s*\+\s*1/.test(title)) return 'pll-plus-one';
    if (/cp\s*\+\s*df/.test(title)) return 'cp-df';
    const step = title.match(/\b(co|eo|cp|ep|pbl|obl|epll)\b/);
    if (step) return step[1];
  }
  if (['444', '555', '666', '777'].includes(eventId)) {
    if (/\bl2e\b|最后两棱/.test(title)) return 'l2e';
    if (/\bl2c\b|最后两中心/.test(title)) return 'l2c';
    if (/\boll[ -]?parity\b|翻棱特/.test(title)) return 'oll-parity';
    if (/\bpll[ -]?parity\b|换棱特/.test(title)) return 'pll-parity';
    if (/\bfree[ -]?slice\b/.test(title)) return 'freeslice';
    if (/3-2-3/.test(title)) return 'pair-323';
    if (eventId === '555' && /\byau[ -]?5\b/.test(title)) return 'yau5';
    if (/霍亚法|\bhoya\b/.test(title)) return 'hoya';
    if (/邱法|\byau\b/.test(title)) return 'yau';
    if (/降阶|reduction/.test(title)) return 'reduction';
    if (/中心块|centers/.test(title)) return 'centers';
    if (/棱块配对|edge pairing/.test(title)) return 'pairing';
  }
  if (eventId === 'clock' && /7[ -]?simul/.test(title)) {
    if (/no[ -]?flip|不翻面/.test(title)) return '7-simul';
    return /\bflip\b|翻面/.test(title) ? '7-simul-flip' : '7-simul';
  }
  if (eventId === 'pyram' && /\bl4e\b/.test(title)) return 'l4e';
  if (eventId === 'minx' && /\bs2l\b/.test(title)) return 's2l';
  if (eventId === '333oh' && /手法|指法|finger tricks/.test(title)) return 'oh-turns';
  if (eventId === '333' || eventId === '333oh') {
    if (/f2l/.test(title)) {
      if (/预判|lookahead/.test(title)) return 'lookahead';
      return /高级|进阶|advanced/.test(title) ? 'advanced-f2l' : 'f2l';
    }
    if (/拓展十字|x-?cross/.test(title)) return 'xcross';
    if (/十字规划|cross planning/.test(title)) return 'cross-plan';
    if (/底面十字|bottom cross/.test(title)) return 'cross';
    const lastLayer = title.match(/(?:^|[^a-z])(oll|pll)(?:[^a-z]|$)/)?.[1];
    if (lastLayer) {
      if (/两步|two[ -]look|2[ -]look/.test(title)) return 'two-' + lastLayer;
      if (/识别|recognition/.test(title)) return lastLayer + '-recognition';
      if (/完整|全套|full/.test(title)) return lastLayer;
      // A numbered case alone doesn't establish coverage of the whole set.
      return;
    }
  }
  if (/入门|beginner|basics/.test(title) && !/(?:cfop|两步|two[ -]look)/.test(title)) return 'solve';
}

function indexSkills(definitions: readonly SkillDefinition[]) {
  const byId = new Map(definitions.map(skill => [skill.id, skill]));
  const names = definitions.map(skill => {
    const zh = skill.zh.split('（')[0].trim().toLowerCase();
    const en = skill.en.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return {
      id: skill.id,
      zh: zh.length >= 2 && /[\u4e00-\u9fff]/.test(zh) ? zh : undefined,
      en: en.length >= 3 ? ' ' + en + ' ' : undefined,
    };
  });
  return { byId, names };
}

function inferredSkill(details: Details, title: string, eventId: string, skills: ReturnType<typeof indexSkills>) {
  const known = legacySkill(details, title, eventId);
  if (known && skills.byId.has(known)) return known;
  // Reuse actual bilingual skill names, including acronyms, only within this
  // project. A bare numbered PLL/OLL case does not imply a full algorithm set.
  if (!title) return;
  const text = ' ' + title.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
  let match: string | undefined;
  for (const { id, zh, en } of skills.names) {
    if (!(zh && title.includes(zh)) && !(en && text.includes(en))) continue;
    if (match) return; // Ambiguous titles cannot identify one skill.
    match = id;
  }
  return match;
}

function courseGoal(title: string, eventId: string) {
  if (eventId === '333fm') return Number(title.match(/(\d{1,2})\s*(?:步|moves?\b)/)?.[1]) || undefined;
  if (eventId === '333mbf') return Number(title.match(/(?:净分\s*|\bnet\s+)(\d+)|(\d+)\s*(?:净分|points?\b)/)?.slice(1).find(Boolean)) || undefined;
  const time = title.match(/(?:^|\D)(\d{1,2}):(\d{2})(?:\D|$)/);
  if (time && Number(time[2]) < 60) return Number(time[1]) * 60 + Number(time[2]);
  const seconds = title.match(/(?:\bsub[ -]?(\d+(?:\.\d+)?)\b|(?:^|\D)(\d+(?:\.\d+)?)\s*(?:秒|s\b|seconds?\b))/);
  return Number(seconds?.[1] ?? seconds?.[2]) || undefined;
}

function visibleCourseDetails(course: PlatformEntity, eventId: string) {
  const details = courseCatalogDetails(course, { inferPuzzle: true });
  if (details.lessonCount === 0 || (course.status && course.status !== 'published')
    || course.data?.isPublic === false || !details.puzzles.includes(eventId)) return;
  return details;
}

function classify(course: PlatformEntity, eventId: string, skills: ReturnType<typeof indexSkills>) {
  const details = visibleCourseDetails(course, eventId);
  if (!details) return;
  const title = courseTitleText(course);
  const tagged = details.tags.some(tag => tag.startsWith('skill:'));
  const id = tagged ? courseSkillId(details.tags)
    : inferredSkill(details, title, eventId, skills) ?? inferredSkill(details,
      [course.summary, course.data?.summaryZh, course.data?.summaryEn].join(' ').toLowerCase(), eventId, skills);
  const skill = id ? skills.byId.get(id) : undefined;
  if (tagged && (!skill || details.puzzles.length !== 1)) return;
  const goal = courseGoal(title, eventId);
  const level = courseLevelTag(details);
  const introductory = id === 'solve' || details.topics.includes('beginner');
  if (introductory && (level === 'level:advanced' || goal)) return;
  const difficulty = level ? ['level:beginner', 'level:intermediate', 'level:advanced'].indexOf(level)
    : skill ? ['beginner', 'intermediate', 'advanced'].indexOf(skill.level)
    : /进阶|高级|advanced|(?:^|[^a-z])(oll|pll|cfop)(?:[^a-z]|$)/.test(title) ? 2
    : /十字|\bcross\b|基础训练|intermediate/.test(title) || details.topics.includes('speed') ? 1
    : undefined;
  const teachers = course.data?.instructors;
  const teacher = Array.isArray(teachers) ? commerceRecord(teachers[0]) : {};
  const practice = details.topics.includes('practice') || details.topics.includes('speed');
  return { course, skill, difficulty, goal, introductory, practice, teacher: String(teacher.id ?? teacher.teacherEntryId ?? details.instructors[0] ?? '') };
}

export function excludedHomeCourses(profile?: PlatformSkillProfile, owned?: ReadonlyMap<string, PlatformEntity>) {
  const hidden = new Set(profile?.dismissed);
  const observed = new Map<string, number>();
  for (const row of profile?.evidence ?? []) {
    observed.set(row.courseId, row.progressBps);
    if (row.progressBps >= 10000) hidden.add(row.courseId);
  }
  owned?.forEach((course, id) => {
    if (hasCompletedCourse(course, observed.get(id))) hidden.add(id);
  });
  return hidden;
}

type Activity = {
  progress: number;
  review: boolean;
  passed: boolean;
  practiced: boolean;
  pending: boolean;
};

function studySignals(eventId: string, profile: PlatformSkillProfile | undefined, owned: ReadonlyMap<string, PlatformEntity> | undefined,
  skillByCourse: ReadonlyMap<string, string | undefined>, context: LearningContext) {
  const courses = new Map<string, Activity>();
  const skills = new Map<string, Activity>();
  const get = (map: Map<string, Activity>, id: string) => {
    let entry = map.get(id);
    if (!entry) {
      entry = { progress: 0, review: false, passed: false, practiced: false, pending: false };
      map.set(id, entry);
    }
    return entry;
  };
  function merge(target: Activity, from: Activity) {
    target.progress = Math.max(target.progress, from.progress);
    target.passed ||= from.passed;
    target.review ||= from.review;
    target.practiced ||= from.practiced;
    target.pending ||= from.pending;
  }
  const skillsFromHistory = new Map<string, string>();
  for (const row of profile?.evidence ?? []) {
    const projects = row.tags.filter(tag => tag.startsWith('puzzle:'));
    if (projects.length > 1 || (projects.length && projects[0] !== 'puzzle:' + eventId)) continue;
    const skill = courseSkillId(row.tags);
    if (skill) skillsFromHistory.set(row.courseId, skill);
    merge(get(courses, row.courseId), {
      progress: row.progressBps, review: !!row.quizNeedsReview, passed: row.quizPassed,
      practiced: row.homeworkCompleted, pending: false,
    });
  }
  owned?.forEach(({ data }, id) => {
    if (!skillByCourse.has(id) || courses.has(id) || !(Number(data?.progressBps) > 0)) return;
    get(courses, id).progress = Math.min(9999, Number(data?.progressBps) || 0);
  });
  for (const { data } of context.records ?? []) {
    const id = data?.courseId;
    if (typeof id !== 'string' || !skillByCourse.has(id) || data?.isPublic === false) continue;
    // A checkpoint describes a lesson, not the completion of an entire course.
    if (data?.status === 'in_progress' || Number(data?.positionSeconds) > 0) get(courses, id).progress ||= 1;
  }
  const drillSkills: Record<string, string> = { edges: 'pairing', 'last-two-edges': 'l2e', fb: 'blocks', sb: 'blocks', v: 'v-first' };
  for (const task of context.homework ?? []) {
    if (task.isPublic === false || task.timerTask.eventId !== eventId) continue;
    const pending = !task.completed && task.attemptCount > 0;
    if (!pending && !task.completed) continue;
    const entry = get(courses, task.courseId);
    entry.pending ||= pending;
    entry.practiced ||= task.completed;
    const drill = task.timerTask.drill;
    if (drill && drill !== 'full') {
      const signal = get(skills, drillSkills[drill] ?? drill);
      signal.pending ||= pending;
      signal.practiced ||= task.completed;
    }
  }
  courses.forEach((entry, id) => {
    const skill = skillByCourse.get(id) ?? skillsFromHistory.get(id);
    if (skill) merge(get(skills, skill), entry);
  });
  return { courses, skills };
}

function reasonFor(status: string | undefined, activity: Activity | undefined, prerequisite: boolean, next: boolean,
  method: boolean, goal: boolean, level: ReturnType<typeof recommendationLevel>, difficulty?: number): PlatformLocaleText {
  if (activity?.review) return { zh: '相关测验还没通过，建议复习', en: 'Review for a quiz you haven’t passed yet' };
  if (activity?.pending) return { zh: '相关作业还未达标', en: 'Practise for an unfinished assignment' };
  if (prerequisite) return { zh: '先补上目标技术的基础', en: 'Build a prerequisite for your goal' };
  if (status === 'learning') return { zh: '正在学习这项技术', en: 'A skill you’re learning' };
  if (status === 'unlearned') return { zh: '你标记了「还不会」', en: 'A skill you marked as not yet learned' };
  if (next) return { zh: '接着已学的技术进阶', en: 'Build on your previous work' };
  if (activity?.progress && activity.progress < 10000) return { zh: '继续练习学过的内容', en: 'Practise a topic you’ve started' };
  if (goal) return { zh: '接近你当前的成绩目标', en: 'Close to your current target' };
  if (method) return { zh: '适合你选择的方法', en: 'Matches your chosen method' };
  if (level && difficulty != null && level.difficulty - difficulty > 0.6) return { zh: '巩固基础，减少失误', en: 'Consolidate the basics' };
  if (level && difficulty != null && difficulty - level.difficulty > 0.6) return { zh: '尝试下一阶段的内容', en: 'Try the next level' };
  if (level?.measured && difficulty != null) return { zh: '难度与本项目成绩相近', en: 'Matched to your result in this event' };
  if (level && difficulty != null) return { zh: '符合当前学习阶段', en: 'Matches your learning stage' };
  return difficulty === 0 ? { zh: '从基础开始', en: 'Start with the basics' } : { zh: '适合当前主练项目', en: 'For your focus event' };
}

export function recommendHomeCourses(courses: PlatformEntity[], eventId: string, stage: Stage | undefined, studied: ReadonlySet<string>,
  profile?: PlatformSkillProfile, owned?: ReadonlyMap<string, PlatformEntity>, context: LearningContext = {}): RecommendedCourse[] {
  if (profile && profile.eventId !== eventId) return [];
  const hidden = excludedHomeCourses(profile, owned);
  // A course in the continue-learning slot still provides evidence for related skills.
  if (context.currentCourseId) hidden.add(context.currentCourseId);
  const unique = [...new Map(courses.map(course => [course.id, course])).values()];
  const definitions = skillDefinitions(eventId);
  const skills = indexSkills(definitions);
  const catalog = unique.flatMap(course => {
    const entry = classify(course, eventId, skills);
    return entry ? [entry] : [];
  });
  const beginner = (entry: typeof catalog[number]) => entry.introductory || (!entry.practice && !entry.goal && entry.difficulty === 0);
  if (context.beginnerOnly) {
    return catalog.filter(entry => !hidden.has(entry.course.id) && beginner(entry))
      .map(({ course, introductory }) => ({ course, introductory, started: studied.has(course.id), trial: !!firstPlatformTrialLessonId(course) }))
      .sort((a, b) => Number(b.started) - Number(a.started) || Number(b.introductory) - Number(a.introductory)
        || Number(b.trial) - Number(a.trial))
      .slice(0, 4).map(({ course }) => ({ ...course, reason: { zh: '从基础开始', en: 'Start with the basics' } }));
  }
  const method = solvingMethodsFor(eventId).find(item => item.id === profile?.method)?.id ?? null;
  const ratings = profile?.skills ?? {};
  const level = recommendationLevel(eventId, stage, context.performance);
  const activity = studySignals(eventId, profile, owned, new Map(catalog.map(item => [item.course.id, item.skill?.id])), context);
  const started = (id: string) => studied.has(id) || !!activity.courses.get(id)?.progress;
  const ready = (id: string) => {
    if (ratings[id]) return knows(ratings[id]);
    if (id === 'solve' && level?.completedSolve) return true;
    const work = activity.skills.get(id);
    return !!work && !work.review && !work.pending && (work.passed || work.practiced || work.progress >= 10000);
  };
  // Trace explicit goals back to the nearest missing step, even when the
  // goal itself has no matching course. Do not change the learner's ratings.
  const needed = new Set<string>();
  const focus = new Set<string>();
  for (const skill of [...definitions].reverse()) {
    if (!matchesMethod(skill, method)) continue;
    const status = ratings[skill.id];
    if (status === 'learning' || status === 'unlearned') focus.add(skill.id);
    if (focus.has(skill.id) || needed.has(skill.id)) {
      for (const id of skill.requires) if (!ready(id)) needed.add(id);
    }
  }
  const solved = ready('solve');
  const prior = level?.difficulty ?? (solved ? 1 : 0);
  const candidates = catalog.flatMap(entry => {
    const { course, skill, difficulty, goal, introductory, teacher } = entry;
    if (hidden.has(course.id)) return [];
    const id = skill?.id;
    const status = id ? ratings[id] : undefined;
    if (knows(status) || (skill && !matchesMethod(skill, method))) return [];
    const own = activity.courses.get(course.id);
    const work = id ? activity.skills.get(id) : own;
    const review = work?.review || work?.pending;
    const wants = !!id && focus.has(id);
    const prerequisite = !!id && needed.has(id);
    const specific = wants || prerequisite || review || own?.progress;
    if (introductory && solved && !wants && !review) return [];
    // A time alone is not proof of a prerequisite. Never skip an explicitly
    // missing step. With no ratings, a strong result can suggest an optional
    // advanced course, but a learner's explicit goal starts with its foundation.
    const missing = skill?.requires.filter(key => !ready(key)) ?? [];
    if (missing.some(key => ratings[key] != null || activity.skills.get(key)?.review || activity.skills.get(key)?.pending)) return [];
    if (missing.length && !review && !own?.progress
        && (wants || prerequisite || !level?.measured || prior < 1.5)) return [];
    const next = !!skill?.requires.some(key => key !== 'solve' && ready(key));
    const aligned = !!method && !!skill?.methods?.includes(method);
    if (!specific && !next && !aligned && !level && !solved && difficulty !== 0) return [];
    if (!specific && !next && difficulty === 2 && prior < 0.8 && !aligned) return [];
    if (!specific && !next && difficulty === 0 && prior >= 1.5 && !aligned) return [];
    if (!specific && !skill && difficulty == null && !goal && !level?.measured) return [];
    // Match numeric goals in the project's own unit. A 30-move FMC class
    // and a 30-second speed class must never be compared.
    const target = level?.target;
    const distance = goal && target != null ? Math.abs(goal - target) / Math.max(1, target) : undefined;
    if (goal && !specific && (distance == null || distance > (eventId === '333' ? 0.2 : 0.45))) return [];
    // At equal distance prefer consolidation to a leap above the learner's level.
    const fit = difficulty == null ? 0 : Math.round(24 - 22 * Math.abs(difficulty - prior)
      - 4 * Math.max(0, difficulty - prior));
    const interest = status === 'learning' ? 56 : status === 'unlearned' ? 42 : 0;
    const followUp = work?.review ? 52 : work?.pending ? 42 : next ? 24 : 0;
    const continuity = own?.progress && own.progress < 10000 ? 14 : 0;
    const targetFit = distance != null ? Math.round(32 * (1 - Math.min(1, distance))) : 0;
    const score = fit + interest + followUp + continuity + targetFit + (prerequisite ? 36 : 0)
      + (aligned ? 9 : 0) - (missing.length ? 10 : 0)
      - (!wants && !review && (work?.passed || work?.practiced || work?.progress === 10000) ? 22 : 0);
    const reason = reasonFor(status, work, prerequisite, next, aligned, distance != null && distance <= 0.45, level, difficulty);
    return [{ course, score, reason, teacher, id, started: started(course.id), focus: wants || prerequisite || !!review }];
  });

  // Without independent results or activity, respect a precise short list of
  // rated goals. Otherwise include relevant new skills as well.
  const focused = !level?.measured && !activity.skills.size && candidates.some(item => item.focus);
  const pool = focused ? candidates.filter(item => item.focus) : candidates;
  const chosen: RecommendedCourse[] = [];
  const teachers = new Set<string>();
  const topics = new Set<string>();
  const priority = (item: typeof pool[number]) => item.score - (item.id && topics.has(item.id) ? 8 : 0);
  const compare = (a: typeof pool[number], b: typeof pool[number]) => priority(b) - priority(a)
    || Number(a.started) - Number(b.started) || Number(teachers.has(a.teacher)) - Number(teachers.has(b.teacher));
  // Each pick changes topic and teacher priorities. Scan for one winner,
  // keeping the catalog order on ties, instead of sorting every remaining row.
  while (pool.length && chosen.length < 4) {
    let best = 0;
    for (let i = 1; i < pool.length; i++) if (compare(pool[i], pool[best]) < 0) best = i;
    const [item] = pool.splice(best, 1);
    chosen.push({ ...item.course, reason: item.reason });
    if (item.teacher) teachers.add(item.teacher);
    if (item.id) topics.add(item.id);
  }
  return chosen;
}
