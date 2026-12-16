'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChartNoAxesColumn, LogOut, RotateCcw, Timer } from '@app-foundation/icons/lucide';
import { useRouter } from 'next/navigation';
import { TimerPenaltyActions } from '@cuberoot/timer-ui';
import { assessmentStages, assessmentTime, isAssessmentSolve, stageFromAo5, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import AppLink from '@/components/AppLink';
import { eventDisplayName, eventProseName } from '@/lib/wca-events';
import SettingsDialog from '@/components/SettingsDialog';
import { getOwnerKey, useOwnerKey } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { useT } from '@/hooks/useT';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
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

const legacyDraftKey = 'cuberoot-stage-assessment-draft';
const draftKey = (owner: string, event: string) => `${legacyDraftKey}:${owner}:${event}`;
type DraftSolve = AssessmentSolve & Pick<Solve, 'id' | 'ts'>;
type Draft = { solves: DraftSolve[]; scramble?: string; measuredAt?: string };

function readDraft(owner: string, { event, count }: AssessmentEvent): Draft {
  try {
    const stored = sessionStorage.getItem(draftKey(owner, event))
      ?? (event === '333' ? sessionStorage.getItem(legacyDraftKey) : null);
    const value = JSON.parse(stored ?? 'null');
    if (value?.owner === owner && Array.isArray(value.solves) && value.solves.length <= count && value.solves.every(isAssessmentSolve)) {
      // Older drafts only have ms and penalty. Give each result a stable timer identity.
      const measuredAt = typeof value.measuredAt === 'string' && Number.isFinite(Date.parse(value.measuredAt))
        ? value.measuredAt : undefined;
      if (value.solves.length === count && !measuredAt) return { solves: [] };
      const end = measuredAt ? Date.parse(measuredAt) : Date.now();
      const solves = value.solves.map(({ ms, penalty, id, ts }: DraftSolve, index: number) => ({
        ms, penalty,
        id: typeof id === 'string' && id ? id : `stage-${index}`,
        ts: Number.isSafeInteger(ts) ? ts : end - (value.solves.length - 1 - index),
      }));
      return { solves, scramble: typeof value.scramble === 'string' ? value.scramble : undefined, measuredAt };
    }
  } catch { /* The draft can also live for the lifetime of the page. */ }
  return { solves: [] };
}

function persistDraft(owner: string, event: string, draft?: Draft) {
  try {
    if (draft) sessionStorage.setItem(draftKey(owner, event), JSON.stringify({ ...draft, owner }));
    else sessionStorage.removeItem(draftKey(owner, event));
    if (event === '333' && JSON.parse(sessionStorage.getItem(legacyDraftKey) ?? 'null')?.owner === owner) {
      sessionStorage.removeItem(legacyDraftKey);
    }
  } catch { /* Browser storage is optional. */ }
}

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

function Assessment({ owner, returnTo, test }: { owner: string; returnTo: string; test: AssessmentEvent }) {
  const { event, puzzle, count } = test;
  const three = event === '333';
  const bestOfThree = count === 3;
  const t = useT();
  const language = useLang();
  const router = useRouter();
  const explicitEnglish = useExplicitEnglishPath();
  const mobile = useIsMobile(759);
  const [draft, setDraft] = useState(() => readDraft(owner, test));
  const [initialScramble] = useState(draft.scramble);
  const [attempt, setAttempt] = useState(0);
  const [ui, setUi] = useState<'ready' | 'exit'>('ready');
  const [saveFailed, setSaveFailed] = useState(false);
  const [synchronizing, setSynchronizing] = useState(false);
  // allow-hydration-volatile-state: TimerShell imports this view with ssr:false, and a resumed test needs the original baseline before saving.
  const [promotionBase] = useState(() => {
    if (!three) return;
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
  const stage = stageFromAo5(three ? scoreMs : null);
  const name = three ? learningStage(stage).name : practiceMilestoneName(practiceMilestone(scoreMs));
  const gap = useStageGap(stage, scoreMs);
  const heading = three ? t('五把定档测试', 'Five-solve stage test')
    : t(`${eventDisplayName(puzzle, true)}测试`, `${eventDisplayName(puzzle, false)} test`);
  useDocumentTitle(three ? '五把定档测试' : `${eventProseName(puzzle, true)}成绩测试`,
    three ? 'Five-solve stage test' : `${eventProseName(puzzle, false)} test`);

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
    if (leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    persistDraft(owner, event, draft);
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
  }, [owner, draft, solves, complete, stage, scoreMs, promotionBase, test, event, three]);

  const penalties = latest && <TimerPenaltyActions value={latest.penalty} disabled={synchronizing} language={language}
    onChange={value => onPenalty(latest.id, value === 'dnf' ? 'DNF' : value)} />;
  const nextSolve = Math.min(count, draft.solves.length + 1);
  const ranked = draft.solves.map((solve, index) => ({ index, time: assessmentTime(solve) }))
    .sort((a, b) => (a.time < 0 ? Infinity : a.time) - (b.time < 0 ? Infinity : b.time));
  function leave() {
    if (leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    leaving.current = true;
    persistDraft(owner, event);
    router.replace(explicitEnglish && !returnTo.startsWith('/zh/') ? `/en${returnTo}` : returnTo);
  }
  async function returnWithResult() {
    if (sync.current) return;
    if (three && owner !== 'guest' && getOwnerKey() === owner && draft.measuredAt) {
      const controller = new AbortController();
      sync.current = controller;
      setSynchronizing(true);
      try {
        await accountLearningStage(AbortSignal.any([controller.signal, AbortSignal.timeout(2500)]), stage, false, {
          ao5Ms: scoreMs, solves, measuredAt: draft.measuredAt,
        });
      } catch { /* The learning homepage retries from the device record. */ }
      if (controller.signal.aborted) return;
    }
    leave();
  }
  const onExit = () => { if (!blocked) setUi('exit'); };
  const session: StageAssessmentSession = {
    assessmentRound: test, solves: timerSolves,
    ao5Label: complete && !bestOfThree ? formatAo5(scoreMs) : undefined,
    initialScramble: attempt === 0 ? initialScramble : undefined,
    blocked, onScramble, onSolve, onPenalty, onExit,
    progress: <section className="course-timer-heading stage-test-progress" aria-label={heading}>
      <div className="course-timer-line">
        <strong><Timer size={17} aria-hidden />{heading}</strong>
        <span role="status">{t(`第 ${nextSolve} / ${count} 把`, `Solve ${nextSolve} of ${count}`)}</span>
      </div>
      <ScoreStrip count={count} solves={solves} />
    </section>,
    statistics: !complete && <div className="stage-test-controls" data-no-timer>
      {latest ? <div className="course-penalty">
        <span>{t('上把罚时', 'Last penalty')}</span>{penalties}
      </div> : <span className="stage-test-method"><ChartNoAxesColumn size={16} aria-hidden />
        {bestOfThree ? t('三把取最快有效成绩', 'Best of 3 counts the fastest valid solve.') : t('去掉最快和最慢，取中间三把平均', 'Ao5 excludes the fastest and slowest solves.')}
      </span>}
    </div>,
    devices: !complete && <button type="button" className="course-quiet-action" onClick={onExit}>
      <LogOut size={16} aria-hidden />{t('退出测试', 'Exit test')}
    </button>,
  };
  return <>
    <SoloView key={attempt} assessment={session} />
    {ui === 'exit' && <SettingsDialog label={t('退出定档测试？', 'Exit the stage test?')} panelClassName="course-timer-dialog" heading onClose={() => setUi('ready')}>
      <p>{draft.solves.length ? t(`本次已测 ${draft.solves.length} 把。退出后将清除本次成绩，原阶段不变。`, 'Leaving discards the results of this test. Your stage will stay the same.')
        : t('退出后将返回学习空间，原阶段不变。', 'Return to learning without changing your stage.')}</p>
      <div className="stage-test-actions"><button type="button" className="stage-test-button" data-primary onClick={() => setUi('ready')}>{t('继续测试', 'Keep testing')}</button>
        <button type="button" className="stage-test-button" onClick={leave}>{t('退出测试', 'Exit test')}</button></div>
    </SettingsDialog>}
    {complete && ui !== 'exit' && <SettingsDialog label={t('定档结果', 'Stage test results')} heading dismissDisabled mobileSheet={mobile}
      surface="solid" panelClassName="course-timer-dialog stage-test-results" renderCloseButton={() => null} onClose={() => {}}>
      <div className="stage-test-average" role="status">
        <small>{bestOfThree ? t('三次最佳（Bo3）', 'Best of 3 (Bo3)') : t('五次平均（Ao5）', 'Average of 5 (Ao5)')}</small>
        <div><strong>{formatAo5(scoreMs)}</strong>{scoreMs !== null && <span>{t('秒', 's')}</span>}</div>
        <b>{t(name.zh, name.en)}</b>
        {three ? <p>{gap}</p> : saveFailed
          ? <p role="alert">{t('无法保存到本机', 'Could not save on this device')}</p>
          : <p>{t('本次成绩已保存在本机', 'Result saved on this device')}</p>}
      </div>
      <div className="stage-test-breakdown">
        <ScoreStrip count={count} solves={solves} excluded={bestOfThree ? undefined : [ranked[0].index, ranked[4].index]} />
        {!bestOfThree && <p>{t('划线的两把不计入平均', 'Crossed-out solves are excluded from the average.')}</p>}
      </div>
      <div className="course-penalty"><span>{t(`第 ${count} 把罚时`, `Solve ${count} penalty`)}</span>{penalties}</div>
      <div className="stage-test-actions">
        <button type="button" className="stage-test-button" data-primary disabled={synchronizing} onClick={() => void returnWithResult()}>
          {synchronizing ? t('保存中…', 'Saving…') : t('回到学习首页', 'Back to learning')}<ArrowRight size={16} aria-hidden />
        </button>
        <button type="button" className="stage-test-button" disabled={synchronizing} onClick={() => { setDraft({ solves: [] }); setAttempt(value => value + 1); }}><RotateCcw size={15} aria-hidden />{t('再测一次', 'Test again')}</button>
      </div>
    </SettingsDialog>}
  </>;
}

export default function StageAssessmentView({ returnTo, eventId }: { returnTo: string; eventId?: string }) {
  const t = useT();
  // Only the explicit stage route can update the account's 3×3 syllabus.
  const test = useMemo(() => assessmentEvent(eventId ?? '333'), [eventId]);
  const owner = useOwnerKey() || 'guest';
  if (!test || (eventId !== undefined && test.event === '333')) return <main className="stage-test">
    <p>{t('此项目暂不支持计时测评', 'Timed tests are unavailable for this puzzle.')}</p>
    <AppLink href={returnTo}>{t('回到学习首页', 'Back to learning')}</AppLink>
  </main>;
  return <Assessment key={owner + ':' + test.event} owner={owner} returnTo={returnTo} test={test} />;
}
