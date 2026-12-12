'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { platformContinuity, platformTaskQualifies, type PlatformMoveTrace, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { timerEventIdFromSelector, type EventId } from '@cuberoot/shared/timer';
import { isAssessmentSolve, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { TimerPenaltyActions } from '@cuberoot/timer-ui';
import AppLink from '@/components/AppLink';
import SettingsDialog from '@/components/SettingsDialog';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { getOwnerKey, loginHref, useOwnerKey } from '@/lib/auth-store';
import { uuidV4 } from '@/lib/training-evidence';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { lessonTaskHref, loadLessonTask, loadLessonTasks, platformTaskGoal, rememberHomework, submitLessonAttempt } from '@/lib/platform-timer-task';
import { LessonTimerWorkspace } from './LessonTimerWorkspace';
import type { LessonContinuityLive } from './LessonContinuity';
import { GuidedScramble, useGuidedTimer } from './GuidedTimer';
import './timer-stage-assessment.css';
import './timer-lesson-task.css';

const LessonContinuity = lazy(() => import('./LessonContinuity').then(m => ({ default: m.LessonContinuity })));
type Attempt = AssessmentSolve & { solveId: string; submitted: boolean; trace?: PlatformMoveTrace; scramble?: string };

function readAttempt(key: string): Attempt | undefined {
  try {
    const attempt = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Attempt | null;
    if (attempt && isAssessmentSolve(attempt) && typeof attempt.submitted === 'boolean'
      && typeof attempt.solveId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attempt.solveId)) return attempt;
  } catch { /* A blocked browser store still permits a run in memory. */ }
}

function storeAttempt(key: string, attempt?: Attempt) {
  try {
    if (attempt) sessionStorage.setItem(key, JSON.stringify(attempt));
    else sessionStorage.removeItem(key);
  } catch { /* Keep the same in-memory ID across retries. */ }
}

function NextAssignment({ task }: { task: PlatformTimerAssignment }) {
  const t = useT();
  const [next, setNext] = useState<PlatformTimerAssignment>();
  useEffect(() => {
    const controller = new AbortController();
    void loadLessonTasks(task.lessonId, controller.signal).then(rows => {
      if (controller.signal.aborted) return;
      const remaining = rows.filter(row => !row.completed && row.taskVersion !== task.taskVersion);
      setNext(remaining.find(row => (row.taskIndex ?? 0) > (task.taskIndex ?? 0)) ?? remaining[0]);
    }).catch(() => { /* The lesson and learning home are still available. */ });
    return () => controller.abort();
  }, [task]);
  if (!next) return null;
  return <AppLink className="stage-test-button" data-primary replace
    href={lessonTaskHref(next.lessonId, next.timerTask, next.taskVersion)}>
    {t('下一项作业', 'Next task')}
  </AppLink>;
}

function TaskLinks({ task }: { task: PlatformTimerAssignment }) {
  const t = useT();
  return <div className="stage-test-actions">
    {task.completed && (task.taskCount ?? 1) > 1 && <NextAssignment task={task} />}
    <AppLink className="stage-test-button" replace href="/platform">{t('学习空间', 'Learning home')}</AppLink>
    <AppLink className="stage-test-button" replace href={platformCourseLessonHref(task.courseId, task.lessonId)}>{t('查看课时', 'View lesson')}</AppLink>
  </div>;
}

function ContinuityResult({ task, attempt }: { task: PlatformTimerAssignment; attempt: Attempt }) {
  const t = useT();
  const { maxGapMs, maxTps } = task.timerTask;
  if (attempt?.trace) {
    const stats = platformContinuity(attempt.ms, attempt.trace.moveTimesMs);
    if (stats && maxGapMs && maxTps) {
      const gapOk = stats.longestGapMs <= maxGapMs;
      const rateOk = stats.tps <= maxTps;
      const exactOver = !rateOk && Number(stats.tps.toFixed(2)) === maxTps;
      const verdict = gapOk && rateOk ? t('本把达标', 'Qualifies')
        : !gapOk && !rateOk ? t('停顿过长，转速也过快', 'Both limits exceeded')
        : !gapOk ? t('最长停顿超出上限', 'Gap limit exceeded') : t('平均转速过快', 'Average speed above limit');
      return <section className="lesson-continuity-result">
        <strong data-qualified={gapOk && rateOk} role="status">{verdict}</strong>
        <p>{t(`${attempt.trace.moves.length} 步 · ${(attempt.ms / 1000).toFixed(3)} 秒`, `${attempt.trace.moves.length} moves · ${(attempt.ms / 1000).toFixed(3)} s`)}</p>
        <div>
          <span data-qualified={gapOk}>
            {t('最长停顿', 'Longest gap')} <b>{stats.longestGapMs / 1000} s</b>
          </span>
          <span data-qualified={rateOk}>
            {t('平均转速', 'Average speed')} <b>{exactOver ? `> ${maxTps}` : stats.tps.toFixed(2)} TPS</b>
          </span>
        </div>
        {(!gapOk || !rateOk) && <p>{t('本把不计入，已达标的把数保留。', 'This solve does not count. Earlier qualifying solves are kept.')}</p>}
      </section>;
    }
  }
  return null;
}

