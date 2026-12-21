'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { ClipboardCheck } from '@app-foundation/icons/lucide';
import { useCallback } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';
import LessonFeedbackList from '@/components/teaching/LessonFeedbackList';
import { MutationMessage, TeachingPagination, useTeachingPage } from '@/components/teaching/TeachingUi';
import { useT } from '@/hooks/useT';
import { listLearnerTeachingLessonFeedback } from '@/lib/teaching-saas-api';

const PAGE_SIZE = 25;

export default function LearnerFeedbackPage() {
  const params = useParams<{ orgSlug: string; studentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <LearnerWorkspace orgSlug={params.orgSlug} studentId={params.studentId}>
      {() => <FeedbackContent orgSlug={params.orgSlug} studentId={params.studentId} page={page} />}
    </LearnerWorkspace>
  );
}

function FeedbackContent({ orgSlug, studentId, page }: { orgSlug: string; studentId: string; page: number }) {
  const t = useT();
  const loader = useCallback(
    () => listLearnerTeachingLessonFeedback(orgSlug, studentId, page, PAGE_SIZE),
    [orgSlug, page, studentId],
  );
  const feedback = useTeachingPage(loader);
  const baseHref = `/learn/${orgSlug}/students/${studentId}/feedback`;
  return (
    <>
      <h2>{t('课后反馈', 'Lesson feedback')}</h2>
      {feedback.loading ? <ClientLoadStatus label={{ zh: '正在加载反馈…', en: 'Loading feedback…' }} /> : feedback.error ? (
        <MutationMessage message={feedback.error} error retry={feedback.reload} />
      ) : !feedback.result?.items.length ? (
        <p className="school-empty"><ClipboardCheck size={32} aria-hidden />
          {t('还没有收到课后反馈。老师发来后，你可以在这里查看练习建议。', 'No feedback yet. Your teacher’s practice tips will appear here.')}
        </p>
      ) : <LessonFeedbackList feedback={feedback.result.items} />}
      {feedback.result && <TeachingPagination page={feedback.result.page} pageSize={feedback.result.pageSize} total={feedback.result.total} baseHref={baseHref} />}
    </>
  );
}
