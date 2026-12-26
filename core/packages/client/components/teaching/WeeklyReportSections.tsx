'use client';

import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import MoreToggle from '@/components/MoreToggle';
import type {
  TeachingWeeklyReportAggregate,
  TeachingWeeklyReportVisibility,
  TrainingEvidenceSource,
} from '@cuberoot/shared/teaching';
import './weekly-report.css';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { entityStatusLabel, trainingActivityLabel, trustLevelLabel } from './TeachingUi';

export function teachingVisibilityLabel(visibility: TeachingWeeklyReportVisibility, t: ReturnType<typeof useT>): string {
  const labels: Record<TeachingWeeklyReportVisibility, [string, string]> = {
    staff_only: ['仅教职员工', 'Staff only'],
    student: ['学员', 'Student'],
    student_and_guardians: ['学员与监护人', 'Student and guardians'],
  };
  return t(labels[visibility][0], labels[visibility][1]);
}

function trainingSourceLabel(source: TrainingEvidenceSource, t: ReturnType<typeof useT>): string {
  const labels: Record<TrainingEvidenceSource, [string, string]> = {
    timer: ['计时器', 'Timer'],
    predict: [SITE_DIRECTORY_TEXTS.predict.zh, SITE_DIRECTORY_TEXTS.predict.en],
    'alg-trainer': ['公式训练', 'Algorithm trainer'],
  };
  return t(labels[source][0], labels[source][1]);
}

function reportCount(count: number | string, singular: string, plural = singular + 's') {
  return count + ' ' + (Number(count) === 1 ? singular : plural);
}

function formatDuration(durationMs: string, t: ReturnType<typeof useT>): string {
  const value = Number(durationMs);
  if (!Number.isFinite(value) || value < 0) return `${durationMs} ms`;
  const minutes = value / 60_000;
  const displayed = minutes >= 10 ? Math.round(minutes).toString() : minutes.toFixed(1);
  return t(`${displayed} 分钟`, `${displayed} min`);
}

interface Props {
  aggregate: TeachingWeeklyReportAggregate;
  teacherSummary: string;
  nextWeekPlan: string;
  assignmentHref?: (assignmentId: string) => string;
}

