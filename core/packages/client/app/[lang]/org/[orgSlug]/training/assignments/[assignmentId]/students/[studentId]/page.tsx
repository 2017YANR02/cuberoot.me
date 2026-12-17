'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import {
  TRAINING_REVIEW_STATUSES,
  hasTeachingPermission,
  type TeachingOrganizationRole,
  type TeachingTrainingAssignmentDetail,
  type TrainingReviewStatus,
} from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import dynamic from 'next/dynamic';
import { useT } from '@/hooks/useT';
import {
  createTeachingTrainingTargetReview,
  getTeachingTrainingAssignment,
  listTeachingTrainingTargetEvidence,
  listTeachingTrainingTargetReviews,
} from '@/lib/teaching-saas-api';
import OrgWorkspace from '../../../../../../_components/OrgWorkspace';
import { entityStatusLabel, MutationMessage, TeachingPagination, teachingErrorMessage, useOperationKey, useTeachingPage } from '../../../../../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const ClassReview = dynamic(() => import('@/app/[lang]/speed-training/ClassReview'));
const PAGE_SIZE = 25;

export default function TrainingStudentReviewPage() {
  const params = useParams<{ orgSlug: string; assignmentId: string; studentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => (
        <ReviewContent
          orgSlug={params.orgSlug}
          assignmentId={params.assignmentId}
          studentId={params.studentId}
          page={page}
          role={organization.role}
        />
      )}
    </OrgWorkspace>
  );
}

