'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { titleIncludesRules } from '@/lib/teaching/smart-cube-label';
import { useCallback, useEffect, useState } from 'react';
import { ownerKey } from '@cuberoot/shared/account';
import { CircleCheck, ClipboardCheck, MessageSquare, RefreshCw } from '@app-foundation/icons/lucide';
import { getTrainingEvidenceOutbox, startTrainingEvidenceOutbox, subscribeTrainingDelivery } from '@/lib/training-evidence';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import type { TeachingSelfTrainingAssignment } from '@cuberoot/shared/teaching';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs';
import '../../org/_components/training-assignment.css';
import './homework.css';
import TrainingWindow, { trainingAvailability } from '@/components/teaching/TrainingWindow';
import TrainingDailyBoard from '@/components/teaching/TrainingDailyBoard';
import AppLink from '@/components/AppLink';
import PageHeading from '@/components/PageHeading';
import { useT } from '@/hooks/useT';
import { getSessionToken, loginHref, useAuthUser } from '@/lib/auth-store';
import { listSelfTeachingTrainingAssignments } from '@/lib/teaching-saas-api';
import { practiceCount, formatTrainingGoal, speedCoverageLabel, trainingSourceLabel, trainingToolHref } from '@/lib/teaching-training';
import { entityStatusLabel, MutationMessage, TeachingPagination, teachingErrorMessage, useTeachingPage } from '@/components/teaching/TeachingUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;
const ASSIGNMENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function LearnerTrainingPage() {
  const params = useParams<{ orgSlug: string; lang: string }>();
  const t = useT();
  const user = useAuthUser();
  const [start] = useQueryState('start', parseAsString);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return <main className="org-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return <main className="org-page org-centered">
      <PageHeading backHref="/learn">{t('我的作业', 'My homework')}</PageHeading>
      <p>{t('登录后查看老师安排的任务。', 'Sign in to view assignments from your teacher.')}</p>
      <AppLink className="btn-primary" href={loginHref()} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
    </main>;
  }
  if (start !== null) return <StartHomework key={`${user.uid ?? user.wcaId}:${params.orgSlug}:${start}`}
    orgSlug={params.orgSlug} assignmentId={start} lang={params.lang} />;
  return <TrainingAssignments key={`${user.uid ?? user.wcaId}:${params.orgSlug}`} params={params} />;
}

function practiceHref(orgSlug: string, item: TeachingSelfTrainingAssignment) {
  return trainingToolHref(item.templateVersion.source, orgSlug, item.assignment.id,
    item.templateVersion.toolConfig, item.target.speedCoverage);
}

// Notification links contain only a reference. Resolve it against the current
// learner's own roster, never against a tool URL supplied in the notification.
function StartHomework({ orgSlug, assignmentId, lang }: { orgSlug: string; assignmentId: string; lang: string }) {
  const t = useT();
  const router = useEntryRouter();
  const explicitEnglish = useExplicitEnglishPath();
  const [item, setItem] = useState<TeachingSelfTrainingAssignment>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const session = getSessionToken();
    const unavailable = t('这份作业不可用，请确认登录的是收到通知的学员账号。',
      'This assignment is unavailable. Check that you’re using the learner account that received it.');
    setError('');
    const current = () => active && session === getSessionToken();
    if (!ASSIGNMENT_ID.test(assignmentId)) {
      setError(unavailable);
      return;
    }
    void listSelfTeachingTrainingAssignments(orgSlug, 1, 1, assignmentId).then(result => {
      if (!current()) return;
      const task = result.items[0];
      if (!task || task.assignment.id !== assignmentId || task.target.assignmentId !== assignmentId) {
        setError(unavailable);
        return;
      }
      if (trainingAvailability(task.assignment, Date.now()) !== 'active') {
        setItem(task);
        return;
      }
      const prefix = lang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
      router.replace(prefix + practiceHref(orgSlug, task));
    }).catch((reason: unknown) => {
      if (!current()) return;
      setError(reason instanceof Error && 'status' in reason && [403, 404].includes(Number(reason.status))
        ? unavailable : teachingErrorMessage(reason, t));
    });
    return () => { active = false; };
  }, [assignmentId, orgSlug, lang, explicitEnglish, router, retry, t]);
  return <main className="org-page org-centered">
    {error ? <MutationMessage error message={error} retry={() => setRetry(n => n + 1)} />
      : item ? <>
        <h1>{item.assignment.title}</h1>
        <TrainingWindow assignment={item.assignment}>
          <AppLink className="btn-primary" replace href={practiceHref(orgSlug, item)} prefetch={false}>{t('开始练习', 'Start practice')}</AppLink>
        </TrainingWindow>
      </> : <p aria-busy="true"><LoadingIndicator>{t('正在打开作业…', 'Opening homework…')}</LoadingIndicator></p>}
    {(error || item) && <AppLink className="btn-secondary" href={`/training/${orgSlug}`} replace prefetch={false}>
      {t('查看全部作业', 'All homework')}
    </AppLink>}
  </main>;
}

