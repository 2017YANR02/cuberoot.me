'use client';

import { teachingDateTime, trainingActivityLabel, trustLevelLabel } from '@/components/teaching/TeachingUi';
import { useCallback, useContext, useEffect, useState, type FormEvent } from 'react';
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
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import dynamic from 'next/dynamic';
import { smartCubeProgress, trainingSourceLabel } from '@/lib/teaching-training';
import { useT } from '@/hooks/useT';
import {
  createTeachingTrainingTargetReview,
  getTeachingStudent,
  getTeachingTrainingAssignment,
  type TeachingStudent,
  listTeachingTrainingTargetEvidence,
  listTeachingTrainingTargetReviews,
} from '@/lib/teaching-saas-api';
import OrgWorkspace from '../../../../../../_components/OrgWorkspace';
import { entityStatusLabel, MutationMessage, TeachingPagination, teachingErrorMessage, useOperationKey, useTeachingPage } from '../../../../../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import '../../../../../../_components/training-assignment.css';

const ClassReview = dynamic(() => import('@/app/[lang]/speed-training/ClassReview'));
const PAGE_SIZE = 25;

export default function TrainingStudentReviewPage() {
  const params = useParams<{ orgSlug: string; assignmentId: string; studentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => (
        <ReviewContent key={JSON.stringify([params.orgSlug, params.assignmentId, params.studentId, organization.role])}
          orgSlug={params.orgSlug}
          assignmentId={params.assignmentId}
          studentId={params.studentId}
          page={page}
          role={organization.role}
          writable={organization.status === 'active'}
        />
      )}
    </OrgWorkspace>
  );
}