function ReviewContent({ orgSlug, assignmentId, studentId, page, role }: {
  orgSlug: string;
  assignmentId: string;
  studentId: string;
  page: number;
  role: TeachingOrganizationRole;
}) {
  const t = useT();
  const [detail, setDetail] = useState<TeachingTrainingAssignmentDetail | null>(null);
  const [detailError, setDetailError] = useState('');
  const evidenceLoader = useCallback(
    () => listTeachingTrainingTargetEvidence(orgSlug, assignmentId, studentId, page, PAGE_SIZE),
    [assignmentId, orgSlug, page, studentId],
  );
  const reviewLoader = useCallback(
    () => listTeachingTrainingTargetReviews(orgSlug, assignmentId, studentId, 1, 100),
    [assignmentId, orgSlug, studentId],
  );
  const evidence = useTeachingPage(evidenceLoader);
  const reviews = useTeachingPage(reviewLoader);
  const canReview = hasTeachingPermission(role, 'training:review');
  const isLesson = Boolean(detail && 'speedTrack' in detail.templateVersion.toolConfig)
    || Boolean(evidence.result?.items.some(item => item.speedAttempt));

  useEffect(() => {
    let cancelled = false;
    void getTeachingTrainingAssignment(orgSlug, assignmentId).then((value) => {
      if (!cancelled) { setDetail(value); setDetailError(''); }
    }).catch((reason: unknown) => {
      if (!cancelled) setDetailError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [assignmentId, orgSlug, t]);

  const summary = !evidence.loading && !evidence.error ? evidence.result?.speedSummary : undefined;
  const pagination = evidence.result && <TeachingPagination page={evidence.result.page} pageSize={evidence.result.pageSize}
    total={evidence.result.total} baseHref={`/org/${orgSlug}/training/assignments/${assignmentId}/students/${studentId}`} />;
  const classroom = !!evidence.result?.items.length && evidence.result.items.every(item => item.speedAttempt);
  return (
    <>
      <AppLink href={`/org/${orgSlug}/training/assignments/${assignmentId}`} prefetch={false}>{t('任务详情', 'Assignment details')}</AppLink>
      <h2>{detail?.assignment.title ?? t('学员训练证据', 'Student training evidence')}</h2>
      {detailError && <MutationMessage message={detailError} error />}

      <section className="org-section">
        <h2>{summary ? t(`${summary.studentName}的练习记录`, `Practice log for ${summary.studentName}`)
          : isLesson ? t('学生练习记录', 'Student practice log') : t('训练证据', 'Training evidence')}</h2>
        {evidence.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : evidence.error ? <MutationMessage message={evidence.error} error /> : !evidence.result?.items.length ? (
          <p className="org-empty">{isLesson ? t('这位学生还没有交过这份练习。', 'This student has not sent an attempt yet.')
            : t('该学员尚未提交与此任务关联的训练证据。', 'This student has not submitted evidence linked to this assignment.')}</p>
        ) : classroom ? (
          <ClassReview items={evidence.result.items} key={page} total={evidence.result.total} summary={summary}
            config={detail && 'speedTrack' in detail.templateVersion.toolConfig ? detail.templateVersion.toolConfig : undefined}
            pagination={pagination} />
        ) : (
          <div className="org-list">
            {evidence.result.items.map((item) => (
              <div className="org-row" key={item.id}>
                <div className="org-row-main">
                  <div className="org-row-title">{item.localDate} {item.activity}</div>
                  <div className="org-row-meta">
                    {new Date(item.occurredAt).toLocaleString()} / {item.trustLevel}
                    {item.durationMs === null ? '' : ` / ${(item.durationMs / 1000).toFixed(2)}s`}
                    {item.resultMs === null ? '' : ` / ${t('成绩', 'Result')} ${(item.resultMs / 1000).toFixed(2)}s`}
                  </div>
                </div>
                {item.success !== null && <span className="org-status">{item.success ? t('成功', 'Success') : t('未完成', 'Incomplete')}</span>}
              </div>
            ))}
          </div>
        )}
        {!classroom && pagination}
      </section>

      <section className="org-section">
        <h2>{t('批改记录', 'Reviews')}</h2>
        {reviews.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : reviews.error ? <MutationMessage message={reviews.error} error /> : !reviews.result?.items.length ? (
          <p className="org-empty">{t('还没有批改记录。', 'No reviews yet.')}</p>
        ) : (
          <div className="org-list">
            {reviews.result.items.map((review) => (
              <div className="org-row" key={review.id}>
                <div className="org-row-main">
                  <div className="org-row-title">#{review.revision} {review.reviewerDisplayNameSnapshot}</div>
                  <div className="org-row-meta">{new Date(review.createdAt).toLocaleString()}{review.rating === null ? '' : ` / ${t(`${review.rating} 分`, `${review.rating}/5`)}`}</div>
                  <p>{review.feedback}</p>
                </div>
                <span className="org-status">{entityStatusLabel(review.status, t)}</span>
              </div>
            ))}
          </div>
        )}
        {canReview && isLesson && <p className="org-help">{t('保存后，学生会在自己的任务页看到最新一条点评。', 'Once saved, your latest feedback appears on the student’s assignment page.')}</p>}
        {canReview && <ReviewForm orgSlug={orgSlug} assignmentId={assignmentId} studentId={studentId} onCreated={reviews.reload} />}
      </section>
    </>
  );
}

function ReviewForm({ orgSlug, assignmentId, studentId, onCreated }: { orgSlug: string; assignmentId: string; studentId: string; onCreated: () => void }) {
  const t = useT();
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const status = String(data.get('status') ?? '') as TrainingReviewStatus;
    const feedback = String(data.get('feedback') ?? '').trim();
    const ratingRaw = String(data.get('rating') ?? '');
    const rating = ratingRaw ? Number(ratingRaw) : null;
    if (!TRAINING_REVIEW_STATUSES.includes(status) || !feedback || (rating !== null && (!Number.isSafeInteger(rating) || rating < 1 || rating > 5))) {
      setError(t('请完整填写合法的批改内容。', 'Enter a valid review.'));
      return;
    }
    setSubmitting(true); setMessage(''); setError('');
    try {
      await createTeachingTrainingTargetReview(orgSlug, assignmentId, studentId, { status, rating, feedback }, operationKey.get());
      form.reset(); operationKey.reset(); onCreated(); setMessage(t('批改已保存。', 'Review saved.'));
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="org-form org-subsection" onSubmit={submit} onChange={() => { operationKey.reset(); setMessage(''); }}>
      <fieldset disabled={submitting}>
        <label>{t('结论', 'Outcome')}
          <select className="org-form-control" name="status" defaultValue="commented">
            {TRAINING_REVIEW_STATUSES.map((status) => <option key={status} value={status}>{entityStatusLabel(status, t)}</option>)}
          </select>
        </label>
        <label>{t('评分（可留空）', 'Rating (optional)')}<input className="org-form-control" name="rating" type="number" min={1} max={5} step={1} /></label>
        <label className="org-field-wide">{t('反馈', 'Feedback')}<textarea autoComplete="off" className="org-form-control org-form-textarea" name="feedback" required maxLength={8_000} /></label>
        <div className="org-form-actions"><button className="org-form-button" type="submit">{submitting ? t('保存中…', 'Saving…') : t('保存批改', 'Save review')}</button></div>
      </fieldset>
      <MutationMessage message={error || message} error={!!error} />
    </form>
  );
}
