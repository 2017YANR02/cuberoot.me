'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { ChartNoAxesColumn, ChevronRight } from '@app-foundation/icons/lucide';
import { useCallback } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import AppLink from '@/components/AppLink';
import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';
import { MutationMessage, TeachingPagination, useTeachingPage } from '@/components/teaching/TeachingUi';
import { useT } from '@/hooks/useT';
import { listLearnerTeachingWeeklyReports } from '@/lib/teaching-saas-api';

const PAGE_SIZE = 25;

export default function LearnerReportsPage() {
  const params = useParams<{ orgSlug: string; studentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <LearnerWorkspace orgSlug={params.orgSlug} studentId={params.studentId}>
      {() => <ReportsContent orgSlug={params.orgSlug} studentId={params.studentId} page={page} />}
    </LearnerWorkspace>
  );
}

function ReportsContent({ orgSlug, studentId, page }: { orgSlug: string; studentId: string; page: number }) {
  const t = useT();
  const loader = useCallback(
    () => listLearnerTeachingWeeklyReports(orgSlug, studentId, page, PAGE_SIZE),
    [orgSlug, page, studentId],
  );
  const reports = useTeachingPage(loader);
  const baseHref = `/learn/${orgSlug}/students/${studentId}/reports`;

  return (
    <>
      <h2>{t('学习周报', 'Weekly reports')}</h2>
      {reports.loading ? <ClientLoadStatus label={{ zh: '正在加载周报…', en: 'Loading weekly reports…' }} /> : reports.error ? (
        <MutationMessage message={reports.error} error retry={reports.reload} />
      ) : !reports.result?.items.length ? (
        <p className="school-empty"><ChartNoAxesColumn size={32} aria-hidden />
          {t('还没有收到周报。老师发来后，你可以在这里查看每周的学习情况。', 'No reports yet. Your teacher’s weekly updates will appear here.')}
        </p>
      ) : (
        <div className="teaching-list">
          {reports.result.items.map((report) => (
            <AppLink className="teaching-row teaching-row-link" href={`${baseHref}/${report.id}`} prefetch={false} key={report.id}>
              <div className="teaching-row-main">
                <div className="teaching-row-title">{report.weekStart} – {report.weekEnd}</div>
                <div className="teaching-row-meta">{report.publishedByDisplayNameSnapshot}</div>
              </div>
              <ChevronRight size={18} aria-hidden />
            </AppLink>
          ))}
        </div>
      )}
      {reports.result && <TeachingPagination page={reports.result.page} pageSize={reports.result.pageSize} total={reports.result.total} baseHref={baseHref} />}
    </>
  );
}
