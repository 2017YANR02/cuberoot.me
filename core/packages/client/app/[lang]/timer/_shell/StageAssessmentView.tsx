'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChartNoAxesColumn, LogOut, RotateCcw, Timer } from '@app-foundation/icons/lucide';
import { useRouter } from 'next/navigation';
import { TimerPenaltyActions } from '@cuberoot/timer-ui';
import { assessmentStages, assessmentTime, stageFromAo5, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import AppLink from '@/components/AppLink';
import { eventDisplayName, eventProseName } from '@/lib/wca-events';
import SettingsDialog from '@/components/SettingsDialog';
import { getOwnerKey, useOwnerKey } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { useT } from '@/hooks/useT';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { persistDraft, readDraft, type Draft } from '@/lib/platform-assessment-draft';
import { saveStageEstimate } from '@/lib/platform-stage-estimate';
import { accountLearningStage } from '@/lib/platform-stage-preference';
import { learningStage } from '@/lib/platform-learning-path';
import {
  asAssessmentStage, assessmentEvent, assessmentScore, practiceMilestone, practiceMilestoneName, readStageAssessment,
  savePracticeStage, storeStageAssessment, type AssessmentEvent,
} from '@/lib/platform-stage-assessment';
import { formatAo5, useStageGap } from '@/components/platform/home/StageSummary';
import type { Penalty, Solve } from '../_lib/types';
import SoloView from './SoloView';
import type { SoloSession } from './SoloSession';
import '@cuberoot/timer-ui/timer-penalty-actions.css';
import './timer-stage-assessment.css';

export type StageAssessmentSession = SoloSession & Required<Pick<SoloSession, 'onScramble' | 'onPenalty'>>;

function assessmentPenalty(penalty: Penalty): AssessmentSolve['penalty'] {
  return penalty === 'DNF' || penalty === 'DNS' ? 'dnf' : penalty;
}

function score(solve: AssessmentSolve) {
  const cents = assessmentTime(solve);
  return cents < 0 ? 'DNF' : formatAo5(cents * 10) + (solve.penalty === '+2' ? '+' : '');
}

function ScoreStrip({ solves, excluded, count }: { count: number; solves: AssessmentSolve[]; excluded?: number[] }) {
  const t = useT();
  return <ol className="stage-test-scores" aria-label={t(`${count} 把成绩`, `${count} solves`)}>
    {Array.from({ length: count }, (_, index) => {
      const solve = solves[index];
      const dropped = excluded?.includes(index);
      const time = solve ? score(solve) : '—';
      return <li key={index} data-filled={!!solve || undefined} data-dropped={dropped || undefined}
        aria-current={index === solves.length ? 'step' : undefined}>
        <span className="sr-only">{t(`第 ${index + 1} 把`, `Solve ${index + 1}`)} </span>
        <span>{time}</span>
        {dropped && <span className="sr-only"> {t('不计入平均', 'Excluded from average')}</span>}
      </li>;
    })}
  </ol>;
}

function Assessment({ owner, returnTo, test, quick }: { owner: string; returnTo: string; test: AssessmentEvent; quick: boolean }) {
  const { event, puzzle } = test;
  const count = quick ? 1 : test.count;
  const three = event === '333';
  const bestOfThree = count === 3;
  const t = useT();
  const language = useLang();
  const router = useRouter();
  const explicitEnglish = useExplicitEnglishPath();
  const mobile = useIsMobile(759);
  const [draft, setDraft] = useState<Draft>(() => quick ? { solves: [] } : readDraft(owner, test));
  const [retention, setRetention] = useState<ReturnType<typeof persistDraft>>('none');
  const [initialScramble] = useState(draft.scramble);
  const [attempt, setAttempt] = useState(0);
  const [ui, setUi] = useState<'ready' | 'exit'>('ready');
  const [saveFailed, setSaveFailed] = useState(false);
  const [synchronizing, setSynchronizing] = useState(false);
  // allow-hydration-volatile-state: TimerShell imports this view with ssr:false, and a resumed test needs the original baseline before saving.
  const [promotionBase] = useState(() => {
    if (quick || !three) return;
    try {
      return asAssessmentStage(sessionStorage.getItem(`cuberoot-stage-baseline:${owner}`)) ?? readStageAssessment(owner)?.stage;
    } catch { return readStageAssessment(owner)?.stage; }
  });
  const sync = useRef<AbortController | null>(null);
  const leaving = useRef(false);
  useEffect(() => () => sync.current?.abort(), []);
  const complete = draft.solves.length === count;
  const blocked = complete || ui === 'exit' || synchronizing;
  const solves = useMemo(() => draft.solves.map(({ ms, penalty }) => ({ ms, penalty })), [draft.solves]);
  const timerSolves = useMemo(() => draft.solves.map<Solve>(({ id, ts, ms, penalty }) => ({
    id, ts, event, timeMs: ms, penalty: penalty === 'dnf' ? 'DNF' : penalty, scramble: '',
  })), [draft.solves, event]);
  const latest = draft.solves.at(-1);
  const scoreMs = assessmentScore(solves, count);
  const stage = stageFromAo5(three && !quick ? scoreMs : null);
  const name = three ? learningStage(stage).name : practiceMilestoneName(practiceMilestone(scoreMs));
  const gap = useStageGap(stage, scoreMs);
  const heading = quick ? t('单把快测', 'One-solve estimate') : three ? t('五把测评', 'Five-solve assessment')
    : t(`${eventDisplayName(puzzle, true)}测试`, `${eventDisplayName(puzzle, false)} test`);
  useDocumentTitle(quick || three ? heading : `${eventProseName(puzzle, true)}成绩测试`,
    quick || three ? heading : `${eventProseName(puzzle, false)} test`);

  const onScramble = useCallback((scramble: string) => {
    setDraft(current => current.solves.length === count || current.scramble === scramble
      ? current : { ...current, scramble });
  }, [count]);
  const onSolve = useCallback(({ id, ts, timeMs, penalty, event: solvedEvent }: Solve) => {
    if (blocked || event !== solvedEvent || !Number.isFinite(timeMs)) return;
    const ms = Math.min(86_400_000, Math.max(1, Math.round(timeMs)));
    const measuredAt = new Date().toISOString();
    setDraft(current => {
      if (current.solves.length >= count || current.solves.some(solve => solve.id === id)) return current;
      const next = [...current.solves, { id, ts, ms, penalty: assessmentPenalty(penalty) }];
      return { solves: next, measuredAt: next.length === count ? measuredAt : undefined };
    });
  }, [blocked, count, event]);
  const onPenalty = useCallback((id: string, penalty: Penalty) => {
    if (synchronizing || ui === 'exit') return;
    setDraft(current => ({ ...current,
      solves: current.solves.map(solve => solve.id === id ? { ...solve, penalty: assessmentPenalty(penalty) } : solve),
    }));
  }, [synchronizing, ui]);

  useEffect(() => {
    if (quick || leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    setRetention(persistDraft(owner, event, draft));
    if (!complete || !draft.measuredAt) return;
    if (!three) {
      setSaveFailed(!savePracticeStage(owner, test, { measurement: { solves, measuredAt: draft.measuredAt } }));
      return;
    }
    storeStageAssessment(owner, { stage, ao5Ms: scoreMs, solves, measuredAt: draft.measuredAt });
    try {
      if (promotionBase && assessmentStages.indexOf(stage) > assessmentStages.indexOf(promotionBase)) {
        sessionStorage.setItem('cuberoot-stage-assessment-promotion', JSON.stringify({ owner, measuredAt: draft.measuredAt }));
      } else {
        sessionStorage.removeItem('cuberoot-stage-assessment-promotion');
      }
    } catch { /* Promotion copy is optional when storage is unavailable. */ }
  }, [owner, draft, solves, complete, stage, scoreMs, promotionBase, test, event, three, quick]);

  const penalties = latest && <TimerPenaltyActions value={latest.penalty} disabled={synchronizing} language={language}
    onChange={value => onPenalty(latest.id, value === 'dnf' ? 'DNF' : value)} />;
  const nextSolve = Math.min(count, draft.solves.length + 1);
  const ranked = draft.solves.map((solve, index) => ({ index, time: assessmentTime(solve) }))
    .sort((a, b) => (a.time < 0 ? Infinity : a.time) - (b.time < 0 ? Infinity : b.time));
  function leave(pause = false) {
    if (leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    leaving.current = true;
    if (!pause && !quick) persistDraft(owner, event);
    router.replace(explicitEnglish && !returnTo.startsWith('/zh/') ? `/en${returnTo}` : returnTo);
  }
  async function returnWithResult() {
    if (sync.current || leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    if (quick) {
      if (scoreMs == null || scoreMs <= 0) return;
      if (!saveStageEstimate(owner, event, { kind: 'single', ms: scoreMs })) {
        setSaveFailed(true);
        return;
      }
      leave();
      return;
    }
    if (three && owner !== 'guest' && getOwnerKey() === owner && draft.measuredAt) {
      const controller = new AbortController();
      sync.current = controller;
      setSynchronizing(true);
      try {
        await accountLearningStage(AbortSignal.any([controller.signal, AbortSignal.timeout(2500)]), stage, false, {
          ao5Ms: scoreMs, solves, measuredAt: draft.measuredAt,
        });
      } catch { /* The device result remains readable without a background upload. */ }
      if (controller.signal.aborted) return;
    }
    leave();
  }
  const onExit = () => { if (!blocked) setUi('exit'); };
  const canPause = !!latest && retention !== 'none';
  const session: StageAssessmentSession = {
    assessmentRound: { event, count }, solves: timerSolves,
    ao5Label: complete && count === 5 ? formatAo5(scoreMs) : undefined,
    initialScramble: attempt === 0 ? initialScramble : undefined,
    blocked, onScramble, onSolve, onPenalty, onExit,
    progress: <section className="course-timer-heading stage-test-progress" aria-label={heading}>
      <div className="course-timer-line">
        <strong><Timer size={17} aria-hidden />{heading}</strong>
        <span role="status">{t(`第 ${nextSolve} / ${count} 把`, `Solve ${nextSolve} of ${count}`)}</span>
      </div>
      {!quick && <ScoreStrip count={count} solves={solves} />}
    </section>,
    statistics: !complete && <div className="stage-test-controls" data-no-timer>
      {latest ? <div className="course-penalty">
        <span>{t('上把罚时', 'Last penalty')}</span>{penalties}
      </div> : <span className="stage-test-method"><ChartNoAxesColumn size={16} aria-hidden />
        {quick ? t('单次成绩仅供粗估，随时可调整。', 'One solve gives a rough estimate you can change anytime.')
          : bestOfThree ? t('三把取最快有效成绩', 'Best of 3 counts the fastest valid solve.')
          : t('每把 1 分钟，至少需 5 分钟，另加打乱时间。', 'At 1 min per solve, allow at least 5 min plus scrambling time.')}
      </span>}
    </div>,
    devices: !complete && <button type="button" className="course-quiet-action" onClick={onExit}>
      <LogOut size={16} aria-hidden />{latest ? t('暂停测评', 'Pause test') : t('先去学习', 'Study now')}
    </button>,
  };
  return <>
    <SoloView key={attempt} assessment={session} />
    {ui === 'exit' && <SettingsDialog label={latest ? t('暂停测评？', 'Pause the assessment?') : t('先去学习？', 'Study now?')}
      panelClassName="course-timer-dialog stage-test-exit" heading onClose={() => setUi('ready')}>
      <p>{!latest ? t('退出后将返回学习空间，原阶段不变。', 'Return to learning without changing your stage.')
        : retention === 'device' ? t(`已测 ${solves.length} 把，可在本机浏览器继续。`, `Saved ${solves.length} of ${count} solves. Resume in this browser.`)
        : retention === 'tab' ? t('本机存储不可用，请在关闭此标签页前续测。', 'Storage unavailable. Resume before closing this tab.')
        : t('无法保存进度。退出后需要重新测评。', 'Progress could not be saved. Leaving will discard this test.')}</p>
      <div className="stage-test-actions">
        {canPause && <button type="button" className="stage-test-button" data-primary onClick={() => leave(true)}>{t('暂停，先去学习', 'Pause and study')}</button>}
        <button type="button" className="stage-test-button" onClick={() => setUi('ready')}>{t('继续测试', 'Keep testing')}</button>
        <button type="button" className="stage-test-button" data-discard={!!latest || undefined} data-primary={!latest || undefined} onClick={() => leave()}>
          {latest ? t('放弃本次测评', 'Discard test') : t('退出测试', 'Exit test')}
        </button>
      </div>
    </SettingsDialog>}
    {complete && ui !== 'exit' && <SettingsDialog label={quick ? t('快测结果', 'Quick result') : t('测评结果', 'Assessment results')}
      heading dismissDisabled={synchronizing} mobileSheet={mobile}
      surface="solid" panelClassName="course-timer-dialog stage-test-results" onClose={() => leave()}>
      <div className="stage-test-average" role="status">
        <small>{quick ? t('单次成绩', 'Single') : bestOfThree ? t('三次最佳（Bo3）', 'Best of 3 (Bo3)') : t('五次平均（Ao5）', 'Average of 5 (Ao5)')}</small>
        <div><strong>{formatAo5(scoreMs)}</strong>{scoreMs !== null && <span>{t('秒', 's')}</span>}</div>
        {quick ? <p>{scoreMs == null || scoreMs <= 0
          ? t('这把没有有效用时。可以再测一次或先去学习。', 'No valid time. Try again or start learning.')
          : t('单次成绩波动较大，不代表稳定水平，也不算 Ao5。课程推荐可随时调整。', 'Times vary. One solve is not an Ao5 or a measure of consistency. You can adjust your recommendations anytime.')}</p>
          : <><b>{t(name.zh, name.en)}</b>
            {three ? <p>{gap}</p> : !saveFailed && <p>{t('本次成绩已保存在本机', 'Result saved on this device')}</p>}
          </>}
        {saveFailed && <p role="alert">{t('无法保存到本机', 'Could not save on this device')}</p>}
      </div>
      {!quick && <div className="stage-test-breakdown">
        <ScoreStrip count={count} solves={solves} excluded={bestOfThree ? undefined : [ranked[0].index, ranked[4].index]} />
        {!bestOfThree && <p>{t('去掉最快和最慢两把，取中间三把的平均用时。', 'Drop the fastest and slowest solves and average the other three.')}</p>}
      </div>}
      <div className="course-penalty"><span>{t(`第 ${count} 把罚时`, `Solve ${count} penalty`)}</span>{penalties}</div>
      <div className="stage-test-actions">
        {(!quick || (scoreMs != null && scoreMs > 0)) && <button type="button" className="stage-test-button" data-primary disabled={synchronizing} onClick={() => void returnWithResult()}>
          {synchronizing ? t('保存中…', 'Saving…') : quick ? t('暂用这把推荐课程', 'Use this estimate') : t('回到学习首页', 'Back to learning')}<ArrowRight size={16} aria-hidden />
        </button>}
        <button type="button" className="stage-test-button" disabled={synchronizing} onClick={() => { setSaveFailed(false); setDraft({ solves: [] }); setAttempt(value => value + 1); }}><RotateCcw size={15} aria-hidden />{t('再测一次', 'Test again')}</button>
        {quick && <button type="button" className="stage-test-button" onClick={() => leave()}>{t('先去学习', 'Study now')}</button>}
      </div>
    </SettingsDialog>}
  </>;
}

export default function StageAssessmentView({ returnTo, eventId, quick = false }: { returnTo: string; eventId?: string; quick?: boolean }) {
  const t = useT();
  // Only the explicit stage route can update the account's 3×3 syllabus.
  const test = useMemo(() => assessmentEvent(eventId ?? '333'), [eventId]);
  const owner = useOwnerKey() || 'guest';
  const startingOwner = useRef<string | null>(null);
  useEffect(() => {
    if ((getOwnerKey() || 'guest') === owner) startingOwner.current ??= owner;
  }, [owner]);
  if (!test || (eventId !== undefined && test.event === '333')) return <main className="stage-test">
    <p>{t('此项目暂不支持计时测评', 'Timed tests are unavailable for this puzzle.')}</p>
    <AppLink href={returnTo}>{t('回到学习首页', 'Back to learning')}</AppLink>
  </main>;
  return <Assessment key={owner + ':' + test.event + ':' + quick} quick={quick} owner={owner} returnTo={startingOwner.current && startingOwner.current !== owner ? t('/zh/platform', '/platform') : returnTo} test={test} />;
}