function LessonRun({ initial, owner, event, reload, version }: {
  initial: PlatformTimerAssignment; owner: string; event: EventId; reload: () => void; version?: string;
}) {
  const t = useT();
  const language = useLang();
  const [task, setTask] = useState(initial);
  const { lessonId, taskVersion, timerTask, completed, qualifiedCount, attemptCount } = task;
  const storageKey = `cuberoot-lesson-timer:v1:${owner}:${lessonId}:${taskVersion}`;
  const [attempt, setAttempt] = useState(() => completed ? undefined : readAttempt(storageKey));
  const [scramble, setScramble] = useState<string | undefined>(attempt?.scramble);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  const sending = useRef<AbortController | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const slow = timerTask.drill === 'slow';
  const paused = exiting || settingsOpen;
  const enabled = !slow && !!scramble && !attempt && !completed && !paused;
  const { timer, input, digits } = useGuidedTimer(record, enabled, attempt, 3);
  useEffect(() => {
    if (completed) storeAttempt(storageKey);
  }, [completed, storageKey]);

  useEffect(() => () => sending.current?.abort(), []);

  function updateAttempt(next?: Attempt) {
    storeAttempt(storageKey, next);
    setAttempt(next);
  }
  function record(solve: AssessmentSolve) {
    if (!enabled || owner !== getOwnerKey()) return;
    updateAttempt({ ...solve, scramble, solveId: uuidV4(), submitted: false });
  }
  async function confirm() {
    if (!attempt || sending.current || owner !== getOwnerKey()) return;
    const controller = new AbortController();
    sending.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setSaving(true);
    // After an ambiguous network failure, a retry must carry exactly the same payload.
    updateAttempt({ ...attempt, submitted: true });
    try {
      const { solveId, ms, penalty, trace } = attempt;
      const next = await submitLessonAttempt(lessonId, {
        taskVersion, eventId: timerTask.eventId, solveId, ms, penalty,
        ...(timerTask.drill && { drill: timerTask.drill }), ...(trace && { trace }),
      }, controller.signal);
      if (controller.signal.aborted || getOwnerKey() !== owner) return;
      if (next.taskVersion !== taskVersion) { setStale(true); return; }
      setTask(current => current.attemptCount > next.attemptCount ? current : next);
      updateAttempt();
      setScramble(undefined);
      timer.reset();
    } catch (error) {
      if (error && typeof error === 'object' && 'status' in error && [400, 403, 404, 409].includes(Number(error.status))) {
        storeAttempt(storageKey);
        setStale(true);
      }
    } finally {
      window.clearTimeout(timeout);
      sending.current = null;
      setSaving(false);
    }
  }

  if (completed) return <main className="stage-test lesson-timer-finished">
    <h1>{(task.taskCount ?? 1) > 1 ? t(`第 ${(task.taskIndex ?? 0) + 1} 项作业已完成`, `Task ${(task.taskIndex ?? 0) + 1} complete`) : t('作业已完成', 'Task complete')}</h1>
    <p>{platformTaskGoal(timerTask, language === 'zh')}</p>
    <strong>{t(`已达标 ${qualifiedCount} / ${timerTask.targetCount} 把`, `${qualifiedCount} of ${timerTask.targetCount} qualified`)}</strong>
    <p>{t(`共计时 ${attemptCount} 把`, `Attempts · ${attemptCount}`)}</p>
    <TaskLinks task={task} />
  </main>;

  const qualifies = attempt && platformTaskQualifies(timerTask, attempt, attempt.trace?.moveTimesMs);
  const feedback = attempt && (slow ? <ContinuityResult task={task} attempt={attempt} /> :
    <strong data-qualified={qualifies} role="status">{qualifies ? t('本把达标', 'Qualifies')
      : t('本把未达标，已有进度保留', 'This attempt won’t count. Previous results are saved.')}</strong>);
  const actions = attempt && <div className="lesson-timer-actions">
    {!slow && <TimerPenaltyActions value={attempt.penalty} language={language} disabled={attempt.submitted}
      onChange={penalty => updateAttempt({ ...attempt, penalty })} />}
    {stale ? <p role="alert">{t('这把成绩未能提交，请核对当前作业。', 'Could not save this solve. Check the current task.')}
      {version ? <AppLink className="stage-test-button" replace href={platformCourseLessonHref(task.courseId, lessonId)}>
        {t('返回课时', 'Back to lesson')}</AppLink>
        : <button type="button" className="stage-test-button" onClick={reload}>{t('重新加载', 'Reload')}</button>}</p> : <>
      {attempt.submitted && !saving && <p role="alert">{t('未能确认提交结果，请重试。', 'Could not confirm the submission. Please retry.')}</p>}
      <div className="stage-test-actions">
        <button type="button" autoFocus className="stage-test-button" data-primary disabled={saving} onClick={() => void confirm()}>
          {saving ? t('正在提交…', 'Submitting…') : attempt.submitted ? t('重试', 'Retry') : t('确认成绩', 'Confirm result')}
        </button>
      </div>
    </>}
  </div>;

  function workspace(live?: LessonContinuityLive) {
    return <LessonTimerWorkspace task={task} event={event} surfaceRef={surface} input={input} enabled={enabled}
      phase={attempt ? 'stopped' : timer.phase} digits={digits} saving={saving} live={live}
      scramble={scramble} scrambleSlot={!slow && (!attempt || scramble) && (
        <GuidedScramble event={event} eventId={timerTask.eventId} drill={timerTask.drill}
          scramble={scramble} interactive={enabled} onGenerated={setScramble} />)}
      actions={actions} feedback={feedback}
      settingsOpen={settingsOpen} onSettings={setSettingsOpen}
      onExit={() => { timer.cancelPress(); setExiting(true); }} />;
  }

  const { continuityScramble } = task;
  return <>
    {slow && !attempt ? continuityScramble && timerTask.maxGapMs && timerTask.maxTps
      ? <Suspense fallback={<ClientLoadStatus />}>
        <LessonContinuity key={continuityScramble} eventId={timerTask.eventId} disabled={paused}
          maxGapMs={timerTask.maxGapMs} maxTps={timerTask.maxTps} scramble={continuityScramble}
          onFinish={({ ms, moves, moveTimesMs }) => {
            if (getOwnerKey() !== owner || paused) return;
            updateAttempt({ ms, penalty: 'ok', trace: { moves, moveTimesMs, scramble: continuityScramble },
              solveId: uuidV4(), submitted: false });
          }}>{workspace}</LessonContinuity>
      </Suspense>
      : <button className="stage-test-button" type="button" onClick={reload}>{t('重新加载打乱', 'Reload scramble')}</button>
      : workspace()}
    {exiting && <SettingsDialog label={t('退出作业？', 'Exit task?')} heading onClose={() => setExiting(false)}>
      <p>{t('已提交的成绩会保留。', 'Submitted results are saved.')}</p>
      <TaskLinks task={task} />
    </SettingsDialog>}
  </>;
}

