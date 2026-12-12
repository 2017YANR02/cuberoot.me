'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { courseCatalogDetails, courseLessonAccess, firstPlatformTrialLessonId } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { localizePlatformEntity } from '@/lib/platform-gateway';
import { eventPractice, learningStage } from '@/lib/platform-learning-path';
import { learningTime, platformLearningRequest, readGuestLessonProgress } from '@/lib/platform-learning';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { asAssessmentStage, stageAssessmentHref } from '@/lib/platform-stage-assessment';
import { buildTodayTasks, checkInOnce, readTodayChecks, saveTodayChecks, type TodayTask } from '@/lib/platform-today';
import type { PlatformEntity } from '@/lib/platform-types';
import { HomeExplore, StageCourses, StageTeachers, useStageCourses, useStageTrial } from './home/HomeExplore';
import { EventFocus, PracticeEventPicker, usePracticeEvent } from './home/PracticeEvent';
import { LessonHomework, RetryTask, useTodayHomework } from './PlatformLessonTask';
import { StageSummary } from './home/StageSummary';
import { TodayTraining } from './home/TodayTraining';
import { useHomeStage } from './home/useHomeStage';
import { usePlatformLearningState } from './home/usePlatformLearningState';
import './home/platform-home.css';

type Checkin = { today: string; current: number; checkedToday: boolean };

function useLocalClock() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const interval = window.setInterval(update, 15_000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(interval); window.removeEventListener('focus', update); };
  }, []);
  return now;
}

function wasCompletedToday(value: unknown, today: string) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) && toLocalIsoDate(new Date(value)) === today;
}

function useCheckin(owner: string, today: string, signedIn: boolean, complete: boolean, preview: boolean) {
  const [data, setData] = useState<{ owner: string; value: Checkin }>();
  const checkin = data?.owner === owner && data.value.today === today ? data.value : undefined;
  useEffect(() => {
    if (!signedIn || !today) return;
    const controller = new AbortController();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    void platformLearningRequest<Checkin>(`/me/checkins?timezone=${encodeURIComponent(timezone)}`, undefined, 'GET', controller.signal)
      .then(value => { if (!controller.signal.aborted) setData({ owner, value }); }).catch(() => {});
    return () => controller.abort();
  }, [owner, today, signedIn]);
  useEffect(() => {
    if (preview || !signedIn || !complete || checkin?.checkedToday !== false) return;
    let active = true;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    void checkInOnce(owner, today, () => platformLearningRequest('/me/checkins', { timezone, localDate: today }))
      .then(() => {
        if (active) setData({ owner, value: { today, current: checkin.current + 1, checkedToday: true } });
      }).catch(() => {});
    return () => { active = false; };
  }, [owner, today, signedIn, complete, preview, checkin]);
  return checkin;
}

