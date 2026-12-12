'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { TimerPenaltyActions } from '@cuberoot/timer-ui';
import { assessmentAverage, assessmentStages, assessmentTime, isAssessmentSolve, stageFromAo5, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import SettingsDialog from '@/components/SettingsDialog';
import { getOwnerKey, useOwnerKey } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { useT } from '@/hooks/useT';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { accountLearningStage } from '@/lib/platform-stage-preference';
import { learningStage } from '@/lib/platform-learning-path';
import { asAssessmentStage, readStageAssessment, storeStageAssessment } from '@/lib/platform-stage-assessment';
import { formatAo5, HomeAssessmentSlots, useStageGap } from '@/components/platform/home/StageSummary';
import type { Penalty, Solve } from '../_lib/types';
import SoloView from './SoloView';
import '@cuberoot/timer-ui/timer-penalty-actions.css';
import './timer-stage-assessment.css';

export interface StageAssessmentSession {
  solves: Solve[];
  initialScramble?: string;
  /** Stage scoring truncates each solve to centiseconds before trimming. */
  ao5Label?: string;
  onScramble(scramble: string): void;
  onSolve(solve: Solve): void;
  onPenalty(id: string, penalty: Penalty): void;
  blocked: boolean;
  onExit(): void;
  progress: ReactNode;
  actions: ReactNode;
}

const draftKey = 'cuberoot-stage-assessment-draft';
type DraftSolve = AssessmentSolve & Pick<Solve, 'id' | 'ts'>;
type Draft = { solves: DraftSolve[]; scramble?: string; measuredAt?: string };

function readDraft(owner: string): Draft {
  try {
    const value = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
    if (value?.owner === owner && Array.isArray(value.solves) && value.solves.length <= 5 && value.solves.every(isAssessmentSolve)) {
      // Older drafts only have ms and penalty. Give each result a stable timer identity.
      const measuredAt = typeof value.measuredAt === 'string' && Number.isFinite(Date.parse(value.measuredAt))
        ? value.measuredAt : undefined;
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

function persistDraft(owner: string, draft?: Draft) {
  try {
    if (draft) sessionStorage.setItem(draftKey, JSON.stringify({ ...draft, owner }));
    else sessionStorage.removeItem(draftKey);
  } catch { /* Browser storage is optional. */ }
}

function assessmentPenalty(penalty: Penalty): AssessmentSolve['penalty'] {
  return penalty === 'DNF' || penalty === 'DNS' ? 'dnf' : penalty;
}

function score(solve: AssessmentSolve) {
  const cents = assessmentTime(solve);
  return cents < 0 ? 'DNF' : formatAo5(cents * 10) + (solve.penalty === '+2' ? '+' : '');
}

function Assessment({ owner, returnTo }: { owner: string; returnTo: string }) {
  const t = useT();
  const language = useLang();
  const router = useRouter();
  const explicitEnglish = useExplicitEnglishPath();
  const mobile = useIsMobile(759);
  const [draft, setDraft] = useState(() => readDraft(owner));
  const [initialScramble] = useState(draft.scramble);
  const [attempt, setAttempt] = useState(0);
  const [ui, setUi] = useState<'ready' | 'exit'>('ready');
  const [synchronizing, setSynchronizing] = useState(false);
  // allow-hydration-volatile-state: TimerShell imports this view with ssr:false, and a resumed test needs the original baseline before saving.
  const [promotionBase] = useState(() => {
    try {
      return asAssessmentStage(sessionStorage.getItem(`cuberoot-stage-baseline:${owner}`)) ?? readStageAssessment(owner)?.stage;
    } catch { return readStageAssessment(owner)?.stage; }
  });
  const sync = useRef<AbortController | null>(null);
  const leaving = useRef(false);
  useEffect(() => () => sync.current?.abort(), []);
  const complete = draft.solves.length === 5;
  const blocked = complete || ui === 'exit' || synchronizing;
  const solves = useMemo(() => draft.solves.map(({ ms, penalty }) => ({ ms, penalty })), [draft.solves]);
  const timerSolves = useMemo(() => draft.solves.map<Solve>(({ id, ts, ms, penalty }) => ({
    id, ts, event: '333', timeMs: ms, penalty: penalty === 'dnf' ? 'DNF' : penalty, scramble: '',
  })), [draft.solves]);
  const latest = draft.solves.at(-1);
  const ao5Ms = assessmentAverage(solves);
  const stage = stageFromAo5(ao5Ms);
  const name = learningStage(stage).name;
  const gap = useStageGap(stage, ao5Ms);
  useDocumentTitle('五把定档测试', 'Five-solve stage test');

  const onScramble = useCallback((scramble: string) => {
    setDraft(current => current.solves.length === 5 || current.scramble === scramble
      ? current : { ...current, scramble });
  }, []);
  const onSolve = useCallback(({ id, ts, timeMs, penalty }: Solve) => {
    if (blocked || !Number.isFinite(timeMs)) return;
    const ms = Math.min(86_400_000, Math.max(1, Math.round(timeMs)));
    const measuredAt = new Date().toISOString();
    setDraft(current => {
      if (current.solves.length >= 5 || current.solves.some(solve => solve.id === id)) return current;
      const next = [...current.solves, { id, ts, ms, penalty: assessmentPenalty(penalty) }];
      return { solves: next, measuredAt: next.length === 5 ? measuredAt : undefined };
    });
  }, [blocked]);
  const onPenalty = useCallback((id: string, penalty: Penalty) => {
    if (synchronizing || ui === 'exit') return;
    setDraft(current => ({ ...current,
      solves: current.solves.map(solve => solve.id === id ? { ...solve, penalty: assessmentPenalty(penalty) } : solve),
    }));
  }, [synchronizing, ui]);

  useEffect(() => {
    if (leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    persistDraft(owner, draft);
    if (!complete || !draft.measuredAt) return;
    storeStageAssessment(owner, { stage, ao5Ms, solves, measuredAt: draft.measuredAt });
    try {
      if (promotionBase && assessmentStages.indexOf(stage) > assessmentStages.indexOf(promotionBase)) {
        sessionStorage.setItem('cuberoot-stage-assessment-promotion', JSON.stringify({ owner, measuredAt: draft.measuredAt }));
      } else {
        sessionStorage.removeItem('cuberoot-stage-assessment-promotion');
      }
    } catch { /* Promotion copy is optional when storage is unavailable. */ }
  }, [owner, draft, solves, complete, stage, ao5Ms, promotionBase]);

  const penalties = latest && <TimerPenaltyActions value={latest.penalty} disabled={synchronizing} language={language}
    onChange={value => onPenalty(latest.id, value === 'dnf' ? 'DNF' : value)} />;
  const nextSolve = Math.min(5, draft.solves.length + 1);
  const ranked = draft.solves.map((solve, index) => ({ index, time: assessmentTime(solve) }))
    .sort((a, b) => (a.time < 0 ? Infinity : a.time) - (b.time < 0 ? Infinity : b.time));
  function leave() {
    if (leaving.current || (getOwnerKey() || 'guest') !== owner) return;
    leaving.current = true;
    persistDraft(owner);
    router.replace(explicitEnglish && !returnTo.startsWith('/zh/') ? `/en${returnTo}` : returnTo);
  }
  async function returnWithResult() {
    if (sync.current) return;
    if (owner !== 'guest' && getOwnerKey() === owner && draft.measuredAt) {
      const controller = new AbortController();
      sync.current = controller;
      setSynchronizing(true);
      try {
        await accountLearningStage(AbortSignal.any([controller.signal, AbortSignal.timeout(2500)]), stage, false, {
          ao5Ms, solves, measuredAt: draft.measuredAt,
        });
      } catch { /* The learning homepage retries from the device record. */ }
      if (controller.signal.aborted) return;
    }
    leave();
  }
  const onExit = () => { if (!blocked) setUi('exit'); };
  const session: StageAssessmentSession = {
    solves: timerSolves,
    ao5Label: complete ? formatAo5(ao5Ms) : undefined,
    initialScramble: attempt === 0 ? initialScramble : undefined,
    blocked, onScramble, onSolve, onPenalty, onExit,
    progress: <div className="stage-test-progress surface-chrome" role="status">
      <span>{t(`第 ${nextSolve} / 5 把`, `Solve ${nextSolve} of 5`)}</span>
      <HomeAssessmentSlots scores={solves.map(score)} active={!complete} />
    </div>,
    actions: !complete && <div className="stage-test-controls" data-no-timer>
      {penalties}
      <button type="button" className="stage-test-link" onClick={onExit}>{t('退出测试', 'Exit test')}</button>
    </div>,
  };
  return <>
    <SoloView key={attempt} assessment={session} />
    {ui === 'exit' && <SettingsDialog label={t('退出定档测试？', 'Exit the stage test?')} heading onClose={() => setUi('ready')}>
      <p>{t('当前测试草稿将被清除。', 'Your current draft will be cleared.')}</p>
      <div className="stage-test-actions"><button type="button" className="stage-test-button" onClick={() => setUi('ready')}>{t('继续测试', 'Keep testing')}</button>
        <button type="button" className="stage-test-button" data-primary onClick={leave}>{t('退出测试', 'Exit test')}</button></div>
    </SettingsDialog>}
    {complete && ui !== 'exit' && <SettingsDialog label={t('定档结果', 'Stage test results')} heading dismissDisabled mobileSheet={mobile}
      panelClassName="stage-test-results" renderCloseButton={() => null} onClose={() => {}}>
      <ol className="stage-test-scores">{draft.solves.map((solve, index) => <li key={index}>
        {ranked[0]?.index === index || ranked.at(-1)?.index === index ? `(${score(solve)})` : score(solve)}
      </li>)}</ol>
      {penalties}
      <div className="stage-test-average"><small>Ao5</small><strong>{formatAo5(ao5Ms)}</strong></div>
      <p><strong>{t(name.zh, name.en)}</strong></p><p>{gap}</p>
      <div className="stage-test-actions">
        <button type="button" className="stage-test-button" data-primary disabled={synchronizing} onClick={() => void returnWithResult()}>{t('回到学习首页', 'Back to learning')}</button>
        <button type="button" className="stage-test-button" disabled={synchronizing} onClick={() => { setDraft({ solves: [] }); setAttempt(value => value + 1); }}>{t('再测一次', 'Test again')}</button>
      </div>
    </SettingsDialog>}
  </>;
}

export default function StageAssessmentView({ returnTo }: { returnTo: string }) {
  const owner = useOwnerKey() || 'guest';
  return <Assessment key={owner} owner={owner} returnTo={returnTo} />;
}
