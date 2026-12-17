'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs';
import TrainingDailyBoard from '@/components/teaching/TrainingDailyBoard';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, nextQuery, useAuthUser } from '@/lib/auth-store';
import { listSelfTeachingTrainingAssignments } from '@/lib/teaching-saas-api';
import { formatTrainingGoal, speedCoverageLabel, trainingSourceLabel, trainingToolHref } from '@/lib/teaching-training';
import { entityStatusLabel, MutationMessage, TeachingPagination, useTeachingPage } from '@/components/teaching/TeachingUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;

export default function LearnerTrainingPage() {
  const params = useParams<{ orgSlug: string; lang: string }>();
  const t = useT();
  const user = useAuthUser();
  const [mounted, setMounted] = useState(false);
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [assignmentId, setAssignmentId] = useQueryState('assignment', parseAsString.withOptions({ history: 'push' }));
  useEffect(() => { setMounted(true); }, []);
  const page = Math.max(1, rawPage);
  const loader = useCallback(() => listSelfTeachingTrainingAssignments(params.orgSlug, page, PAGE_SIZE), [page, params.orgSlug]);
  const assignments = useTeachingPage(loader);
  const language = params.lang === 'zh' ? 'zh' : 'en';

  if (!mounted) return <main className="org-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return <main className="org-page org-centered"><h1>{t('我的训练任务', 'My training assignments')}</h1><p>{t('登录后查看老师安排的任务。', 'Sign in to view assignments from your teacher.')}</p><AppLink className="org-primary-link" href={`/account${nextQuery(window.location.pathname + window.location.search)}`} prefetch={false}>{t('登录', 'Sign in')}</AppLink></main>;
  }

  return (
    <main className="org-page">
      <header className="org-header"><AppLink className="org-eyebrow" href="/account" prefetch={false}>{t('我的账号', 'My account')}</AppLink><h1>{t('我的训练任务', 'My training assignments')}</h1></header>
      {assignmentId && <TrainingDailyBoard key={assignmentId} orgSlug={params.orgSlug} assignmentId={assignmentId} learner />}
      {assignments.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载任务…', 'Loading assignments…')}</LoadingIndicator></p> : assignments.error ? <MutationMessage message={assignments.error} error /> : !assignments.result?.items.length ? <p className="org-empty">{t('当前没有已发布的训练任务。', 'There are no published training assignments.')}</p> : (
        <div className="org-list">
          {assignments.result.items.map((item) => (
            <section className="org-row" key={item.assignment.id}>
              <div className="org-row-main">
                <div className="org-row-title">{item.assignment.title}</div>
                <div className="org-row-meta">{item.template.name} / {trainingSourceLabel(item.templateVersion.source, language, item.templateVersion.toolConfig)} / {!item.target.latestReviewStatus && 'speedTrack' in item.templateVersion.toolConfig
                  ? Number(item.target.evidenceCount) > 0 ? t('等待老师点评', 'Awaiting feedback') : t('还没开始', 'Not started')
                  : entityStatusLabel(item.target.latestReviewStatus ?? 'pending', t)}</div>
                <p>{item.assignment.instructions}</p>
                {item.target.speedCoverage && 'speedTrack' in item.templateVersion.toolConfig && <p>
                  {speedCoverageLabel(item.target.speedCoverage, item.templateVersion.toolConfig, language)}
                </p>}
                {item.speedFeedback && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                  <strong>{t('老师点评', 'Teacher feedback')}</strong>　{item.speedFeedback}
                </p>}
                {!!item.goals.length && <div className="org-compact-list">{item.goals.map((goal) => <span key={goal.id}>{formatTrainingGoal(goal, language, item.templateVersion.toolConfig)}</span>)}</div>}
                <p className="org-help">{'speedTrack' in item.templateVersion.toolConfig
                  ? item.assignment.scheduleKind === 'daily'
                    ? t(`累计练习 ${item.target.evidenceCount} 次，每天目标 ${item.assignment.expectedCount} 次`,
                      `${item.target.evidenceCount} attempts in total, daily target ${item.assignment.expectedCount}`)
                    : t(`已交 ${item.target.evidenceCount} 次练习，目标 ${item.assignment.expectedCount} 次`, `${item.target.evidenceCount} attempts sent, target ${item.assignment.expectedCount}`)
                  : t(`已回传 ${item.target.evidenceCount} 条证据`, `${item.target.evidenceCount} evidence records submitted`)}</p>
              </div>
              {(item.assignment.scheduleKind === 'daily' || item.assignment.status === 'published') && (
                <div className="org-row-action">
                  {item.assignment.scheduleKind === 'daily' && <button type="button" className="org-secondary-button" onClick={() => void setAssignmentId(item.assignment.id)}>{t('每日打卡与排名', 'Daily check-in and ranking')}</button>}
                  {item.assignment.status === 'published' && <AppLink className="org-primary-link" href={trainingToolHref(item.templateVersion.source, params.orgSlug, item.assignment.id, item.templateVersion.toolConfig, item.target.speedCoverage)} prefetch={false}>
                    {item.target.speedCoverage && Number(item.target.evidenceCount) > 0
                      ? item.target.speedCoverage.next ? t('接着练', 'Continue') : t('再练一轮', 'Practise again')
                      : t('开始训练', 'Start training')}
                  </AppLink>}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
      {assignments.result && <TeachingPagination page={assignments.result.page} pageSize={assignments.result.pageSize} total={assignments.result.total} baseHref={`/training/${params.orgSlug}`} />}
    </main>
  );
}