function TrainingAssignments({ params }: { params: { orgSlug: string; lang: string } }) {
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [assignmentId, setAssignmentId] = useQueryState('assignment', parseAsString.withOptions({ history: 'push' }));
  const page = Math.max(1, rawPage);
  return <Homework key={assignmentId ?? `list-${page}`} params={params} page={page} assignmentId={assignmentId} select={setAssignmentId} />;
}

function Review({ item }: { item: TeachingSelfTrainingAssignment }) {
  const t = useT();
  const status = item.target.latestReviewStatus;
  if (!status && !item.speedFeedback) return null;
  return <section className="homework-review">
    <h3><MessageSquare size={16} aria-hidden />{t('老师点评', 'Teacher feedback')}
      {status && <span>{entityStatusLabel(status, t)}</span>}
    </h3>
    {item.speedFeedback && <p>{item.speedFeedback}</p>}
  </section>;
}

function Homework({ params, page, assignmentId, select }: {
  params: { orgSlug: string; lang: string }; page: number; assignmentId: string | null;
  select: (id: string | null) => void;
}) {
  const t = useT();
  const user = useAuthUser();
  const owner = ownerKey(user?.uid, user?.wcaId);
  const { orgSlug } = params;
  // A timer link can refer to either kind of assignment, including one beyond page one.
  const loader = useCallback(async () => {
    if (assignmentId === null) return listSelfTeachingTrainingAssignments(orgSlug, page, PAGE_SIZE);
    if (!ASSIGNMENT_ID.test(assignmentId)) return { items: [], page: 1, pageSize: 1, total: 0 };
    const result = await listSelfTeachingTrainingAssignments(orgSlug, 1, 1, assignmentId);
    return { ...result, items: result.items.filter(item =>
      item.assignment.id === assignmentId && item.target.assignmentId === assignmentId) };
  }, [assignmentId, orgSlug, page]);
  const assignments = useTeachingPage(loader);
  const [pending, setPending] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState(false);
  const reload = assignments.reload;
  useEffect(() => {
    const counts: Record<string, number> = {};
    for (const row of getTrainingEvidenceOutbox()) {
      const id = row.destination.assignmentId;
      if (!id || row.destination.organizationSlug !== orgSlug || row.ownerKey !== owner) continue;
      if (assignmentId !== null && id !== assignmentId) continue;
      counts[id] = (counts[id] ?? 0) + 1;
    }
    setPending(counts);
    if (!Object.keys(counts).length) return;
    // Use the existing retry schedule. Pending attempts never increase confirmed progress.
    let refresh: number | undefined;
    const unsubscribe = subscribeTrainingDelivery((item, outcome) => {
      const id = item.destination.assignmentId;
      if (!id || !counts[id] || item.destination.organizationSlug !== orgSlug || item.ownerKey !== owner) return;
      if (outcome === 'failed') setFailed(true);
      setPending(previous => ({ ...previous, [id]: Math.max(0, previous[id] - 1) }));
      window.clearTimeout(refresh);
      refresh = window.setTimeout(reload, 250);
    });
    const stop = startTrainingEvidenceOutbox({ organizationSlug: orgSlug });
    return () => { window.clearTimeout(refresh); unsubscribe(); stop(); };
  }, [orgSlug, assignmentId, owner, reload]);
  const current = assignments.result?.items[0];
  const dailyView = assignmentId !== null && current?.assignment.scheduleKind === 'daily';
  const language = params.lang === 'zh' ? 'zh' : 'en';

  return (
    <main className="org-page practice-page learner-homework">
      <header className="org-header">
        <PageHeading backHref="/learn">{t('我的作业', 'My homework')}</PageHeading>
        {assignmentId !== null && <button className="btn-secondary" type="button" onClick={() => select(null)}>
          {t('查看全部作业', 'All homework')}
        </button>}
        {!dailyView && <button className="btn-secondary" type="button" disabled={assignments.loading} onClick={reload}>
          <RefreshCw size={16} aria-hidden />{t('刷新进度', 'Refresh progress')}
        </button>}
      </header>
      {failed && <p role="alert">
        {t('部分练习记录未能交给老师。请核对作业进度，如有遗漏请联系老师。',
          'Some attempts could not be sent. Check your progress and contact your teacher if any attempts are missing.')}
      </p>}
      {assignments.loading ? <ClientLoadStatus label={{ zh: '正在加载作业…', en: 'Loading homework…' }} />
        : assignments.error ? <MutationMessage message={assignments.error} error retry={reload} />
        : !assignments.result?.items.length ? <p className="org-empty">{assignmentId !== null
          ? t('找不到这份作业，请确认登录的是老师邀请的学员账号。', 'Homework not found. Check that you signed in with the student account your teacher invited.')
          : t('还没有作业。请确认登录的是老师邀请的学员账号。', 'No homework yet. Check that you signed in with the student account your teacher invited.')}</p>
        : dailyView && assignmentId ? <TrainingDailyBoard key={assignmentId} orgSlug={orgSlug} assignmentId={assignmentId} learner
          refreshReview={reload} review={<Review item={current} />} />
        : (
        <div className="org-list practice-student-list">
          {assignments.result.items.map((item) => {
            const smart = 'smartCubeTask' in item.templateVersion.toolConfig;
            const daily = item.assignment.scheduleKind === 'daily';
            const { assignment, target, templateVersion } = item;
            const tally = target.progress;
            const count = tally?.count ?? Number(target.evidenceCount);
            const done = tally?.completed ?? (!daily && !item.goals.length && count >= assignment.expectedCount);
            const showSource = !titleIncludesRules(assignment.title, templateVersion.toolConfig, language);
            const caption = daily && !tally ? t(`累计 ${count} 次`, `${count} total ${count === 1 ? 'attempt' : 'attempts'}`)
              : practiceCount(count, assignment.expectedCount, smart, language);
            return <section className="org-row" key={assignment.id}>
              <div className="org-row-main">
                <div className="homework-title">
                  <ClipboardCheck size={23} aria-hidden />
                  <h2 className="org-row-title">{assignment.title}</h2>
                  {showSource && <small>{trainingSourceLabel(templateVersion.source, language, templateVersion.toolConfig)}</small>}
                </div>
                {assignment.instructions && <p>{assignment.instructions}</p>}
                <div className="practice-facts">
                  {daily && <span>{t('每日作业', 'Daily homework')}{tally?.date && ' ' + tally.date}</span>}
                  <strong>{caption}</strong>
                  {done && <span className="homework-complete"><CircleCheck size={16} aria-hidden />{t('已完成', 'Complete')}</span>}
                  {count > 0 && !target.latestReviewStatus && <span>{t('已提交，等老师点评', 'Submitted for review')}</span>}
                  {(!daily || tally) && <progress aria-label={smart ? t('达标把数', 'Qualifying solves') : t('练习进度', 'Progress')}
                    value={Math.min(count, assignment.expectedCount)} max={assignment.expectedCount} />}
                </div>
                {pending[assignment.id] > 0 && <p role="status" className="org-help">
                  {t(`还有 ${pending[assignment.id]} 条练习记录等待发送。联网后会自动重试。`,
                    `${pending[assignment.id]} practice ${pending[assignment.id] === 1 ? 'record is' : 'records are'} pending. We’ll retry when you’re online.`)}
                </p>}
                {!!item.goals.length && <div className="practice-facts">
                  {item.goals.map(goal => <span key={goal.id}>{formatTrainingGoal(goal, language, templateVersion.toolConfig)}</span>)}
                </div>}
                {target.speedCoverage && 'speedTrack' in templateVersion.toolConfig &&
                  <small>{speedCoverageLabel(target.speedCoverage, templateVersion.toolConfig, language)}</small>}
                {daily && <button type="button" className="org-text-button" onClick={() => select(assignment.id)}>
                  {t('打卡记录与排名', 'Check-ins and ranking')}
                </button>}
                <Review item={item} />
              </div>
              <div className="org-row-action">
                <TrainingWindow assignment={assignment}>
                  <AppLink className="btn-primary" href={practiceHref(params.orgSlug, item)} prefetch={false}>
                    {done ? smart ? t('查看结果', 'View results') : t('再练一次', 'Practise again')
                      : (tally?.attempts ?? count) > 0 ? t('继续练习', 'Continue practice') : t('开始练习', 'Start practice')}
                  </AppLink>
                  {!done && <small className="org-help">{smart
                    ? t('连接智能魔方后练习，达标的成绩才计入进度。', 'Connect a smart cube. Only qualifying solves count.')
                    : t('从这里练习，成绩会自动提交。', 'Start here to send results to your teacher automatically.')}</small>}
                </TrainingWindow>
              </div>
            </section>;
          })}
        </div>
      )}
      {assignmentId === null && assignments.result && <TeachingPagination page={assignments.result.page} pageSize={assignments.result.pageSize} total={assignments.result.total} baseHref={`/training/${params.orgSlug}`} />}
    </main>
  );
}