export default function WeeklyReportSections({ aggregate, teacherSummary, nextWeekPlan, assignmentHref }: Props) {
  const t = useT();
  const { attendance, credits, training, assignments, lessonFeedback } = aggregate;

  const reached = attendance.presentCount + attendance.lateCount;
  const topics = [
    [t('到课次数', 'Attended'), reached],
    [t('练习天数', 'Practice days'), training.activeDayCount],
    [t('练习次数', 'Attempts'), training.evidenceCount],
  ] as const;

  return <div className="school-week">
    <dl className="school-week-overview">
      {topics.map(([label, number]) => <div key={label}><dt>{label}</dt><dd>{number}</dd></div>)}
    </dl>
    {(teacherSummary || nextWeekPlan) && <div className="school-week-notes">
      {teacherSummary && <section>
        <h2>{t('老师的话', 'From your teacher')}</h2>
        <p className="teaching-rich-text">{teacherSummary}</p>
      </section>}
      {nextWeekPlan && <section>
        <h2>{t('下周练什么', 'Next week')}</h2>
        <p className="teaching-rich-text">{nextWeekPlan}</p>
      </section>}
    </div>}
    {!!lessonFeedback.feedback.length && <details>
      <MoreToggle as="summary">{t('课堂反馈', 'Lesson feedback')} <span>{lessonFeedback.feedback.length}</span></MoreToggle>
      {lessonFeedback.feedback.map(item => <article className="school-week-entry" key={item.feedbackId}>
        <strong>{item.summary}</strong>
        {item.strengths && <p>{t('表现', 'Strengths')}　{item.strengths}</p>}
        {item.challenges && <p>{t('改进', 'Challenges')}　{item.challenges}</p>}
        {item.nextGoals && <p>{t('目标', 'Goals')}　{item.nextGoals}</p>}
        {assignmentHref && <small>{t('第 ' + item.revision + ' 版', 'Revision ' + item.revision)}　{teachingVisibilityLabel(item.visibility, t)}</small>}
      </article>)}
    </details>}
    {!!assignments.assignments.length && <details>
      <MoreToggle as="summary">{t('作业进度', 'Practice assignments')} <span>{assignments.assignmentCount}</span></MoreToggle>
      {assignments.assignments.map(item => {
        const content = <>
          <strong>{item.title}</strong>
          <small>
            {item.scheduleKind === 'daily'
              ? t('每天目标 ' + item.expectedCount + ' 次', 'Daily goal ' + item.expectedCount)
              : t('目标 ' + item.expectedCount + ' 次', 'Goal ' + item.expectedCount)}
           　{t('任务累计 ' + item.evidenceCount + ' 次', reportCount(item.evidenceCount, 'attempt') + ' to date')}
           　{entityStatusLabel(item.status, t)}
          </small>
        </>;
        return assignmentHref ? <AppLink className="school-week-entry" href={assignmentHref(item.assignmentId)}
          prefetch={false} key={item.assignmentId}>{content}</AppLink>
          : <article className="school-week-entry" key={item.assignmentId}>{content}</article>;
      })}
    </details>}
    {training.evidenceCount !== '0' && <details>
      <MoreToggle as="summary">{t('练习详情', 'Practice details')} <span>{formatDuration(training.durationMs, t)}</span></MoreToggle>
      <p>{t('共成功 ' + training.successCount + ' 次', reportCount(training.successCount, 'successful attempt'))}</p>
      {training.dimensions.map(item => <article className="school-week-entry" key={[item.source, item.activity, item.trustLevel].join(':')}>
        <strong>{trainingSourceLabel(item.source, t)}</strong>
        <small>{trainingActivityLabel(item.activity, t)}　{t('练习 ' + item.evidenceCount + ' 次，成功 ' + item.successCount + ' 次',
          reportCount(item.evidenceCount, 'attempt') + ', ' + item.successCount + ' successful')}　{formatDuration(item.durationMs, t)}</small>
        {assignmentHref && <small>{trustLevelLabel(item.trustLevel, t)}</small>}
      </article>)}
    </details>}
    {!!attendance.sessionCount && <details>
      <MoreToggle as="summary">{t('出勤详情', 'Attendance details')} <span>{t('共 ' + attendance.sessionCount + ' 节课', reportCount(attendance.sessionCount, 'lesson'))}</span></MoreToggle>
      <dl className="school-week-facts">
        <div><dt>{t('已完成课次', 'Completed lessons')}</dt><dd>{attendance.completedSessionCount}</dd></div>
        <div><dt>{t('出席', 'Present')}</dt><dd>{attendance.presentCount}</dd></div>
        <div><dt>{t('迟到', 'Late')}</dt><dd>{attendance.lateCount}</dd></div>
        <div><dt>{t('请假', 'Excused')}</dt><dd>{attendance.excusedCount}</dd></div>
        <div><dt>{t('缺席', 'Absent')}</dt><dd>{attendance.absentCount}</dd></div>
      </dl>
    </details>}
    {!!credits.ledgerEntryCount && <details>
      <MoreToggle as="summary">{t('课时变动', 'Credit activity')} <span>{t(credits.ledgerEntryCount + ' 笔', reportCount(credits.ledgerEntryCount, 'entry', 'entries'))}</span></MoreToggle>
      <dl className="school-week-facts">
        <div><dt>{t('增加', 'Added')}</dt><dd>{credits.creditedCredits}</dd></div>
        <div><dt>{t('消耗', 'Used')}</dt><dd>{credits.consumedCredits}</dd></div>
        <div><dt>{t('净变化', 'Net change')}</dt><dd>{credits.netCreditDelta}</dd></div>
      </dl>
      <p className="org-help">{t('统计可能包含按节和按分钟的课包，实际余量请以课包记录为准。', 'Totals may combine lessons and minutes. Check each package for its balance.')}</p>
    </details>}
    {!attendance.sessionCount && training.evidenceCount === '0' && <p className="org-help">
      {t('本周没有上课或练习记录。', 'No lessons or practice were recorded this week.')}
    </p>}
  </div>;
}