export function PlatformLanding() {
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const owner = useOwnerKey() || 'guest';
  const preference = usePracticeEvent(owner);
  const { eventId } = preference;
  const isThree = eventId === '333';
  const personal = usePlatformLearningState(user, eventId);
  const result = useHomeStage(owner, Boolean(user));
  const now = useLocalClock();
  const today = now ? toLocalIsoDate(now) : '';
  const [previewParam, setPreview] = useQueryState('stage', parseAsString.withOptions({ history: 'push' }));
  const previewStage = asAssessmentStage(previewParam);
  const preview = isThree && previewStage !== result.stage ? previewStage : undefined;
  const stage = learningStage(preview ?? result.stage);
  const homework = useTodayHomework(user && !preview ? owner : '', eventId, today);
  const hasHomework = homework.selected.length > 0;
  const localizedStage = t(stage.name.zh, stage.name.en);
  const home = t('/zh/platform', '/platform');
  const assessmentHref = stageAssessmentHref(home);
  const [checks, setChecks] = useState<{ key: string; ids: string[] }>();
  const dayKey = `${owner}:${today}`;
  useEffect(() => {
    if (today) setChecks({ key: dayKey, ids: readTodayChecks(owner, today) });
  }, [dayKey, owner, today]);
  const checked = checks?.key === dayKey ? checks.ids : [];
  const toggle = (id: string) => {
    const ids = checked.includes(id) ? checked.filter(item => item !== id) : [...checked, id];
    setChecks({ key: dayKey, ids });
    saveTodayChecks(owner, today, ids);
  };

  const category = isThree ? stage.course.category : '';
  const query = isThree ? stage.course.query : '';
  const assignmentCourse = homework.selected[0]?.courseId;
  const excludedIds = useMemo(() => assignmentCourse
    ? new Set([...personal.excludedCourseIds, assignmentCourse]) : personal.excludedCourseIds,
  [personal.excludedCourseIds, assignmentCourse]);
  const { courses, matched } = useStageCourses(eventId, category, query, excludedIds,
    (!isThree || !result.loading) && !personal.loading && !personal.institutional);
  const trial = useStageTrial(eventId, courses, category, query);
  const directory = personal.detail?.data ?? personal.course?.data;
  const lessonRows = Array.isArray(directory?.lessons) ? directory.lessons.map(commerceRecord) : [];
  const { canWatch } = courseLessonAccess(directory ?? {});
  const available = lessonRows.filter(row => typeof row.id === 'string' && canWatch(row.id, row.accessScope));
  const availableIds = new Set(available.map(row => row.id));
  const completed = personal.records.find(record => {
    const courseId = record.data?.courseId;
    return record.data?.status === 'completed' && wasCompletedToday(record.data.completedAt, today)
      && (personal.course ? courseId === personal.course.id && availableIds.has(record.data.lessonId ?? record.id)
        : personal.accessible.some(course => course.id === courseId));
  });
  const resumedCourse = personal.course ?? personal.accessible.find(course => course.id === completed?.data?.courseId);
  const course = personal.failed ? undefined : resumedCourse;
  // History can outlive a lesson or its grant. Never turn a historical ID into a link on its own.
  const recent = personal.records.find(record => record.data?.courseId === course?.id
    && record.data?.status === 'in_progress' && availableIds.has(record.data.lessonId ?? record.id));
  const suggestion = course?.data?.continueLessonId;
  const fallback = Array.isArray(directory?.lessons) && !availableIds.has(suggestion)
    ? available[0]?.id : suggestion;
  const completedId = completed?.data?.lessonId ?? completed?.id;
  const lessonId = availableIds.has(completedId) ? completedId : recent?.data?.lessonId ?? recent?.id ?? fallback;
  const progress = personal.records.find(record => record.data?.courseId === course?.id && (record.data?.lessonId ?? record.id) === lessonId);
  const lessonIndex = lessonRows.findIndex(lesson => lesson.id === lessonId);
  const lessonRow = lessonRows[lessonIndex];
  const lessonTitle = t(String(lessonRow?.titleZh || lessonRow?.titleEn || ''), String(lessonRow?.titleEn || lessonRow?.titleZh || '')) || progress?.title;
  const duration = lessonRow?.durationSeconds;
  const position = progress?.data?.positionSeconds;
  const remaining = typeof duration === 'number' && duration > 0 && typeof position === 'number'
    ? Math.max(0, Math.floor(duration) - Math.floor(position)) : undefined;
  const lessonOrdinal = typeof lessonRow?.ordinal === 'number' ? lessonRow.ordinal : lessonIndex + 1;
  const localTitle = (item: PlatformEntity) => localizePlatformEntity(item, lang).title;
  const lesson: TodayTask | undefined = course ? {
    id: `lesson:${String(lessonId ?? course.id)}`, kind: 'lesson',
    title: [localTitle(course), lessonTitle || (lessonOrdinal > 0 ? t(`第 ${lessonOrdinal} 课`, `Lesson ${lessonOrdinal}`) : '')].filter(Boolean).join(' · '),
    meta: remaining !== undefined && remaining > 0 ? t(`剩 ${learningTime(remaining)}`, `${learningTime(remaining)} left`) : undefined,
    href: typeof lessonId === 'string' && !(personal.trialOnly && completed)
      ? platformCourseLessonHref(course.id, lessonId) : `/platform/courses/${encodeURIComponent(course.id)}`,
    completion: 'auto', done: Boolean(completed),
    thumbnail: typeof lessonId === 'string' ? { lessonId } : undefined,
    progressBps: typeof progress?.data?.progressBps === 'number' ? progress.data.progressBps : undefined,
  } : undefined;
  const trialId = trial.item && firstPlatformTrialLessonId(trial.item);
  const trialRecord = trialId ? personal.records.find(item => (item.data?.lessonId ?? item.id) === trialId) : undefined;
  const trialDone = trialId && (user ? trialRecord?.data?.status === 'completed' && wasCompletedToday(trialRecord?.data?.completedAt, today)
    : wasCompletedToday(today ? readGuestLessonProgress(trialId)?.completedAt : undefined, today));
  const fallbackLesson: TodayTask | undefined = trial.item && trialId ? {
    id: `lesson:${trialId}`, kind: 'lesson', title: localTitle(trial.item), meta: { zh: '免费试看', en: 'Free preview' },
    href: platformCourseLessonHref(trial.item.id, trialId), thumbnail: { lessonId: trialId }, done: Boolean(trialDone), completion: 'auto',
  } : isThree && stage.id === 'first-solve' ? {
    id: 'lesson:lbl', kind: 'lesson', title: { zh: '层先法入门', en: 'Layer-by-layer tutorial' },
    href: '/tutorial/lbl', completion: 'manual', done: false,
  } : undefined;
  const tasks = buildTodayTasks({
    institutional: personal.institutional, lesson, fallbackLesson,
    practice: (isThree ? stage.practice : eventPractice(eventId)).slice(0, 2).map((practice, index) => ({
      id: `practice:${isThree ? stage.id : eventId}:${index}`, kind: 'practice', title: practice.title, meta: practice.description, href: practice.href, completion: 'manual', done: false,
    })),
    assessment: isThree ? {
      id: 'assessment', kind: 'assessment', title: { zh: '测 5 把 Ao5', en: 'Time 5 solves' },
      meta: { zh: '结果自动更新阶段', en: 'Results update your stage' }, href: assessmentHref, completion: 'auto',
      done: result.source === 'assessed' && wasCompletedToday(result.assessment.measuredAt, today),
    } : undefined,
    checked, preview: Boolean(preview),
  });
  const loading = homework.loading || !today || (isThree && result.loading) || personal.loading || (!lesson && !personal.institutional && trial.loading);
  // A task can span several days. Returning to a completed lesson tomorrow
  // must not earn another check-in from yesterday’s solves.
  const allDone = hasHomework
    ? homework.completedToday
    : !homework.failed && !loading && tasks.length > 0 && tasks.every(task => task.done);
  const checkin = useCheckin(owner, today, Boolean(user), allDone, Boolean(preview));
  const status = allDone && !user ? t('今日练习完成 · 登录后保留连续打卡', 'Training done · Sign in to keep your streak')
    : allDone && checkin?.checkedToday ? t('今日练习完成 · 已打卡', 'Training done · Checked in')
    : checkin ? t(`连续打卡 ${checkin.current} 天`, `${checkin.current}-day streak`) : undefined;
  const onboarding = !hasHomework && isThree && result.source === 'untested' && !course && !personal.institutional && !preview;
  const previewCourse = !course && trial.item ? courseCatalogDetails(trial.item) : undefined;
  const lessonPoster = typeof lessonRow?.posterUrl === 'string' ? lessonRow.posterUrl : previewCourse?.coverUrl ?? previewCourse?.fallbackCoverUrl;
  const source = !isThree ? undefined : onboarding ? t('示例安排', 'Sample plan')
    : preview ? localizedStage : undefined;
  const hour = now?.getHours() ?? 12;
  const greeting = hour < 12 ? t('早上好', 'Good morning') : hour < 18 ? t('下午好', 'Good afternoon') : t('晚上好', 'Good evening');
  const weekday = now && new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', { weekday: 'short' }).format(now);

  const training = <TodayTraining tasks={tasks} loading={loading} preview={preview ? localizedStage : undefined} source={source} minutes={isThree ? stage.minutes : undefined}
    onboarding={onboarding} lessonPoster={!preview ? lessonPoster : undefined}
    failed={personal.failed} trialOnly={personal.trialOnly || (isThree && Boolean(user) && result.source === 'assessed' && !personal.accessible.length && !personal.failed && !personal.institutional)}
    status={status} onToggle={toggle} onClearPreview={() => void setPreview(null)} />;

  const practice = hasHomework
    ? <LessonHomework homework={homework} status={status} institutional={personal.institutional} />
    : <>{homework.failed && <RetryTask retry={homework.retry} />}{training}</>;

  return <div className="platform-landing study-home">
    <header className="study-greeting" data-guest={!user && onboarding || undefined}>
      <h1 className={!user && onboarding ? 'sr-only' : undefined}>{user ? `${greeting}${t('，', ', ')}${user.name}` : onboarding ? t('从测 5 把开始', 'Start with 5 solves') : t('我的学习', 'My learning')}</h1>
      <div>
        <PracticeEventPicker {...preference} select={event => {
          if (event !== eventId && previewParam) void setPreview(null);
          preference.select(event);
        }} />
        {today && <time dateTime={today}>{today} · {weekday}</time>}
        {!user && <AppLink className="platform-home-secondary" href={`/account${nextQuery(home)}`}>{t('登录后同步进度', 'Sign in to sync progress')}</AppLink>}</div>
    </header>
    <div className="study-first" data-onboarding={onboarding || undefined}>
      {isThree && <StageSummary result={result} loading={result.loading} promoted={result.promoted} preview={preview} onPreview={id => void setPreview(id)}
        onboarding={onboarding} assessmentHref={assessmentHref} onBeginner={() => { void setPreview(null); }} />}
      {!isThree && <EventFocus eventId={eventId} />}
      <div className="study-agenda">{practice}</div>
    </div>
    {!personal.institutional && <StageCourses eventId={eventId} courses={courses} matched={matched} enrolled={Boolean(course && !preview)} />}
    <StageTeachers eventId={eventId} />
    <HomeExplore now={now} />
  </div>;
}
