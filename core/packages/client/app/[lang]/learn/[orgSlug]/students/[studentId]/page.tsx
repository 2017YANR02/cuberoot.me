'use client';

import { titleIncludesRules } from '@/lib/teaching/smart-cube-label';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { CalendarDays, ChartNoAxesColumn, ChevronRight, ClipboardCheck, MessageSquare, Timer } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';
import { entityStatusLabel, MutationMessage, useTeachingPage } from '@/components/teaching/TeachingUi';
import TrainingWindow, { trainingAvailability } from '@/components/teaching/TrainingWindow';
import { useScheduleRefresh } from '@/components/teaching/useScheduleRefresh';
import { useT } from '@/hooks/useT';
import { lessonRange } from '@/lib/teaching/lesson-time';
import { practiceCount, smartCubeProgress, trainingSourceLabel, trainingToolHref } from '@/lib/teaching-training';
import {
  listLearnerTeachingLessonFeedback, listLearnerTeachingSessions, listLearnerTeachingWeeklyReports,
  listSelfTeachingTrainingAssignments,
} from '@/lib/teaching-saas-api';

// The two lists are newest first, including future starts. Match the first page
// opened by each preview without paging through the learner's entire history.
const PREVIEW_PAGE_SIZE = 25;

function usePreviewClock(boundaries: number[]) {
  const [now, setNow] = useState(Date.now);
  const next = Math.min(...boundaries.filter(time => time > now));
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timeout = window.setTimeout(() => setNow(Date.now()), Math.min(next - Date.now(), 2_147_483_647));
    return () => window.clearTimeout(timeout);
  }, [next, now]);
  useEffect(() => {
    function sync() { if (!document.hidden) setNow(Date.now()); }
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return now;
}

export default function LearnerOverviewPage() {
  const { orgSlug, studentId } = useParams<{ orgSlug: string; studentId: string }>();
  return <LearnerWorkspace orgSlug={orgSlug} studentId={studentId}>
    {(_, isSelf) => <Overview orgSlug={orgSlug} studentId={studentId} isSelf={isSelf} />}
  </LearnerWorkspace>;
}

function Preview({ label, href, icon: Icon, source, children, action }: {
  label: string;
  href: string;
  icon: typeof Timer;
  source?: { error: string; loading: boolean; reload: () => void };
  children: ReactNode;
  action?: ReactNode;
}) {
  return <section className="school-preview">
    <AppLink className="teaching-tool-link" href={href} prefetch={false}>
      <Icon size={20} aria-hidden />
      <span><strong>{label}</strong>
        {!source?.loading && !source?.error && <small>{children}</small>}
      </span>
      <ChevronRight size={17} aria-hidden />
    </AppLink>
    {source?.loading ? <ContentSkeleton variant="list" rows={1} /> : source?.error
      ? <MutationMessage message={source.error} error retry={source.reload} /> : action}
  </section>;
}

// Mount only for a verified self relationship. Use the same time gate and tool link as the full assignment.
function MyPractice({ orgSlug }: { orgSlug: string }) {
  const t = useT();
  const tasks = useTeachingPage(useCallback(() => listSelfTeachingTrainingAssignments(orgSlug, 1, PREVIEW_PAGE_SIZE), [orgSlug]));
  const rows = tasks.result?.items ?? [];
  const now = usePreviewClock(rows.flatMap(({ assignment }) => assignment.status === 'published'
    ? [Date.parse(assignment.startsAt), Date.parse(assignment.endsAt ?? '')] : []));
  const item = rows.find(row => !row.target.progress?.completed && trainingAvailability(row.assignment, now) === 'active')
    ?? rows.find(row => trainingAvailability(row.assignment, now) === 'active')
    ?? rows.findLast(row => trainingAvailability(row.assignment, now) === 'upcoming')
    ?? rows[0];
  const smart = item && 'smartCubeTask' in item.templateVersion.toolConfig;
  const language = t('zh', 'en') === 'zh' ? 'zh' : 'en';
  return <Preview label={t('我的作业', 'My homework')} href={`/training/${orgSlug}`} icon={Timer} source={tasks}
    action={item && <div className="school-practice-start">
      <TrainingWindow assignment={item.assignment}>
        <AppLink className="btn-primary" prefetch={false}
          href={trainingToolHref(item.templateVersion.source, orgSlug, item.assignment.id, item.templateVersion.toolConfig, item.target.speedCoverage)}>
          {smart ? (item.target.progress?.completed ?? (item.assignment.scheduleKind === 'once' && Number(item.target.evidenceCount) >= item.assignment.expectedCount))
            ? t('查看达标结果', 'View result') : t('智能魔方训练', 'Smart cube practice')
            : Number(item.target.evidenceCount) ? t('继续练习', 'Continue practice') : t('开始练习', 'Start practice')}
        </AppLink>
      </TrainingWindow>
    </div>}>
    {item ? <>{item.assignment.title}
      <span className="work-facts">
        {smart ? <>
          {!titleIncludesRules(item.assignment.title, item.templateVersion.toolConfig, language) &&
            <span>{trainingSourceLabel(item.templateVersion.source, language, item.templateVersion.toolConfig)}</span>}
          {item.assignment.scheduleKind === 'daily' && item.target.progress
            ? <span>{t(`今日达标 ${item.target.progress.count} / ${item.assignment.expectedCount} 把`,
              `Today: ${item.target.progress.count} / ${item.assignment.expectedCount} qualified`)}</span>
            : <span>{smartCubeProgress(item.assignment, language, item.target.evidenceCount)}</span>}
        </> : <span>{item.assignment.scheduleKind === 'daily'
          ? item.target.progress
            ? t(`今日 ${item.target.progress.count} / ${item.assignment.expectedCount} 次`, `Today: ${item.target.progress.count} / ${item.assignment.expectedCount} attempts`)
            : t(`每天 ${item.assignment.expectedCount} 次，累计 ${item.target.evidenceCount} 次`, `${item.assignment.expectedCount} per day, ${item.target.evidenceCount} in total`)
          : practiceCount(Number(item.target.evidenceCount), item.assignment.expectedCount, false, language)}</span>}
        {tasks.result && tasks.result.total > 1 && <span>{t(`共 ${tasks.result.total} 份作业`, `All ${tasks.result.total} assignments`)}</span>}
        {item.target.latestReviewStatus && <span>{entityStatusLabel(item.target.latestReviewStatus, t)}</span>}
      </span>
    </> : t('还没有作业', 'No homework yet')}
  </Preview>;
}

function Overview({ orgSlug, studentId, isSelf }: { orgSlug: string; studentId: string; isSelf: boolean }) {
  const t = useT();
  const baseHref = `/learn/${orgSlug}/students/${studentId}`;
  const refresh = useScheduleRefresh(orgSlug);
  const sessions = useTeachingPage(useCallback(() => listLearnerTeachingSessions(orgSlug, studentId, 1, PREVIEW_PAGE_SIZE),
    [orgSlug, studentId, refresh]));
  const reports = useTeachingPage(useCallback(() => listLearnerTeachingWeeklyReports(orgSlug, studentId, 1, 1), [orgSlug, studentId]));
  const feedback = useTeachingPage(useCallback(() => listLearnerTeachingLessonFeedback(orgSlug, studentId, 1, 1), [orgSlug, studentId]));
  const report = reports.result?.items[0];
  const rows = sessions.result?.items ?? [];
  const now = usePreviewClock(rows.map(row => Date.parse(row.endsAt)));
  const lesson = rows.find(row => row.status === 'in_progress')
    ?? rows.find(row => row.status === 'scheduled' && row.activeLeaveRequest?.status === 'pending')
    ?? rows.findLast(row => row.status === 'scheduled' && Date.parse(row.endsAt) > now)
    ?? rows.find(row => row.status !== 'cancelled')
    ?? rows[0];
  const summary = feedback.result?.items[0]?.summary;
  const showLessonFirst = !isSelf || lesson?.status === 'in_progress'
    || (lesson?.status === 'scheduled' && lesson.activeLeaveRequest?.status === 'pending');
  const schedule = <Preview href={`${baseHref}/sessions`} label={t('课表与请假', 'Schedule and leave requests')} icon={CalendarDays} source={sessions}>
    {lesson ? <>{lesson.title}
      <span className="work-facts">
        <span>{lessonRange(lesson, t)}</span>
        <span>{entityStatusLabel(lesson.status, t)}</span>
        {sessions.result && sessions.result.total > 1 && <span>{t(`共 ${sessions.result.total} 节课`, `${sessions.result.total} lessons`)}</span>}
        {lesson.activeLeaveRequest?.status === 'pending' && <span data-state="pending">{t('请假待审批', 'Leave pending')}</span>}
        {lesson.activeLeaveRequest?.status === 'approved' && <span data-state="approved">{t('请假已批准', 'Leave approved')}</span>}
      </span>
    </> : t('还没有排课', 'No lessons scheduled')}
  </Preview>;
  return <>
    <h2>{isSelf ? t('我的学习', 'My learning') : t('孩子的课表与请假', "Your child's schedule")}</h2>
    <div className="school-priorities">
      {showLessonFirst && schedule}
      {isSelf && <MyPractice orgSlug={orgSlug} />}
      {!showLessonFirst && schedule}
    </div>
    {!isSelf && <p className="teaching-help">{t('你可以代孩子请假。做作业时，请用孩子自己的账号登录。', 'You can request leave for your child. They need to sign in with their own account to do homework.')}</p>}
    <h2>{t('反馈与沟通', 'Feedback and messages')}</h2>
    <Preview href={`${baseHref}/feedback`} label={t('课后反馈', 'Lesson feedback')} icon={ClipboardCheck} source={feedback}>
      {summary || t('还没有收到老师的反馈', 'No published feedback yet')}
    </Preview>
    <Preview href={`${baseHref}/reports`} label={t('学习周报', 'Weekly reports')} icon={ChartNoAxesColumn} source={reports}>
      {report ? `${report.weekStart} – ${report.weekEnd}` : t('还没有收到周报', 'No published reports yet')}
    </Preview>
    <Preview href={`${baseHref}/messages`} label={t('家校消息', 'Messages')} icon={MessageSquare}>
      {t('给老师发消息或查看回复', 'Contact a teacher or continue a conversation')}
    </Preview>
  </>;
}