function ReviewContent({ orgSlug, assignmentId, studentId, page, role, writable }: {
  orgSlug: string;
  assignmentId: string;
  studentId: string;
  page: number;
  role: TeachingOrganizationRole;
  writable: boolean;
}) {
  const t = useT();
  const platform = useContext(PlatformNavigationContext);
  const [recipient, setRecipient] = useState<TeachingStudent | null>(null);
  const [recipientError, setRecipientError] = useState('');
  const [recipientRevision, setRecipientRevision] = useState(0);
  const [detail, setDetail] = useState<TeachingTrainingAssignmentDetail | null>(null);
  const [detailRevision, setDetailRevision] = useState(0);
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
  const canReview = writable && hasTeachingPermission(role, 'training:review')
    && !!detail && !detailError && detail.assignment.status !== 'draft'
    && !evidence.loading && !evidence.error && !!evidence.result?.total;
  const smart = detail && 'smartCubeTask' in detail.templateVersion.toolConfig;
  const language = t('zh', 'en') === 'zh' ? 'zh' : 'en';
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
  }, [assignmentId, detailRevision, orgSlug, t]);

  const summary = !evidence.loading && !evidence.error ? evidence.result?.speedSummary : undefined;
  useEffect(() => {
    if (!hasTeachingPermission(role, 'student:read')) return;
    let cancelled = false;
    void getTeachingStudent(orgSlug, studentId).then(value => {
      if (!cancelled && value.id === studentId) {
        setRecipient(value);
        setRecipientError('');
      }
    }).catch((reason: unknown) => {
      if (!cancelled) setRecipientError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [orgSlug, studentId, recipientRevision, role, t]);
  const name = recipient?.displayName || summary?.studentName;
  const identifier = recipient?.externalRef || (!name ? studentId : null);
  const pagination = evidence.result && <TeachingPagination page={evidence.result.page} pageSize={evidence.result.pageSize}
    total={evidence.result.total} baseHref={`/org/${orgSlug}/training/assignments/${assignmentId}/students/${studentId}`} />;
  const classroom = !!evidence.result?.items.length && evidence.result.items.every(item => item.speedAttempt);
  return (
    <>
      <AppLink className="school-list-return" href={`/org/${orgSlug}/training/assignments/${assignmentId}`} prefetch={false}>{t('任务详情', 'Assignment details')}</AppLink>
      <header className="org-heading-row">
        <h2>{detail?.assignment.title ?? t('学生练习记录', 'Student practice log')}</h2>
        {canReview && <a className="btn-primary" href="#review-form">{t('写点评', 'Write review')}</a>}
      </header>
      {detailError && <MutationMessage message={detailError} error retry={() => setDetailRevision(n => n + 1)} />}

      <section className="org-section homework-attempts">
        <h2>{name ? t(`${name}的练习记录`, `Practice log for ${name}`) : t('学员练习记录', 'Student practice log')}</h2>
        {smart && detail && <div className="practice-facts">
          <span>{trainingSourceLabel(detail.templateVersion.source, language, detail.templateVersion.toolConfig)}</span>
          {detail.assignment.scheduleKind === 'daily' && <span>{smartCubeProgress(detail.assignment, language)}</span>}
          {evidence.result && <strong>{smartCubeProgress(detail.assignment, language, evidence.result.total)}</strong>}
        </div>}
        {recipientError && <MutationMessage message={recipientError} error retry={() => setRecipientRevision(n => n + 1)} />}
        {evidence.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : evidence.error ? <MutationMessage message={evidence.error} error retry={evidence.reload} /> : !evidence.result?.items.length ? (
          platform && recipient?.accountUserId === null ? <div className="org-progress-unlinked">
            <p>{t('学员尚未绑定学习账号。绑定后，提交的练习会显示在这里。', 'This student has no linked learning account. Practice submissions will appear here once linked.')}</p>
            <AppLink className="btn-secondary" href={`/org/${orgSlug}/students/${studentId}`} prefetch={false}>
              {t('查看学员资料', 'View student profile')}
            </AppLink>
          </div> :
          <p className="org-empty">{smart ? t('尚无达标记录。达到要求的成绩会自动显示在这里。', 'No qualifying solves yet. Results appear here when the goal is met.')
            : isLesson ? t('这位学生还没有交过这份练习。', 'This student has not sent an attempt yet.')
            : t('学生提交练习后，就能在这里点评。', 'You can review practice here once the student submits it.')}</p>
        ) : classroom ? (
          <ClassReview items={evidence.result.items} key={page} total={evidence.result.total} summary={summary}
            config={detail && 'speedTrack' in detail.templateVersion.toolConfig ? detail.templateVersion.toolConfig : undefined}
            pagination={pagination} />
        ) : (
          <div className="org-list">
            {evidence.result.items.map((item) => (
              <div className="org-row" key={item.id}>
                <div className="org-row-main">
                  <div className="org-row-title">
                    {trainingActivityLabel(item.activity, t)}
                    {item.resultMs !== null && <strong>{t(`${(item.resultMs / 1000).toFixed(3)} 秒`, `${(item.resultMs / 1000).toFixed(3)} s`)}</strong>}
                  </div>
                  <div className="org-row-meta work-facts">
                    <time dateTime={item.occurredAt}>{teachingDateTime(item.occurredAt)}</time>
                    <span>{trustLevelLabel(item.trustLevel, t)}</span>
                    {item.smartCubeAttempt && <>
                      <span>{t(`${item.smartCubeAttempt.moveCount} 步`, `${item.smartCubeAttempt.moveCount} moves`)}</span>
                      {item.resultMs !== null && item.resultMs > 0 && <span>{((item.smartCubeAttempt.moveCount - 1) * 1000 / item.resultMs).toFixed(2)} TPS</span>}
                      {item.smartCubeAttempt.longestGapMs !== null && <span>{t('最长停顿', 'Longest pause')} {item.smartCubeAttempt.longestGapMs / 1000}s</span>}
                    </>}
                    {!item.smartCubeAttempt && item.durationMs !== null && item.durationMs !== item.resultMs && <span>{t('用时', 'Duration')} {(item.durationMs / 1000).toFixed(2)}s</span>}
                  </div>
                </div>
                {item.success !== null && <span className="org-status">{item.smartCubeAttempt ? t('已达标', 'Qualified')
                  : item.activity === 'prediction' ? item.success ? t('独立答对', 'Correct without hints') : t('未独立答对', 'Not solved without hints')
                  : item.success ? t('成功', 'Success') : t('未完成', 'Incomplete')}</span>}
              </div>
            ))}
          </div>
        )}
        {!classroom && pagination}
      </section>

      <section className="org-section homework-grading">
        {(!canReview || reviews.loading || reviews.error || !!reviews.result?.items.length) && <h2>{t('批改记录', 'Reviews')}</h2>}
        {reviews.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : reviews.error ? <MutationMessage message={reviews.error} error retry={reviews.reload} /> : !reviews.result?.items.length ? (
          !canReview && <p className="org-help">{t('还没有批改记录。', 'No reviews yet.')}</p>
        ) : (
          <div className="org-list">
            {reviews.result.items.map((review) => (
              <div className="org-row" key={review.id}>
                <div className="org-row-main">
                  <div className="org-row-title">#{review.revision} {review.reviewerDisplayNameSnapshot}</div>
                  <div className="org-row-meta">{teachingDateTime(review.createdAt)}{review.rating === null ? '' : ` / ${t(`${review.rating} 分`, `${review.rating}/5`)}`}</div>
                  <p>{review.feedback}</p>
                </div>
                <span className="org-status">{entityStatusLabel(review.status, t)}</span>
              </div>
            ))}
          </div>
        )}
        {canReview && <div id="review-form" tabIndex={-1}>
          <h3 className="work-facts">
            <span>{name ? t(`给${name}写点评`, `Review for ${name}`) : t('点评对象', 'Review for')}</span>
            {identifier && <span className="org-row-meta">{identifier}</span>}
          </h3>
          {isLesson && <p className="org-help">{t('学员会在作业里看到最新的评语和结论。', 'Students see your latest comment and outcome in their homework.')}</p>}
          {!isLesson && <p className="org-help">{t('学员只能看到批改结论，看不到分数和评语。', 'Students see the outcome only. Scores and comments stay private.')}
            {hasTeachingPermission(role, 'conversation:manage') && <AppLink className="homework-message-link"
              href={`/org/${orgSlug}/students/${studentId}/messages`} prefetch={false}>
              {t('给学员发消息', 'Message student')}
            </AppLink>}
          </p>}
          <ReviewForm orgSlug={orgSlug} assignmentId={assignmentId} studentId={studentId} onCreated={reviews.reload} />
        </div>}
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
      setError(t('请填写评语。评分可留空，填写时请选择 1 到 5 的整数。', 'Enter a comment. If you add a score, use a whole number from 1 to 5.'));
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
        <label>{t('评分（1 至 5 分，可选）', 'Rating (1–5, optional)')}<input className="org-form-control" name="rating" type="number" min={1} max={5} step={1} /></label>
        <label className="org-field-wide">{t('评语', 'Comment')}<textarea autoComplete="off" className="org-form-control org-form-textarea" name="feedback" required maxLength={8_000} /></label>
        <div className="org-form-actions"><button className="org-form-button" type="submit">{submitting ? t('保存中…', 'Saving…') : t('保存批改', 'Save review')}</button></div>
      </fieldset>
      <MutationMessage message={error || message} error={!!error} />
    </form>
  );
}