function LessonTaskLoader({ lessonId, owner, version }: { lessonId: string; owner: string; version?: string }) {
  const t = useT();
  const [assignment, setAssignment] = useState<PlatformTimerAssignment | null>();
  const [retry, setRetry] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void loadLessonTask(lessonId, controller.signal, version).then(data => {
      if (controller.signal.aborted) return;
      rememberHomework(owner, lessonId);
      setAssignment(data);
    }).catch(error => {
      if (controller.signal.aborted) return;
      setUnavailable(error?.status === 409 || error?.status === 404);
      setAssignment(null);
    });
    return () => controller.abort();
  }, [lessonId, owner, version, retry]);
  const reload = () => { setAssignment(undefined); setRetry(n => n + 1); };
  if (assignment === undefined) return <ClientLoadStatus />;
  const event = assignment && timerEventIdFromSelector(assignment.timerTask.eventId);
  if (!assignment || !event) return <main className="stage-test">
    <p role="alert">{unavailable ? t('作业已变更，请从今日练习选择最新作业。', 'The task has changed. Choose an updated task from today’s practice.')
      : t('无法加载这份计时作业。', 'Unable to load this timer task.')}</p>
    <div className="stage-test-actions">
      {!unavailable && <button type="button" className="stage-test-button" onClick={reload}>{t('重试', 'Retry')}</button>}
      <AppLink href="/platform">{t('返回今日练习', 'Back to today’s practice')}</AppLink>
    </div>
  </main>;
  return <LessonRun initial={assignment} event={event} owner={owner} reload={reload} version={version} />;
}

export default function LessonTaskView({ lessonId, version }: { lessonId: string; version?: string }) {
  const owner = useOwnerKey();
  const t = useT();
  useDocumentTitle('计时作业', 'Timer task');
  if (!owner) return <main className="stage-test">
    <AppLink href={loginHref()}>{t('登录后完成计时作业', 'Sign in to complete the timer task')}</AppLink>
  </main>;
  return <LessonTaskLoader key={`${owner}:${lessonId}:${version ?? ''}`} owner={owner} lessonId={lessonId} version={version} />;
}
