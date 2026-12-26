'use client';

import { useEffect, useMemo, useState } from 'react';
import type { AssessmentStage } from '@cuberoot/shared/timer/stage-assessment';
import { BookOpen, CalendarCheck, ChevronRight, Play } from '@app-foundation/icons/lucide';
import { eventDisplayName } from '@/lib/wca-events';
import type { Signals } from './home/entry-signals';
import { SkillSummary } from './home/SkillSummary';
import { usePlatformSkills } from './home/usePlatformSkills';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { getOwnerKey, useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { courseCatalogDetails, courseLessonAccess, platformLessonTitle } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { localizePlatformEntity } from '@/lib/platform-gateway';
import { learningStage } from '@/lib/platform-learning-path';
import { platformLearningRequest, platformLessonHasVideo } from '@/lib/platform-learning';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import {
  asAssessmentStage, assessmentEvent, assessmentScore, readPracticeStage, savePracticeStage, stageAssessmentHref,
  type PracticeStage,
} from '@/lib/platform-stage-assessment';
import { readSpecialAssessment, saveSpecialAssessment, type SpecialResult } from '@/lib/platform-special-assessment';
import { SpecialAssessmentButton } from './home/SpecialAssessment';
import type { Performance } from './home/recommendation-level';
import { checkInOnce } from '@/lib/platform-today';
import { HomeExplore, StageCourses, useHomeCourses } from './home/HomeExplore';
import { PracticeEventPicker, type usePracticeEvent } from './home/PracticeEvent';
import { LessonHomework, RetryTask, useTodayHomework } from './PlatformLessonTask';
import { StageSummary } from './home/StageSummary';
import { StudyLessonThumbnail } from './home/StudyLessonThumbnail';
import { useStageEstimate } from './home/useStageEstimate';
import { useHomeStage } from './home/useHomeStage';
import { usePlatformLearningState } from './home/usePlatformLearningState';
import './home/platform-home.css';

type Checkin = { today: string; current: number; checkedToday: boolean };

// Only the local day and the greeting depend on this clock. Event start
// times are handled independently by the upcoming-events list.
function useStudyClock() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const current = new Date();
      const hour = current.getHours();
      const next = new Date(current).setHours(hour < 12 ? 12 : hour < 18 ? 18 : 24, 0, 0, 0);
      timer = window.setTimeout(update, next - current.getTime());
      setNow(current);
    };
    update();
    window.addEventListener('focus', update);
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', update); };
  }, []);
  return now;
}

function useCheckin(owner: string, today: string, signedIn: boolean, complete: boolean) {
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
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function submit() {
    if (!signedIn || !complete || checkin?.checkedToday !== false || owner !== getOwnerKey() || saving) return;
    setSaving(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      await checkInOnce(owner, today, () => {
        if (owner !== getOwnerKey()) throw new Error('Session changed');
        return platformLearningRequest('/me/checkins', { timezone, localDate: today });
      });
      setData({ owner, value: { today, current: checkin.current + 1, checkedToday: true } });
    } catch { setFailed(true); }
    finally { setSaving(false); }
  }
  return { checkin, submit, saving, failed };
}

type LandingProps = {
  preference: ReturnType<typeof usePracticeEvent>;
  previewStage?: AssessmentStage;
  onExitPreview(): void;
  guestResume?: Signals['guestResume'];
};

