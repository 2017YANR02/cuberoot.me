'use client';

import { useEffect, useState } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { firstPlatformTrialLessonId } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { localizePlatformEntity } from '@/lib/platform-gateway';
import { learningStage } from '@/lib/platform-learning-path';
import { learningTime, platformLearningRequest, readGuestLessonProgress } from '@/lib/platform-learning';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { asAssessmentStage, stageAssessmentHref } from '@/lib/platform-stage-assessment';
import { buildTodayTasks, checkInOnce, readTodayChecks, saveTodayChecks, type TodayTask } from '@/lib/platform-today';
import type { PlatformEntity } from '@/lib/platform-types';
import { HomeExplore, StageCourses, StageTeachers, useStageCourses, useStageTrial } from './home/HomeExplore';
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
  const personal = usePlatformLearningState(user);
  const result = useHomeStage(owner, Boolean(user));
  const now = useLocalClock();
  const today = now ? toLocalIsoDate(now) : '';
  const [previewParam, setPreview] = useQueryState('stage', parseAsString.withOptions({ history: 'push' }));
  const previewStage = asAssessmentStage(previewParam);
  const preview = previewStage !== result.stage ? previewStage : undefined;
  const stage = learningStage(preview ?? result.stage);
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

  const courses = useStageCourses(stage.course.category, stage.course.query, personal.excludedCourseIds, !result.loading && !personal.loading);
  const trial = useStageTrial(courses, stage.course.category, stage.course.query);
  const completed = personal.records.find(record => {
    const courseId = record.data?.courseId;
    return record.data?.status === 'completed' && wasCompletedToday(record.data.completedAt, today)
      && (personal.course ? courseId === personal.course.id : personal.accessible.some(course => course.id === courseId));
  });
  const resumedCourse = personal.course ?? personal.accessible.find(course => course.id === completed?.data?.courseId);
  const progress = completed ?? personal.resumeProgress;
  const course = personal.failed ? undefined : resumedCourse;
  const rows = personal.detail?.data?.lessons ?? course?.data?.lessons;
  const lessonRows = Array.isArray(rows) ? rows.map(commerceRecord) : [];
  const lessonId = progress?.data?.lessonId ?? progress?.id ?? course?.data?.continueLessonId;
  const lessonIndex = lessonRows.findIndex(lesson => lesson.id === lessonId);
  const lessonRow = lessonRows[lessonIndex];
  const lessonTitle = progress?.title || t(String(lessonRow?.titleZh || lessonRow?.titleEn || ''), String(lessonRow?.titleEn || lessonRow?.titleZh || ''));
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
    id: `lesson:${trialId}`, kind: 'lesson', title: localTitle(trial.item), meta: { zh: '第一节试听课', en: 'First trial lesson' },
    href: platformCourseLessonHref(trial.item.id, trialId), thumbnail: { lessonId: trialId }, done: Boolean(trialDone), completion: 'auto',
  } : stage.id === 'first-solve' ? {
    id: 'lesson:lbl', kind: 'lesson', title: { zh: '层先法入门', en: 'Layer-by-layer tutorial' },
    href: '/tutorial/lbl', completion: 'manual', done: false,
  } : undefined;
  const tasks = buildTodayTasks({
    institutional: personal.institutional, lesson, fallbackLesson,
    practice: stage.practice.slice(0, 2).map((practice, index) => ({
      id: `practice:${stage.id}:${index}`, kind: 'practice', title: practice.title, meta: practice.description, href: practice.href, completion: 'manual', done: false,
    })),
    assessment: {
      id: 'assessment', kind: 'assessment', title: { zh: '测 5 把 Ao5', en: 'Time 5 solves' },
      meta: { zh: '结果自动更新阶段', en: 'Results update your stage' }, href: assessmentHref, completion: 'auto',
      done: result.source === 'assessed' && wasCompletedToday(result.assessment.measuredAt, today),
    },
    checked, preview: Boolean(preview),
  });
  const loading = !today || result.loading || personal.loading || (!lesson && !personal.institutional && trial.loading);
  const allDone = !loading && tasks.every(task => task.done);
  const checkin = useCheckin(owner, today, Boolean(user), allDone, Boolean(preview));
  const status = allDone && !user ? t('今日训练完成 · 登录后保留连续打卡', 'Training done · Sign in to keep your streak')
    : allDone && checkin?.checkedToday ? t('今日训练完成 · 已打卡', 'Training done · Checked in')
    : checkin ? t(`连续打卡 ${checkin.current} 天`, `${checkin.current}-day streak`) : undefined;
  const source = !user && result.source === 'untested' && !preview ? t('示例安排', 'Sample plan')
    : course && !preview && lessonOrdinal > 0 ? t(`来自《${localTitle(course)}》第 ${lessonOrdinal} 课`, `From ${localTitle(course)}, lesson ${lessonOrdinal}`)
    : t('按你的阶段安排', 'Planned for your stage');
  const hour = now?.getHours() ?? 12;
  const greeting = hour < 12 ? t('早上好', 'Good morning') : hour < 18 ? t('下午好', 'Good afternoon') : t('晚上好', 'Good evening');
  const weekday = now && new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', { weekday: 'short' }).format(now);

  return <div className="platform-landing study-home">
    <header className="study-greeting">
      <h1>{user ? `${greeting}${t('，', ', ')}${user.name}` : t('从测 5 把开始', 'Start with 5 solves')}</h1>
      <div>{today && <time dateTime={today}>{today} · {weekday}</time>}
        {!user && <AppLink className="platform-home-secondary" href={`/account${nextQuery(home)}`}>{t('登录后同步进度', 'Sign in to sync progress')}</AppLink>}</div>
    </header>
    <div className="study-first">
      <StageSummary result={result} loading={result.loading} promoted={result.promoted} preview={preview} onPreview={id => void setPreview(id)}
        assessmentHref={assessmentHref} onBeginner={() => { void setPreview(null); }} />
      <TodayTraining tasks={tasks} loading={loading} preview={preview ? localizedStage : undefined} source={source} minutes={stage.minutes}
        failed={personal.failed} trialOnly={personal.trialOnly || (Boolean(user) && result.source === 'assessed' && !personal.accessible.length && !personal.failed && !personal.institutional)}
        status={status} onToggle={toggle} onClearPreview={() => void setPreview(null)} />
    </div>
    {!personal.institutional && <StageCourses courses={courses} href={stage.course.href} enrolled={Boolean(course && !preview)} />}
    <StageTeachers />
    <HomeExplore now={now} />
  </div>;
}
