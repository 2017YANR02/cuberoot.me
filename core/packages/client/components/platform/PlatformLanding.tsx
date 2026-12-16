'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { ArrowRight, BookOpen } from '@app-foundation/icons/lucide';
import { eventDisplayName } from '@/lib/wca-events';
import { knows } from '@/lib/platform-skills';
import { SkillSummary } from './home/SkillSummary';
import { usePlatformSkills } from './home/usePlatformSkills';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { getOwnerKey, nextQuery, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { courseLessonAccess, platformLessonTitle } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { localizePlatformEntity } from '@/lib/platform-gateway';
import { learningStage } from '@/lib/platform-learning-path';
import { platformLearningRequest } from '@/lib/platform-learning';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import {
  asAssessmentStage, assessmentEvent, assessmentScore, readPracticeStage, savePracticeStage, stageAssessmentHref,
  type PracticeStage,
} from '@/lib/platform-stage-assessment';
import { readSpecialAssessment, saveSpecialAssessment, type SpecialResult } from '@/lib/platform-special-assessment';
import { SpecialAssessment } from './home/SpecialAssessment';
import type { Performance } from './home/recommendation-level';
import { checkInOnce } from '@/lib/platform-today';
import { HomeExplore, StageCourses, useHomeCourses } from './home/HomeExplore';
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
  const result = useHomeStage(owner, Boolean(user), isThree && !preference.loading);
  const now = useLocalClock();
  const today = now ? toLocalIsoDate(now) : '';
  const [previewParam, setPreview] = useQueryState('stage', parseAsString.withOptions({ history: 'push' }));
  const previewStage = asAssessmentStage(previewParam);
  const preview = isThree && (previewStage !== result.stage || result.source === 'untested') ? previewStage : undefined;
  const stage = learningStage(preview ?? result.stage);
  const localizedStage = t(stage.name.zh, stage.name.en);
  const home = t('/zh/platform', '/platform');
  // Only the 3×3 assessment updates the learning stage.
  const eventName = eventDisplayName(eventId, lang === 'zh');
  const coursesHref = `/platform/courses?puzzle=${encodeURIComponent(eventId)}`;
  const test = useMemo(() => assessmentEvent(eventId), [eventId]);
  const count = test?.count ?? 0;
  const assessmentHref = isThree ? stageAssessmentHref(home) : test ? `/timer?event=${encodeURIComponent(test.event)}&assess=practice` : '';
  // One snapshot drives both the visible stage and the recommendation engine.
  // Never reuse another account's or puzzle's score while switching projects.
  const special = eventId === '333fm' || eventId === '333mbf' ? eventId : undefined;
  const key = owner + ':' + eventId;
  const [snapshot, setSnapshot] = useState<{ key: string; practice?: PracticeStage; special?: SpecialResult }>();
  const local = snapshot?.key === key ? snapshot : undefined;
  useEffect(() => {
    if (preference.loading || isThree || (!special && !test)) return;
    const load = () => setSnapshot({ key,
      practice: test ? readPracticeStage(owner, test) : undefined,
      special: special ? readSpecialAssessment(owner, special) : undefined,
    });
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, [owner, key, preference.loading, isThree, special, test]);
  function selectPractice(manual: number) {
    if (!test || isThree || (getOwnerKey() || 'guest') !== owner) return false;
    const practice = { ...readPracticeStage(owner, test), manual };
    if (!savePracticeStage(owner, test, practice)) return false;
    setSnapshot({ key, practice });
    return true;
  }
  function recordSpecial(value?: SpecialResult) {
    if (!special || (getOwnerKey() || 'guest') !== owner || !saveSpecialAssessment(owner, special, value)) return false;
    setSnapshot({ key, special: value });
    return true;
  }
  const skills = usePlatformSkills(owner, preference.loading ? undefined : eventId);
  const profile = skills.profile;
  const hasStage = isThree && (!!preview || (!result.loading && result.source !== 'untested'));
  const measured = isThree ? result.assessment : local?.practice?.measurement;
  const valid = measured?.solves.some(row => row.penalty !== 'dnf');
  const canSolve = result.source === 'reference' || (result.source === 'assessed' && valid);
  const courseStage = !preview && stage.id === 'first-solve' && canSolve ? learningStage('sub60') : stage;
  const performance: Performance | undefined = preview ? undefined : special ? local?.special : test ? {
    eventId,
    ms: isThree ? result.assessment?.ao5Ms : measured ? assessmentScore(measured.solves, count) : undefined,
    hasValidSolve: valid,
    manualSeconds: isThree ? result.source === 'manual' ? Number(stage.course.query) : undefined : local?.practice?.manual,
  } : undefined;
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
  const recommendations = useHomeCourses({
    eventId: preference.loading ? undefined : eventId,
    stage: hasStage ? courseStage : undefined, performance,
    profile: preview && profile ? { ...profile, skills: {}, method: null } : profile,
    guest: !user, studied: personal.studiedCourseIds, owned: personal.ownedCourses,
    homework: homework.lessons.flat(), records: personal.records,
    pending: (!profile && !skills.error) || (isThree ? result.loading : Boolean(test || special) && !local)
      || personal.loading || homework.loading,
  });
  const { catalogCount, previewCount } = recommendations;
  const pendingHomework = homework.selected.some(row => !row.completed);
  const hasHomework = homework.selected.length > 0;
  const checkin = useCheckin(owner, today, Boolean(user) && hasHomework, homework.completedToday, Boolean(preview));
  const status = checkin ? t(`连续打卡 ${checkin.current} 天`, `${checkin.current}-day streak`) : undefined;
  const onboarding = !pendingHomework && (!isThree || result.source === 'untested') && !course && !personal.institutional && !preview;
  const lesson = available.find(row => row.id === lessonId);
  const lessonTitle = lesson && platformLessonTitle(lesson, t);
  const resume = !preview && !hasHomework && !homework.loading && course && typeof lessonId === 'string';
  const showAgenda = preview || hasHomework || homework.failed || personal.failed || personal.institutional || resume;
  const showIntro = onboarding && !showAgenda;
  const hour = now?.getHours() ?? 12;
  const greeting = hour < 12 ? t('早上好', 'Good morning') : hour < 18 ? t('下午好', 'Good afternoon') : t('晚上好', 'Good evening');
  const weekday = now && new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', { weekday: 'short' }).format(now);

  return <div className="platform-landing study-home">
    <header className="study-greeting" data-guest={!user || undefined}>
      <h1 className={!user ? 'sr-only' : undefined}>{user ? `${greeting}${t('，', ', ')}${user.name}` : onboarding && test ? t(`从测 ${count} 把开始`, `Start with ${count} solves`) : t('我的学习', 'My learning')}</h1>
      <div className="study-focus">
        <PracticeEventPicker {...preference} saving={preference.saving || result.saving} select={event => {
          if (event !== eventId && previewParam) void setPreview(null);
          preference.select(event);
        }} />
        {today && <time dateTime={today}>{today} {weekday}</time>}
      </div>
      {user ? <AppLink className="platform-home-secondary" href="/platform/account/courses" prefetch={false}>
        {t('我的课程', 'My courses')}<ArrowRight aria-hidden />
      </AppLink> : <AppLink className="platform-home-secondary" href={`/account${nextQuery(home)}`} prefetch={false}>
        {t('登录后同步课程', 'Sign in to sync courses')}<ArrowRight aria-hidden />
      </AppLink>}
    </header>
    <div className="study-first" data-preview={preview || undefined} data-onboarding={showIntro || undefined}>
      {showAgenda && <div className="study-agenda">
        {preview ? <div className="study-preview" role="status">
          {t(`正在预览「${localizedStage}」，不会改变你的阶段`, `Previewing ${localizedStage}. Your stage stays the same.`)}
          <button type="button" className="platform-home-secondary" onClick={() => void setPreview(null)}>{t('回到我的阶段', 'Back to my stage')}</button>
        </div> : <>
          {personal.failed && <div className="platform-task-retry" role="status">
            {t('学习进度暂时无法读取', 'Your learning progress is temporarily unavailable.')}
            <button type="button" className="platform-text-button" onClick={personal.retry}>{t('重试', 'Retry')}</button>
          </div>}
          {homework.failed && <RetryTask retry={homework.retry} />}
          {hasHomework && <LessonHomework homework={homework} pending={pendingHomework} status={status} />}
          {resume && <h2>{t('当前课程', 'Current course')}</h2>}
          {resume && <AppLink prefetch={false} className="study-task platform-home-lesson" data-lesson="" href={platformCourseLessonHref(course.id, lessonId)}>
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
      {special ? <SpecialAssessment key={key} eventId={special} result={local?.special}
        loading={!local || !!preference.loading} onboarding={showIntro} onChange={recordSpecial} />
        : <StageSummary key={key} eventId={eventId} test={test} local={local?.practice} onPracticeSelect={selectPractice}
        result={isThree ? result : undefined} loading={!!preference.loading || (isThree && result.loading)}
        promoted={isThree ? result.promoted : undefined} preview={preview}
        onSelect={async id => { if (await result.selectStage(id) && previewParam) void setPreview(null); }}
        canSolve={knows(profile?.skills.solve)} onboarding={showIntro} assessmentHref={assessmentHref} onBeginner={() => { void setPreview(null); }} />}
    </div>
    <nav className="study-shortcuts" aria-label={t('学习资源', 'Learning resources')}>
      <SkillSummary state={skills} savingProject={preference.saving} />
      <AppLink className="study-resource-link" href={coursesHref} prefetch={false}>
        <BookOpen aria-hidden />
        <h2>{t(`${eventName}课程`, `${eventName} courses`)}</h2>
        <span className="study-resource-facts">
          {catalogCount == null ? t('浏览本项目课程', 'Browse courses for this puzzle')
            : catalogCount === 0 ? t('暂无上架课程', 'No courses available yet')
            : t(`共 ${catalogCount} 门`, catalogCount === 1 ? '1 course' : `${catalogCount} courses`)}
          {!!previewCount && <span>{t(`${previewCount} 门可试听`, `${previewCount} with free previews`)}</span>}
        </span>
        <span className="platform-home-secondary">{t('查看', 'View')}<ArrowRight aria-hidden /></span>
      </AppLink>
    </nav>
    <StageCourses skills={preview || !profile ? undefined : skills} {...recommendations} ownedCourses={personal.ownedCourses} />
    <HomeExplore guestCompleted={recommendations.guestCompleted} now={now} eventId={eventId} profile={profile} courses={recommendations.courses}
      currentCourse={resume ? course.id : homework.selected[0]?.courseId} owned={personal.ownedCourses} />
  </div>;
}