export function PlatformLanding({ preference, previewStage, onExitPreview, guestResume }: LandingProps) {
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const owner = useOwnerKey() || 'guest';
  const { eventId } = preference;
  const isThree = eventId === '333';
  const personal = usePlatformLearningState(user, eventId);
  const key = owner + ':' + eventId;
  const [draft, setDraft] = useState<{ key: string; id: string }>();
  const preview = isThree ? previewStage : undefined;
  const manualPreview = !preview && draft?.key === key ? draft.id : undefined;
  const result = useHomeStage(owner, Boolean(user), isThree && !preference.loading);
  const now = useStudyClock();
  const today = now ? toLocalIsoDate(now) : '';
  const trialStage = isThree ? asAssessmentStage(manualPreview) : undefined;
  const stage = learningStage(trialStage ?? preview ?? result.stage);
  const localizedStage = t(stage.name.zh, stage.name.en);
  const home = t('/zh/platform', '/platform') + '?puzzle=' + encodeURIComponent(eventId);
  // Only the 3×3 assessment updates the learning stage.
  const eventName = eventDisplayName(eventId, lang === 'zh');
  const coursesHref = `/platform/courses?puzzle=${encodeURIComponent(eventId)}`;
  const test = useMemo(() => assessmentEvent(eventId), [eventId]);
  const count = test?.count ?? 0;
  const assessmentHref = isThree ? stageAssessmentHref(home) : test ? `/timer?event=${encodeURIComponent(test.event)}&assess=practice&return=${encodeURIComponent(home)}` : '';
  // One snapshot drives both the visible stage and the recommendation engine.
  // Never reuse another account's or puzzle's score while switching projects.
  const special = eventId === '333fm' || eventId === '333mbf' ? eventId : undefined;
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
  const measured = isThree ? result.assessment : local?.practice?.measurement;
  const estimates = useStageEstimate(owner, !preference.loading && !preview ? test : undefined, measured?.measuredAt);
  const estimate = !manualPreview && !preview ? estimates.estimate : undefined;
  const startAtBeginning = estimate?.kind === 'beginner' || estimate?.kind === 'unsure';
  const hasStage = isThree && (!!trialStage || !!preview || (!result.loading && result.source !== 'untested'));
  const valid = measured?.solves.some(row => row.penalty !== 'dnf');
  const canSolve = result.source === 'reference' || (result.source === 'assessed' && valid);
  const courseStage = !trialStage && !preview && stage.id === 'first-solve' && canSolve ? learningStage('sub60') : stage;
  const ms = isThree ? result.assessment?.ao5Ms : measured ? assessmentScore(measured.solves, count) : undefined;
  const manualSeconds = isThree ? (trialStage || result.source === 'manual') ? Number(stage.course.query) : undefined
    : manualPreview != null ? Number(manualPreview) : local?.practice?.manual;
  const performance = useMemo<Performance | undefined>(() => preview ? undefined : special ? local?.special
    : estimate ? { eventId, estimate: estimate.kind, manualSeconds: estimates.target }
    : test ? { eventId, ms, hasValidSolve: valid, manualSeconds } : undefined,
  [preview, special, local?.special, estimate, estimates.target, test, eventId, ms, valid, manualSeconds]);
  const guest = !user ? guestResume : undefined;
  const course = guest?.course ?? (personal.failed ? undefined : personal.course);
  const directory = personal.detail?.data ?? course?.data;
  const lessonRows = Array.isArray(directory?.lessons) ? directory.lessons.map(commerceRecord) : [];
  const { canWatch } = courseLessonAccess(directory ?? {});
  const available = lessonRows.filter(row => typeof row.id === 'string' && canWatch(row.id, row.accessScope));
  const availableIds = new Set(available.map(row => row.id));
  // History can outlive a lesson or its grant. Never turn a historical ID into a link on its own.
  const recent = personal.records.find(record => record.data?.courseId === course?.id
    && record.data?.status === 'in_progress' && availableIds.has(record.data.lessonId ?? record.id));
  const suggestion = course?.data?.continueLessonId;
  const fallback = Array.isArray(directory?.lessons) && !availableIds.has(suggestion)
    ? available[0]?.id : suggestion;
  const lessonId = guest?.lessonId ?? recent?.data?.lessonId ?? recent?.id ?? fallback;
  // Account progress is ordered by the last checkpoint. The homework endpoint
  // independently filters lesson access, even before the course directory loads.
  const studied = personal.records.find(row => row.data?.status === 'in_progress' && row.data.courseId === course?.id)
    ?? personal.records.find(row => row.data?.status === 'in_progress' || row.data?.status === 'completed');
  const studiedId = studied?.data?.lessonId ?? studied?.id;
  const homework = useTodayHomework(user && !preview && !preference.loading ? owner : '', eventId, today,
    typeof studiedId === 'string' ? studiedId : undefined, typeof suggestion === 'string' ? suggestion : undefined);
  const resume = !preview && !preference.loading && course && typeof lessonId === 'string';
  const recommendationProfile = useMemo(() => preview && profile ? { ...profile, skills: {}, method: null } : profile, [preview, profile]);
  const assignments = useMemo(() => homework.lessons.flat(), [homework.lessons]);
  const recommendations = useHomeCourses({
    eventId: preference.loading ? undefined : eventId,
    stage: !estimate && hasStage ? courseStage : undefined, performance,
    beginnerOnly: startAtBeginning || trialStage === 'first-solve',
    profile: recommendationProfile,
    // A trial can still be recommended for enrollment. Owned courses already shown above need no second CTA.
    currentCourseId: resume && personal.ownedCourses?.has(course.id) ? course.id : undefined,
    guest: !user, studied: personal.studiedCourseIds, owned: personal.ownedCourses,
    homework: assignments, records: personal.records,
    pending: (!profile && !skills.error) || personal.loading || homework.loading
      || (isThree ? result.loading : Boolean(test || special) && !local),
  });
  const { catalogCount, previewCount } = recommendations;
  const pendingHomework = homework.selected.some(row => !row.completed);
  const hasHomework = homework.selected.length > 0;
  const { checkin, submit, failed, saving } = useCheckin(owner, today, Boolean(user) && hasHomework, homework.completedToday);
  const status = checkin && checkin.current > 0 ? t(`连续打卡 ${checkin.current} 天`, `${checkin.current}-day streak`) : undefined;
  const lesson = available.find(row => row.id === lessonId);
  const lessonTitle = lesson && platformLessonTitle(lesson, t);
  const cover = resume ? courseCatalogDetails(personal.detail ?? course) : undefined;
  const assignment = homework.selected[0];
  const sameLesson = resume && assignment?.courseId === course.id && assignment.lessonId === lessonId;
  const showAgenda = hasHomework || homework.failed || personal.failed || !!personal.retrySchool || personal.institutional || resume;
  const completedOnly = hasHomework && !resume && !personal.institutional && assignments.every(task => task.completed);
  const hour = now?.getHours() ?? 12;
  const greeting = hour < 12 ? t('早上好', 'Good morning') : hour < 18 ? t('下午好', 'Good afternoon') : t('晚上好', 'Good evening');
  const weekday = useMemo(() => now && new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', { weekday: 'short' }).format(now), [lang, now]);

  const stagePanel = special
    ? <SpecialAssessmentButton key={key} eventId={special} result={local?.special}
      loading={!local || !!preference.loading} onChange={recordSpecial} />
    : <StageSummary key={key} eventId={eventId} test={test} local={local?.practice} onPracticeSelect={selectPractice}
      result={isThree ? result : undefined} loading={!!preference.loading || (isThree && result.loading)}
      promoted={isThree ? result.promoted : undefined} preview={preview}
      draft={manualPreview} onDraft={id => setDraft(id == null ? undefined : { key, id })}
      onSelect={result.selectStage} estimates={estimates}
      assessmentHref={assessmentHref} />;
  const agenda = !preview && showAgenda && <div key="agenda" className="study-agenda" data-paired={resume && hasHomework || undefined}>
    {resume && <section className="study-current" aria-labelledby="study-current-title">
      <div className="study-heading">
        <h2 id="study-current-title">{t('当前课程', 'Current course')}</h2>
        {user && <AppLink className="platform-home-secondary" href="/platform/account/courses" prefetch={false}>
          {t('我的课程', 'My courses')}<ChevronRight aria-hidden />
        </AppLink>}
      </div>
      <AppLink prefetch={false} className="study-task platform-home-lesson study-resume" data-lesson=""
        href={platformCourseLessonHref(course.id, lessonId)}>
        <StudyLessonThumbnail key={lessonId} lessonId={lessonId} courseId={course.id} eventId={eventId}
          coursePoster={cover?.coverUrl ?? cover?.fallbackCoverUrl}
          hasVideo={lesson ? platformLessonHasVideo(lesson) : sameLesson ? assignment.hasVideo : undefined}
          lessonPoster={typeof lesson?.posterUrl === 'string' ? lesson.posterUrl : undefined}
          progressBps={typeof recent?.data?.progressBps === 'number' ? recent.data.progressBps : undefined} />
        <span className="study-task-copy">
          <strong>{localizePlatformEntity(course, lang).title}</strong>
          {lessonTitle && <small>{lessonTitle}</small>}
        </span>
        <span className="btn-primary study-resume-action">
          <Play size={16} aria-hidden />{guest ? t('继续试看', 'Resume preview')
            : personal.studiedCourseIds.has(course.id) ? t('继续学习', 'Resume lesson') : t('开始学习', 'Start learning')}
        </span>
      </AppLink>
      {personal.trialOnly && <AppLink className="platform-home-secondary" href="/platform/account/invites">
        {t('有兑换码？解锁完整课程', 'Have a code? Unlock the full course')}
      </AppLink>}
    </section>}
    {hasHomework && <div className="study-homework">
      <LessonHomework homework={homework} pending={pendingHomework} status={status} currentLesson={!!sameLesson} />
      {homework.completedToday && checkin?.checkedToday === false &&
        <button type="button" disabled={saving} className="platform-button platform-button-primary" onClick={submit}>
          {failed ? t('重试打卡', 'Retry check-in') : t('完成打卡', 'Check in')}
        </button>}
    </div>}
    {personal.institutional && <AppLink className="study-resource-link study-school" href="/learn" prefetch={false}>
      <CalendarCheck aria-hidden />
      <h2>{t('机构学习', 'School learning')}</h2>
      <span className="study-resource-facts">
        {personal.learnerSelf ? t('查看课表与训练任务', 'View schedule and assignments')
          : t('查看课表与反馈', 'View schedule and feedback')}
      </span>
      <span className="platform-home-secondary">{t('查看档案', 'View profiles')}<ChevronRight aria-hidden /></span>
    </AppLink>}
    {personal.failed && <div className="platform-task-retry" role="status">
      {t('学习进度暂时无法读取', 'Your learning progress is temporarily unavailable.')}
      <button type="button" className="platform-text-button" onClick={personal.retry}>{t('重试', 'Retry')}</button>
    </div>}
    {homework.failed && <RetryTask retry={homework.retry} />}
    {personal.retrySchool && <div className="platform-task-retry" role="status">
      {t('机构学习档案暂时无法读取', 'School profiles are unavailable')}
      <button type="button" className="platform-text-button" onClick={personal.retrySchool}>{t('重试', 'Retry')}</button>
    </div>}
  </div>;
  const shortcuts = preference.loading ? <div className="study-shortcuts" aria-hidden>
    <SkeletonBlock /><SkeletonBlock />
  </div> : <nav className="study-shortcuts" aria-label={t('学习资源', 'Learning resources')}>
    <SkillSummary state={skills} puzzle={preference.temporary ? eventId : undefined} savingProject={preference.saving} />
    <AppLink className="study-resource-link" href={coursesHref} prefetch={false}>
      <BookOpen aria-hidden />
      <h2>{t(`${eventName}课程`, `${eventName} courses`)}</h2>
      <span className="study-resource-facts">
        {catalogCount == null ? t('浏览本项目课程', 'Browse courses for this puzzle')
          : catalogCount === 0 ? t('暂无上架课程', 'No courses available yet')
          : t(`共 ${catalogCount} 门`, catalogCount === 1 ? '1 course' : `${catalogCount} courses`)}
        {!!previewCount && <span>{t(`${previewCount} 门可试听`, `${previewCount} with free previews`)}</span>}
      </span>
      <span className="platform-home-secondary"><ChevronRight aria-hidden /></span>
    </AppLink>
  </nav>;
  const courses = <StageCourses skills={preview || !profile ? undefined : skills} {...recommendations}
    ownedCourses={personal.ownedCourses} />;
  const explore = <HomeExplore guestCompleted={recommendations.guestCompleted}
    eventId={eventId} profile={profile} courses={recommendations.courses}
    currentCourse={resume ? course.id : homework.selected[0]?.courseId} owned={personal.ownedCourses} />;

  const heading = user ? greeting + t('，', ', ') + user.name : t('学习中心', 'Learning center');
  return <div className="platform-landing study-home">
    <header className="study-greeting">
      <h1 tabIndex={-1}>{heading}</h1>
      <div className="study-focus">
        <PracticeEventPicker entry {...preference} saving={preference.saving || result.saving} select={event => {
          if (event !== eventId) setDraft(undefined);
          preference.select(event);
        }} />
        {today && <time dateTime={today}>{today} {weekday}</time>}
      </div>
    </header>
    {preview && <div className="study-preview" role="status">
      {t(`正在预览「${localizedStage}」，不会改变你的阶段`, `Previewing ${localizedStage}. Your stage stays the same.`)}
      <button type="button" className="platform-home-secondary" onClick={onExitPreview}>{t('回到我的阶段', 'Back to my stage')}</button>
    </div>}
    {!completedOnly && agenda}
    {courses}
    {completedOnly && agenda}
    <div className="study-tools">
      {shortcuts}
      {stagePanel}
    </div>
    {explore}
  </div>;
}
