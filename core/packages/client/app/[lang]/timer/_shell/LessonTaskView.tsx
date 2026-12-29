'use client';

import { useMemo, useEffect, useEffectEvent, useRef, useState } from 'react';
import { platformDrillScramble } from '@cuberoot/shared/platform-drill-state';
import { platformDrills, platformTraceSupported, platformTaskRequiresTrace, platformTimeQualifies, platformContinuity, platformTaskQualifies, type PlatformMoveTrace, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { timerEventIdFromSelector, type EventId, type TimerPhase } from '@cuberoot/shared/timer';
import { isAssessmentSolve, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { ArrowRight, BookOpen, Check, CircleCheck, CircleMinus, Gauge, History, House, Pause, RotateCcw, Target, Timer } from '@app-foundation/icons/lucide';
import { TimerPenaltyActions } from '@cuberoot/timer-ui';
import AppLink from '@/components/AppLink';
import SettingsDialog from '@/components/SettingsDialog';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { getOwnerKey, loginHref, useOwnerKey } from '@/lib/auth-store';
import { getSmartCubeTask, submitSmartCubeAttempt } from '@/lib/teaching/smart-cube';
import { uuidV4 } from '@/lib/training-evidence';
import { platformDisplayText } from '@/lib/platform-types';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { completeLessonTask, notifyHomework, subscribeHomework, lessonTaskHref, loadLessonTask, loadLessonTasks, platformDrillName, rememberHomework, submitLessonAttempt } from '@/lib/platform-timer-task';
import { eventDisplayName } from '@/lib/wca-events';
import SoloView from './SoloView';
import type { SoloSession } from './SoloSession';
import { createLessonSensor, LessonContinuity } from './LessonContinuity';
import '@cuberoot/timer-ui/timer-penalty-actions.css';
import './timer-stage-assessment.css';
import './timer-lesson-task.css';

type Attempt = AssessmentSolve & { solveId: string; submitted: boolean; selfQualified?: boolean; trace?: PlatformMoveTrace; scramble?: string };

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
    {t('下一项作业', 'Next task')}<ArrowRight size={16} aria-hidden />
  </AppLink>;
}

function TaskLinks({ task, trainingOrg }: { task: PlatformTimerAssignment; trainingOrg?: string }) {
  const t = useT();
  if (trainingOrg) return <AppLink className="stage-test-button" data-primary replace href={`/training/${encodeURIComponent(trainingOrg)}`}>
    {t('返回训练任务', 'Back to assignments')}
  </AppLink>;
  return <div className="lesson-task-links">
    <AppLink className="course-quiet-action" replace href="/platform"><House size={16} aria-hidden />{t('学习空间', 'Learning home')}</AppLink>
    <AppLink className="course-quiet-action" replace href={platformCourseLessonHref(task.courseId, task.lessonId)}><BookOpen size={16} aria-hidden />{t('查看课时', 'View lesson')}</AppLink>
  </div>;
}

function LessonProgress({ task }: { task: PlatformTimerAssignment }) {
  const t = useT();
  const count = task.timerTask.targetCount;
  const value = task.qualifiedCount;
  return <div className="course-progress-track" role="progressbar" aria-label={t('作业进度', 'Task progress')}
    aria-valuemin={0} aria-valuemax={count} aria-valuenow={value}>
    {count <= 12 ? Array.from({ length: count }, (_, i) => <span key={i} data-filled={i < value || undefined} />)
      : <span><i style={{ width: `${Math.min(100, value / count * 100)}%` }} /></span>}
  </div>;
}

function TaskRequirements({ task }: { task: PlatformTimerAssignment }) {
  const t = useT();
  const { maxMs, maxGapMs, minTps, maxTps } = task.timerTask;
  const speed = minTps != null && maxTps != null ? `${minTps}–${maxTps}`
    : minTps != null ? `≥ ${minTps}` : maxTps != null ? `≤ ${maxTps}` : undefined;
  if (maxMs === null && !speed && maxGapMs == null) return null;
  return <div className="lesson-targets">
    {maxMs !== null && <span><Timer size={15} aria-hidden />{t(`每把 ≤ ${maxMs / 1000} 秒`, `≤ ${maxMs / 1000}s per solve`)}</span>}
    {speed && <span><Gauge size={15} aria-hidden />{t(`平均 ${speed} TPS`, `Avg ${speed} TPS`)}</span>}
    {maxGapMs != null && <span><Pause size={14} aria-hidden />{t(`停顿 ≤ ${maxGapMs / 1000} 秒`, `Pause ≤ ${maxGapMs / 1000}s`)}</span>}
  </div>;
}

function displayTps(tps: number, { minTps, maxTps }: PlatformTimerAssignment['timerTask']) {
  const fixed = tps.toFixed(2);
  if (minTps !== undefined && tps < minTps && Number(fixed) === minTps) return '< ' + minTps;
  if (maxTps !== undefined && tps > maxTps && Number(fixed) === maxTps) return '> ' + maxTps;
  return fixed;
}

function ContinuityResult({ task, attempt, previous = false }: { task: PlatformTimerAssignment; attempt: Attempt; previous?: boolean }) {
  const t = useT();
  const { maxGapMs, minTps, maxTps } = task.timerTask;
  const stats = attempt.trace && platformContinuity(attempt.ms, attempt.trace.moveTimesMs);
  if (!stats) return null;
  const gapOk = maxGapMs === undefined || stats.longestGapMs <= maxGapMs;
  const slow = minTps !== undefined && stats.tps < minTps;
  const fast = maxTps !== undefined && stats.tps > maxTps;
  const qualifies = platformTaskQualifies(task.timerTask, attempt, attempt.trace?.moveTimesMs);
  const timeOk = platformTimeQualifies(task.timerTask, attempt);
  const verdict = qualifies ? t('达标', 'Qualified')
    : !timeOk ? t('超出限时', 'Over time')
    : !gapOk ? t('停顿过长', 'Pause too long')
    : slow ? t('转速偏低', 'TPS too low')
    : fast ? t('转速过快', 'TPS too high')
    : t('未达标', 'Not qualified');
  const time = `${(attempt.ms / 1000).toFixed(3)} s`;
  const rate = `${displayTps(stats.tps, task.timerTask)} TPS`;
  const gap = attempt.trace?.estimatedTime ? '—' : `${stats.longestGapMs / 1000} s`;
  if (previous) return <div className="lesson-last">
    <strong data-qualified={qualifies}>{t('上把', 'Last solve')} <span>{verdict}</span></strong>
    <span data-qualified={timeOk}>{time}</span>
    <span data-qualified={!fast && !slow}>{rate}</span>
    <span data-qualified={gapOk}>{t('最长停顿', 'Longest gap')} {gap}</span>
  </div>;
  return <section className="lesson-continuity-result">
    <strong data-qualified={qualifies} role="status">{task.completed ? t('最后一把', 'Final solve') : verdict}</strong>
    <div>
      <span data-qualified={timeOk}>{t('用时', 'Time')} <b>{time}</b></span>
      <span>{t('步数', 'Moves')} <b>{attempt.trace?.moves.length}</b></span>
      <span data-qualified={gapOk}>{t('最长停顿', 'Longest gap')} <b>{gap}</b></span>
      <span data-qualified={!fast && !slow}>{t('平均转速', 'Average speed')} <b>{rate}</b></span>
    </div>
    {!qualifies && <p>{t('本把不计入，已达标的把数保留。', 'This solve does not count. Earlier qualifying solves are kept.')}</p>}
  </section>;
}

function LessonTimerGuide({ phase, cancel }: {
  phase: TimerPhase; cancel: () => void;
}) {
  const t = useT();
  if (phase === 'stopped') return null;
  const canCancel = phase === 'inspecting' || phase === 'running';
  return <div className="lesson-timer-guide">
    <strong role="status" aria-atomic="true">
      {phase === 'inspecting' && t('观察中，按住空格或数字准备计时', 'Inspecting. Hold Space or the digits to get ready.')}
      {phase === 'holding' && t('准备中，继续按住', 'Keep holding…')}
      {phase === 'ready' && t('已就绪，松手开始计时', 'Ready. Release to start.')}
      {phase === 'running' && t('计时中，按空格或点数字停止', 'Timing. Press Space or tap the digits to stop.')}
    </strong>
    {canCancel && <button type="button" className="btn-secondary" aria-keyshortcuts="Escape" onClick={cancel}>
      {t('取消本把', 'Cancel')} <span aria-hidden>Esc</span>
    </button>}
  </div>;
}

function LessonRun({ initial, owner, event, reload, version, trainingOrg }: {
  initial: PlatformTimerAssignment; owner: string; event: EventId; reload: () => void; version?: string; trainingOrg?: string;
}) {
  const t = useT();
  const language = useLang();
  const [official, setOfficial] = useState(initial);
  // Extra sets live only on this screen. Never reuse the official outbox or mutate a finished assignment.
  const [practice, setPractice] = useState<PlatformTimerAssignment>();
  const task = practice ?? official;
  const { lessonId, taskVersion, timerTask, completed, qualifiedCount, attemptCount } = task;
  const storageKey = trainingOrg ? `cuberoot-school-timer:v1:${owner}:${trainingOrg}:${lessonId}:${taskVersion}`
    : `cuberoot-lesson-timer:v1:${owner}:${lessonId}:${taskVersion}`;
  const [attempt, setAttempt] = useState(() => {
    const saved = completed ? undefined : readAttempt(storageKey);
    if (trainingOrg && (!saved?.trace || saved.trace.attemptIndex !== attemptCount || saved.trace.scramble !== task.continuityScramble)) return;
    return saved;
  });
  const [generated, setGenerated] = useState<{ round: number; scramble: string }>();
  const hasTurnTargets = platformTaskRequiresTrace(timerTask);
  const [confirming, setConfirming] = useState(false);
  const [manualError, setManualError] = useState(false);
  const manualKey = useRef<string | null>(null);
  const [lastTrace, setLastTrace] = useState<Attempt>();
  const last = lastTrace?.trace && lastTrace.trace.attemptIndex === attemptCount - 1
    && task.completionMethod !== 'manual' ? lastTrace : undefined;
  const [exiting, setExiting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  const sending = useRef<AbortController | null>(null);
  const timing = useRef(false);
  const paused = exiting || confirming;
  const blocked = paused || saving || !!attempt;
  const { continuityScramble } = task;
  const sensor = useMemo(() => continuityScramble && !completed
    ? createLessonSensor(timerTask, continuityScramble) : undefined, [timerTask, continuityScramble, attemptCount, completed]);
  const scramble = attempt?.trace?.scramble ?? attempt?.scramble ?? continuityScramble
    ?? (generated?.round === attemptCount ? generated.scramble : undefined);
  const [failedRound, setFailedRound] = useState<number>();
  const needsSetup = timerTask.drill && timerTask.drill !== 'full' && timerTask.drill !== 'slow' && !scramble && !completed;
  useEffect(() => {
    if (!needsSetup || !timerTask.drill || failedRound === attemptCount) return;
    const controller = new AbortController();
    const { signal } = controller;
    const drill = timerTask.drill;
    void import('./lessonDrillScramble').then(mod => mod.generateLessonDrill(timerTask.eventId, drill, signal))
      .then(value => { if (!signal.aborted) setGenerated({ round: attemptCount, scramble: value }); })
      .catch(() => { if (!signal.aborted) setFailedRound(attemptCount); });
    return () => controller.abort();
  }, [needsSetup, timerTask, failedRound, attemptCount]);
  useEffect(() => {
    if (official.completed) storeAttempt(storageKey);
  }, [official.completed, storageKey]);

  useEffect(() => () => sending.current?.abort(), []);

  const applyProgress = useEffectEvent((next: PlatformTimerAssignment) => {
    // Changing the round also changes the scramble. Keep the pad active until
    // the learner stops the timer. Submission returns the latest shared tally.
    if (!next.completed && (timing.current || attempt)) return;
    setOfficial(current => !current.completed && (next.completed || next.attemptCount > current.attemptCount) ? next : current);
  });

  useEffect(() => {
    if (trainingOrg || official.completed) return;
    let controller: AbortController | undefined;
    const unsubscribe = subscribeHomework(() => {
      if (sending.current || owner !== getOwnerKey()) return;
      controller?.abort();
      const refresh = new AbortController();
      controller = refresh;
      void loadLessonTask(lessonId, refresh.signal, taskVersion).then(next => {
        if (refresh.signal.aborted || sending.current || owner !== getOwnerKey()) return;
        applyProgress(next);
      }).catch(() => { /* Preserve a pending solve when offline. */ });
    });
    return () => { unsubscribe(); controller?.abort(); };
  }, [owner, lessonId, taskVersion, official.completed, trainingOrg]);

  function practiceRound(count: number, qualified: number, selfReportedCount = 0): PlatformTimerAssignment {
    const done = qualified >= timerTask.targetCount;
    const { eventId, drill } = timerTask;
    return {
      ...official, attemptCount: count, qualifiedCount: qualified, selfReportedCount, completed: done,
      completionMethod: null, completedAt: null,
      continuityScramble: !done && platformTraceSupported(eventId, drill)
        ? platformDrillScramble(eventId, drill, Math.random) : undefined,
    };
  }

  function startPractice() {
    setConfirming(false);
    setExiting(false);
    setStale(false);
    setAttempt(undefined);
    setLastTrace(undefined);
    setGenerated(undefined);
    setPractice(practiceRound(0, 0));
    timing.current = false;
  }

  async function manual() {
    if (trainingOrg || !confirming || practice || completed || sending.current || owner !== getOwnerKey()) return;
    const controller = new AbortController();
    sending.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setManualError(false);
    setSaving(true);
    try {
      const next = await completeLessonTask(lessonId, taskVersion, manualKey.current ??= uuidV4(), controller.signal);
      if (owner !== getOwnerKey() || controller.signal.aborted) return;
      setConfirming(false);
      setOfficial(next);
      notifyHomework();
    } catch {
      setManualError(true);
    } finally {
      window.clearTimeout(timeout);
      sending.current = null;
      setSaving(false);
    }
  }

  function updateAttempt(next?: Attempt) {
    if (!practice) storeAttempt(storageKey, next);
    setAttempt(next);
  }
  async function confirm(result = attempt) {
    if (!result || (trainingOrg && !result.trace) || sending.current || owner !== getOwnerKey()) return;
    if (practice) {
      const pass = platformTaskQualifies(timerTask, result, result.trace?.moveTimesMs);
      setPractice(practiceRound(attemptCount + 1, qualifiedCount + Number(pass),
        (task.selfReportedCount ?? 0) + Number(pass && result.selfQualified === true)));
      setLastTrace(result.trace ? result : undefined);
      setAttempt(undefined);
      setGenerated(undefined);
      return;
    }
    const controller = new AbortController();
    sending.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setSaving(true);
    // After an ambiguous network failure, a retry must carry exactly the same payload.
    updateAttempt({ ...result, submitted: true });
    try {
      const { solveId, ms, penalty, trace, selfQualified } = result;
      const next = trainingOrg && trace
        ? await submitSmartCubeAttempt(trainingOrg, lessonId, { taskVersion, solveId, ms, trace }, controller.signal)
        : await submitLessonAttempt(lessonId, {
          taskVersion, eventId: timerTask.eventId, solveId, ms, penalty,
          ...(timerTask.drill && { drill: timerTask.drill }), ...(trace && { trace }),
          ...(selfQualified !== undefined && { selfQualified }),
        }, controller.signal);
      if (controller.signal.aborted || getOwnerKey() !== owner) return;
      if (next.taskVersion !== taskVersion || (trainingOrg && (next.courseId !== trainingOrg || next.lessonId !== lessonId))) {
        storeAttempt(storageKey);
        setStale(true);
        return;
      }
      setOfficial(current => current.attemptCount > next.attemptCount ? current : next);
      setLastTrace(result.trace ? result : undefined);
      updateAttempt();
      setGenerated(undefined);
      if (!trainingOrg) notifyHomework();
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

  const selfReported = task.selfReportedCount
    ? t(`其中 ${task.selfReportedCount} 把由你确认达标`, `Self-assessed passes: ${task.selfReportedCount}`) : null;
  const drill = platformDrills(timerTask.eventId).find(item => item.id === (timerTask.drill ?? 'full'));
  const title = platformDisplayText(t(task.titleZh || task.titleEn, task.titleEn || task.titleZh));
  const subject = <>
    <span>{eventDisplayName(timerTask.eventId, language === 'zh')}</span>
    {drill && <span>{platformDrillName(drill, language === 'zh')}</span>}
  </>;
  const position = (task.taskCount ?? 1) > 1 ? `${(task.taskIndex ?? 0) + 1}/${task.taskCount}` : '';
  const countLabel = t(`已达标 ${qualifiedCount} / ${timerTask.targetCount} 把`, `${qualifiedCount} of ${timerTask.targetCount} qualified`);
  const attempts = t(`共计时 ${attemptCount} 把`, `${attemptCount} ${attemptCount === 1 ? 'attempt' : 'attempts'}`);
  if (completed) return <main className="stage-test lesson-timer-finished">
    <div className="lesson-result">
      <div className="lesson-result-check"><Check size={30} strokeWidth={2.5} aria-hidden /></div>
      <h1>{practice ? t('本组练习已完成', 'Practice set complete') : (task.taskCount ?? 1) > 1 ? t(`第 ${(task.taskIndex ?? 0) + 1} 项作业已完成`, `Task ${(task.taskIndex ?? 0) + 1} complete`) : t('作业已完成', 'Task complete')}</h1>
      <p className="lesson-result-subject">{subject}</p>
      <TaskRequirements task={task} />
      <div className="lesson-result-progress">
        <div className="course-timer-line"><strong>{countLabel}</strong><span>{attempts}</span></div>
        <LessonProgress task={task} />
        {task.completionMethod === 'manual' && <p>{t('已手动标记完成', 'Completed manually')}</p>}
        {selfReported && <p>{selfReported}</p>}
      </div>
      {last && <ContinuityResult task={task} attempt={last} />}
      <div className="stage-test-actions">
        {!trainingOrg && (official.taskCount ?? 1) > 1 && <NextAssignment task={official} />}
        <button type="button" className="stage-test-button" onClick={startPractice}>
          <RotateCcw size={16} aria-hidden />{t('再练一组', 'Practise again')}
        </button>
      </div>
      <TaskLinks task={official} trainingOrg={trainingOrg} />
    </div>
  </main>;

  const assessTurns = attempt && !attempt.trace && hasTurnTargets && platformTimeQualifies(timerTask, attempt);
  const qualifies = attempt && platformTaskQualifies(timerTask, attempt, attempt.trace?.moveTimesMs);
  const selfCheck = timerTask.maxGapMs === undefined ? t('平均转速达标了吗？', 'Did you meet the average TPS target?')
    : timerTask.minTps === undefined && timerTask.maxTps === undefined ? t('最长停顿达标了吗？', 'Did you stay within the pause limit?')
    : t('转速和停顿都达标了吗？', 'Did you meet both the TPS and pause targets?');
  const feedback = attempt && (attempt.trace ? <ContinuityResult task={task} attempt={attempt} /> :
    assessTurns && !attempt.submitted ? <strong className="lesson-verdict" role="status">{selfCheck}</strong> :
    <strong className="lesson-verdict" data-qualified={qualifies} role="status">{qualifies ? <>
      <CircleCheck size={17} aria-hidden />{attempt.submitted ? t('本把达标', 'Qualifies')
        : t('本把达标，确认后计入进度', 'Qualifies. Confirm to count this solve.')}</> : <>
      <CircleMinus size={17} aria-hidden />{attempt.penalty === 'dnf'
        ? t('DNF，本把不计入达标把数', 'A DNF won\'t count toward the goal.')
        : !platformTimeQualifies(timerTask, attempt) ? t('超出限时，本把不计入达标把数', 'This solve exceeded the time limit and won\'t count.')
        : t('本把未达标，已有进度保留', 'This solve won\'t count. Previous progress is saved.')}</>}</strong>);
  const actions = attempt && <div className="lesson-timer-actions">
    {!attempt.trace && <div className="course-penalty"><span>{t('罚时', 'Penalty')}</span><TimerPenaltyActions value={attempt.penalty} language={language} disabled={attempt.submitted}
      onChange={penalty => updateAttempt({ ...attempt, penalty })} /></div>}
    {stale ? <p role="alert">{t('这把成绩未能提交，请核对当前作业。', 'Could not save this solve. Check the current task.')}
      {version ? <AppLink className="stage-test-button" replace href={platformCourseLessonHref(task.courseId, lessonId)}>
        {t('返回课时', 'Back to lesson')}</AppLink>
        : <button type="button" className="stage-test-button" onClick={reload}>{t('重新加载', 'Reload')}</button>}</p> : <>
      {attempt.submitted && !saving && <p role="alert">{t('未能确认提交结果，请重试。', 'Could not confirm the submission. Please retry.')}</p>}
      <div className="stage-test-actions">
        {assessTurns && !attempt.submitted ? <>
          <button type="button" className="stage-test-button" disabled={saving} onClick={() => void confirm({ ...attempt, selfQualified: false })}>
            {t('本把未达标', 'Missed target')}
          </button>
          <button type="button" className="stage-test-button" data-primary disabled={saving} onClick={() => void confirm({ ...attempt, selfQualified: true })}>
            {t('确认达标', 'Confirm pass')}
          </button>
        </> : <button type="button" autoFocus className="stage-test-button" data-primary disabled={saving} onClick={() => void confirm()}>
          {saving ? t('正在提交…', 'Submitting…') : attempt.submitted ? t('重试', 'Retry') : t('确认成绩', 'Confirm result')}
        </button>}
      </div>
    </>}
  </div>;

  if (trainingOrg && !sensor) return <main className="stage-test course-timer-empty">
    <p role="alert">{t('无法核对本次打乱，请重新加载任务。', 'Cannot verify this scramble. Reload the assignment.')}</p>
    <button className="stage-test-button" type="button" onClick={reload}>{t('重新加载', 'Reload')}</button>
    <TaskLinks task={official} trainingOrg={trainingOrg} />
  </main>;

  if (needsSetup) return failedRound === attemptCount
    ? <button className="stage-test-button" type="button" onClick={() => setFailedRound(undefined)}>{t('重新加载打乱', 'Reload scramble')}</button>
    : <ClientLoadStatus />;

  const session: SoloSession = {
    blocked,
    solves: attempt ? [{
      id: attempt.solveId, event, ts: 0, timeMs: attempt.ms, scramble: scramble ?? '',
      penalty: attempt.penalty === 'dnf' ? 'DNF' : attempt.penalty,
    }] : [],
    onExit: () => { if (!saving) setExiting(true); },
    onSolve(solve) {
      if (trainingOrg || blocked || completed || sending.current || owner !== getOwnerKey()) return;
      const ms = Math.min(86_400_000, Math.max(1, Math.round(solve.timeMs)));
      const penalty = solve.penalty === 'DNF' || solve.penalty === 'DNS' ? 'dnf' : solve.penalty;
      updateAttempt({ ms, penalty, scramble: solve.scramble, solveId: uuidV4(), submitted: false });
    },
    progress: <section className="course-timer-heading lesson-timer-goal" aria-label={t('作业要求', 'Task goals')}>
      <div className="course-timer-line">
        <strong><Target size={17} aria-hidden />{practice ? t('加练', 'Practice') : trainingOrg ? t('训练任务', 'Training task') : t('课时作业', 'Homework')}{position && <small>{position}</small>}</strong>
        <span className="lesson-timer-title" title={title}>{title}</span>
        <span role="status">{countLabel}</span>
      </div>
      <LessonProgress task={task} />
      <div className="lesson-objective"><strong>{subject}</strong><TaskRequirements task={task} /></div>
      {drill && drill.id !== 'full' && drill.id !== 'slow' && <p>{t(drill.hintZh, drill.hintEn)}</p>}
    </section>,
    actions,
    lesson: {
      event, scramble, round: attemptCount, rule: timerTask, sensor, feedback, smartCubeOnly: !!trainingOrg,
      contentLabel: drill && drill.id !== 'full' ? t(drill.zh, drill.en) : undefined,
      onActiveChange(active) { timing.current = active; },
      onFinish({ ms, moves, moveTimesMs, estimatedTime }) {
        if (!continuityScramble || blocked || sending.current || owner !== getOwnerKey()) return;
        void confirm({ ms, penalty: 'ok', trace: { moves, moveTimesMs, scramble: continuityScramble,
          attemptIndex: attemptCount, ...(estimatedTime && { estimatedTime }) }, solveId: uuidV4(), submitted: false });
      },
      guide: (phase, cancel) => trainingOrg ? <p className="lesson-timer-help" role="status">
        {t('请连接智能魔方，按打乱转动后自动计时。', 'Connect a smart cube and follow the scramble to start automatic timing.')}
      </p> : <LessonTimerGuide phase={phase} cancel={cancel} />,
      controls: reset => sensor && !blocked && <LessonContinuity rule={timerTask} sensor={sensor} onReset={reset} />,
    },
    devices: !blocked && (!trainingOrg || practice) && <div className="lesson-timer-devices" data-no-timer>
      {practice ? <span className="lesson-timer-help">{t('加练中，不影响作业成绩', 'Extra practice won\'t affect your homework.')}</span> :
        <button type="button" className="course-quiet-action" onClick={() => { setManualError(false); setConfirming(true); }}>
          <CircleCheck size={16} aria-hidden />{t('手动标记完成', 'Mark complete manually')}
        </button>}
    </div>,
    statistics: <div className="lesson-timer-progress" role="status">
      <span className="lesson-attempt-count"><History size={15} aria-hidden />{attempts}</span>
      {selfReported && <span>{selfReported}</span>}
      {last && <ContinuityResult task={task} attempt={last} previous />}
    </div>,
  };
  return <>
    <SoloView assessment={session} />
    {confirming && <SettingsDialog panelClassName="course-timer-dialog" label={t('手动标记完成？', 'Mark homework complete?')} heading
      dismissDisabled={saving} onClose={() => setConfirming(false)}>
      {close => <>
        <p>{countLabel}</p>
        <LessonProgress task={task} />
        <p>{t('已达标的把数会保留。完成后仍可加练，成绩不再计入作业。', 'Your progress is saved. You can keep practising after completion without changing this result.')}</p>
        {manualError && <p role="alert">{t('未能标记完成，请重试。', 'Could not mark complete. Please retry.')}</p>}
        <div className="stage-test-actions">
          <button type="button" className="stage-test-button" disabled={saving} onClick={close}>{t('取消', 'Cancel')}</button>
          <button type="button" className="stage-test-button" data-primary disabled={saving} onClick={() => void manual()}>
            {t('确认完成', 'Confirm completion')}
          </button>
        </div>
      </>}
    </SettingsDialog>}
    {exiting && <SettingsDialog panelClassName="course-timer-dialog" label={t('退出作业？', 'Exit homework?')} heading
      renderCloseButton={() => null} onClose={() => setExiting(false)}>
      {close => <div className="stage-test-actions lesson-exit-actions">
        <button type="button" className="stage-test-button" onClick={close}>{t('继续作业', 'Continue homework')}</button>
        <AppLink className="stage-test-button" data-primary replace href={trainingOrg ? `/training/${encodeURIComponent(trainingOrg)}` : '/platform'}>{t('确认退出', 'Confirm exit')}</AppLink>
      </div>}
    </SettingsDialog>}
  </>;
}

type TaskProps = { lessonId: string; version?: string; trainingOrg?: string };

function LessonTaskLoader({ lessonId, owner, version, trainingOrg }: TaskProps & { owner: string }) {
  const t = useT();
  const [assignment, setAssignment] = useState<PlatformTimerAssignment | null>();
  const [retry, setRetry] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const request = trainingOrg ? getSmartCubeTask(trainingOrg, lessonId, controller.signal)
      : loadLessonTask(lessonId, controller.signal, version);
    void request.then(data => {
      if (controller.signal.aborted || owner !== getOwnerKey()) return;
      if (trainingOrg && (data.lessonId !== lessonId || data.courseId !== trainingOrg)) {
        setUnavailable(true);
        setAssignment(null);
        return;
      }
      if (!trainingOrg) rememberHomework(owner, lessonId);
      setAssignment(data);
    }).catch(error => {
      if (controller.signal.aborted) return;
      setUnavailable(error?.status === 409 || error?.status === 404);
      setAssignment(null);
    });
    return () => controller.abort();
  }, [lessonId, owner, version, retry, trainingOrg]);
  const reload = () => { setAssignment(undefined); setRetry(n => n + 1); };
  if (assignment === undefined) return <ClientLoadStatus />;
  const event = assignment && timerEventIdFromSelector(assignment.timerTask.eventId);
  if (!assignment || !event) return <main className="stage-test course-timer-empty">
    <p role="alert">{unavailable && trainingOrg ? t('任务已变更或不可用，请返回训练任务核对。', 'Assignment unavailable. Check your school assignments.')
      : unavailable ? t('作业已变更，请从学习空间选择最新作业。', 'The task has changed. Choose an updated task from the learning home.')
      : t('无法加载这份计时作业。', 'Unable to load this timer task.')}</p>
    <div className="stage-test-actions">
      {!unavailable && <button type="button" className="stage-test-button" onClick={reload}>{t('重试', 'Retry')}</button>}
      <AppLink className="stage-test-button" href={trainingOrg ? `/training/${encodeURIComponent(trainingOrg)}` : '/platform'}>
        {trainingOrg ? t('返回训练任务', 'Back to assignments') : t('返回学习空间', 'Back to learning home')}
      </AppLink>
    </div>
  </main>;
  return <LessonRun initial={assignment} event={event} owner={owner} reload={reload} version={version} trainingOrg={trainingOrg} />;
}

export default function LessonTaskView({ lessonId, version, trainingOrg }: TaskProps) {
  const owner = useOwnerKey();
  const t = useT();
  useDocumentTitle('计时作业', 'Timer task');
  if (!owner) return <main className="stage-test course-timer-empty">
    <AppLink className="stage-test-button" data-primary href={loginHref()}>{t('登录后完成计时作业', 'Sign in to complete the timer task')}</AppLink>
  </main>;
  return <LessonTaskLoader key={`${owner}:${trainingOrg ?? ''}:${lessonId}:${version ?? ''}`} trainingOrg={trainingOrg} owner={owner} lessonId={lessonId} version={version} />;
}
