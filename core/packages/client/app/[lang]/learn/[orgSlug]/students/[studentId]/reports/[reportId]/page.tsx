'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { schoolZoneLabel } from '@/lib/teaching/lesson-time';
import MoreToggle from '@/components/MoreToggle';
import { teachingDateTime } from '@/components/teaching/TeachingUi';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { TeachingLearnerWeeklyReport } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';
import { MutationMessage, teachingErrorMessage, teachingRoleLabel } from '@/components/teaching/TeachingUi';
import WeeklyReportSections, { teachingVisibilityLabel } from '@/components/teaching/WeeklyReportSections';
import { useT } from '@/hooks/useT';
import { getLearnerTeachingWeeklyReport } from '@/lib/teaching-saas-api';

export default function LearnerReportDetailPage() {
  const params = useParams<{ orgSlug: string; studentId: string; reportId: string }>();
  return (
    <LearnerWorkspace orgSlug={params.orgSlug} studentId={params.studentId}>
      {() => <ReportContent orgSlug={params.orgSlug} studentId={params.studentId} reportId={params.reportId} />}
    </LearnerWorkspace>
  );
}

function ReportContent({ orgSlug, studentId, reportId }: { orgSlug: string; studentId: string; reportId: string }) {
  const t = useT();
  const [report, setReport] = useState<TeachingLearnerWeeklyReport | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setReport(await getLearnerTeachingWeeklyReport(orgSlug, studentId, reportId));
      setError('');
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    }
  }, [orgSlug, reportId, studentId, t]);
  useEffect(() => { void load(); }, [load]);

  if (error) return <MutationMessage message={error} error retry={load} />;
  if (report && !report.aggregate) return <MutationMessage message={t('周报详情暂不可用。', 'Report details are unavailable.')} error retry={load} />;
  if (!report?.aggregate) return <ClientLoadStatus label={{ zh: '正在加载每周报告…', en: 'Loading weekly report…' }} />;

  return (
    <div className="school-week-page">
      <AppLink href={`/learn/${orgSlug}/students/${studentId}/reports`} prefetch={false}>{t('全部周报', 'All weekly reports')}</AppLink>
      <div className="school-week-heading">
        <h2>{t('学习周报', 'Weekly report')}</h2>
        <span>{report.publishedByDisplayNameSnapshot}</span>
      </div>
      <p>{report.weekStart} – {report.weekEnd}</p>

      <WeeklyReportSections aggregate={report.aggregate} teacherSummary={report.teacherSummary} nextWeekPlan={report.nextWeekPlan} />
      <details className="school-week-info">
        <MoreToggle as="summary">{t('周报信息', 'Report details')}</MoreToggle>
        <dl className="school-week-facts">
          <div><dt>{t('版本', 'Revision')}</dt><dd>{report.revision}</dd></div>
          <div><dt>{t('查看范围', 'Audience')}</dt><dd>{teachingVisibilityLabel(report.visibility, t)}</dd></div>
          <div><dt>{t('发布人', 'Published by')}</dt><dd>{report.publishedByDisplayNameSnapshot}　{teachingRoleLabel(report.publishedByRoleSnapshot, t)}</dd></div>
          <div><dt>{t('发布时间', 'Published at')}</dt><dd>{teachingDateTime(report.publishedAt)}</dd></div>
        </dl>
        <p>{t('统计时间', 'Report time zone')} {schoolZoneLabel(report.timezoneSnapshot, t)}</p>
      </details>
    </div>
  );
}
