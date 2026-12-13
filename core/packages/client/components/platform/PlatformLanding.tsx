'use client';

import { useEffect, useState } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { courseLessonAccess } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { localizePlatformEntity } from '@/lib/platform-gateway';
import { eventPractice, learningStage } from '@/lib/platform-learning-path';
import { platformLearningRequest } from '@/lib/platform-learning';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { asAssessmentStage, stageAssessmentHref } from '@/lib/platform-stage-assessment';
import { checkInOnce } from '@/lib/platform-today';
import { HomeExplore, StageCourses, StageTeachers, useHomeCourses } from './home/HomeExplore';
import { PracticeEventPicker, usePracticeEvent } from './home/PracticeEvent';
import { LessonHomework, RetryTask, useTodayHomework } from './PlatformLessonTask';
import { StageSummary } from './home/StageSummary';
import { StudyLessonThumbnail } from './home/StudyLessonThumbnail';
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
  const localizedStage = t(stage.name.zh, stage.name.en);
  const home = t('/zh/platform', '/platform');
  // Only the 3×3 assessment updates the learning stage.
  const practicePlan = eventPractice(eventId);
  const count = practicePlan.format.n;
  const assessmentHref = isThree ? stageAssessmentHref(home) : `${practicePlan.timer}&assess=practice`;
  const recommendations = useHomeCourses(eventId, stage, personal.studiedCourseIds, !user);
  const directory = personal.detail?.data ?? personal.course?.data;
  const lessonRows = Array.isArray(directory?.lessons) ? directory.lessons.map(commerceRecord) : [];
  const { canWatch } = courseLessonAccess(directory ?? {});
  const available = lessonRows.filter(row => typeof row.id === 'string' && canWatch(row.id, row.accessScope));
  const availableIds = new Set(available.map(row => row.id));
  const course = personal.failed ? undefined : personal.course;
  // History can outlive a lesson or its grant. Never turn a historical ID into a link on its own.
  const recent = personal.records.find(record => record.data?.courseId === course?.id
    && record.data?.status === 'in_progress' && availableIds.has(record.data.lessonId ?? record.id));
  const suggestion = course?.data?.continueLessonId;
  const fallback = Array.isArray(directory?.lessons) && !availableIds.has(suggestion)
    ? available[0]?.id : suggestion;
  const lessonId = recent?.data?.lessonId ?? recent?.id ?? fallback;
  // Account progress is ordered by the last checkpoint. The homework endpoint
  // independently filters lesson access, even before the course directory loads.
  const studied = personal.records.find(row => row.data?.status === 'in_progress' && row.data.courseId === course?.id)
    ?? personal.records.find(row => row.data?.status === 'in_progress' || row.data?.status === 'completed');
  const studiedId = studied?.data?.lessonId ?? studied?.id;
  const homework = useTodayHomework(user && !preview ? owner : '', eventId, today,
    typeof studiedId === 'string' ? studiedId : undefined, typeof suggestion === 'string' ? suggestion : undefined);
  const pendingHomework = homework.selected.some(row => !row.completed);
  const hasHomework = homework.selected.length > 0;
  const checkin = useCheckin(owner, today, Boolean(user) && hasHomework, homework.completedToday, Boolean(preview));
  const status = checkin ? t(`连续打卡 ${checkin.current} 天`, `${checkin.current}-day streak`) : undefined;
  const onboarding = !pendingHomework && (!isThree || result.source === 'untested') && !course && !personal.institutional && !preview;
  const lesson = available.find(row => row.id === lessonId);
  const lessonTitle = t(String(lesson?.titleZh || lesson?.titleEn || ''), String(lesson?.titleEn || lesson?.titleZh || ''));
  const resume = !preview && !hasHomework && !homework.loading && course && typeof lessonId === 'string';
  const showAgenda = preview || hasHomework || homework.failed || personal.failed || personal.institutional || resume;
  const hour = now?.getHours() ?? 12;
  const greeting = hour < 12 ? t('早上好', 'Good morning') : hour < 18 ? t('下午好', 'Good afternoon') : t('晚上好', 'Good evening');
  const weekday = now && new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', { weekday: 'short' }).format(now);

  return <div className="platform-landing study-home">
    <header className="study-greeting" data-guest={!user && onboarding || undefined}>
      <h1 className={!user && onboarding ? 'sr-only' : undefined}>{user ? `${greeting}${t('，', ', ')}${user.name}` : onboarding ? t(`从测 ${count} 把开始`, `Start with ${count} solves`) : t('我的学习', 'My learning')}</h1>
      <div>
        <PracticeEventPicker {...preference} select={event => {
          if (event !== eventId && previewParam) void setPreview(null);
          preference.select(event);
        }} />
        {today && <time dateTime={today}>{today} · {weekday}</time>}
        {!user && <AppLink className="platform-home-secondary" href={`/account${nextQuery(home)}`}>{t('登录后同步进度', 'Sign in to sync progress')}</AppLink>}</div>
    </header>
    <div className="study-first" data-onboarding={onboarding || undefined}>
      <StageSummary eventId={eventId} count={count} coursesHref={`/platform/courses?puzzle=${encodeURIComponent(eventId)}`}
        result={isThree ? result : undefined} loading={isThree && result.loading}
        promoted={isThree ? result.promoted : undefined} preview={preview}
        onSelect={async id => { if (await result.selectStage(id) && previewParam) void setPreview(null); }}
        onboarding={onboarding} assessmentHref={assessmentHref} onBeginner={() => { void setPreview(null); }} />
      {showAgenda && <div className="study-agenda">
        {preview ? <div className="study-preview" role="status">
          {t(`正在预览「${localizedStage}」· 不会改变你的阶段`, `Previewing ${localizedStage}. Your stage stays the same.`)}
          <button type="button" className="platform-home-secondary" onClick={() => void setPreview(null)}>{t('回到我的阶段', 'Back to my stage')}</button>
        </div> : <>
          {personal.failed && <p className="study-source" role="status">{t('学习进度暂时无法读取', 'Your learning progress is temporarily unavailable.')}</p>}
          {homework.failed && <RetryTask retry={homework.retry} />}
          {hasHomework && <LessonHomework homework={homework} pending={pendingHomework} status={status} />}
          {resume && <AppLink className="study-task platform-home-lesson" data-lesson="" href={platformCourseLessonHref(course.id, lessonId)}>
            <StudyLessonThumbnail key={lessonId} lessonId={lessonId}
              lessonPoster={typeof lesson?.posterUrl === 'string' ? lesson.posterUrl : undefined}
              progressBps={typeof recent?.data?.progressBps === 'number' ? recent.data.progressBps : undefined} />
            <span className="study-task-copy"><strong>{localizePlatformEntity(course, lang).title}</strong><small>{lessonTitle}</small></span>
            <span className="platform-home-secondary">{t('继续学习', 'Continue learning')}</span>
          </AppLink>}
          {personal.institutional && <AppLink className="platform-home-secondary" href="/learn">{t('查看机构作业', 'School assignments')}</AppLink>}
          {resume && personal.trialOnly && <AppLink className="platform-home-secondary" href="/platform/account/invites">{t('有兑换码？解锁完整课程', 'Have a code? Unlock the full course')}</AppLink>}
        </>}
      </div>}
    </div>
    <StageCourses {...recommendations} ownedCourses={personal.ownedCourses} />
    <StageTeachers eventId={eventId} />
    <HomeExplore now={now} />
  </div>;
}
