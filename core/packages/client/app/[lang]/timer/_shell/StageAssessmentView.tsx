'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TimerPenaltyActions, TimerScrambleStrip, shouldIgnoreTimerTarget } from '@cuberoot/timer-ui';
import { createRandomScrambleClient } from '@cuberoot/timer-ui/random-scramble';
import { formatTimerTimingDisplay, type SolveResult } from '@cuberoot/shared/timer';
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
import { getSettings } from '../_lib/settings';
import { useTimer } from '../_shared/useTimer';
import '@cuberoot/timer-ui/scramble-strip.css';
import '@cuberoot/timer-ui/timer-penalty-actions.css';
import './timer-stage-assessment.css';

const draftKey = 'cuberoot-stage-assessment-draft';
const random = createRandomScrambleClient();
type Draft = { solves: AssessmentSolve[]; scramble?: string; measuredAt?: string };

function readDraft(owner: string): Draft {
  try {
    const value = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
    if (value?.owner === owner && Array.isArray(value.solves) && value.solves.length <= 5 && value.solves.every(isAssessmentSolve)) {
      return { solves: value.solves, scramble: typeof value.scramble === 'string' ? value.scramble : undefined,
        measuredAt: typeof value.measuredAt === 'string' && Number.isFinite(Date.parse(value.measuredAt)) ? value.measuredAt : undefined };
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

function assessmentInspectionSec() {
  let choice = document.documentElement.dataset.installedTimerInspection;
  try { choice ??= sessionStorage.getItem('cuberoot.native-timer-inspection') ?? undefined; }
  catch { /* Browser settings are used when the host preference is unavailable. */ }
  return choice === '15' ? 15 : choice === '0' ? 0 : getSettings().inspectionSec;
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
  const [ui, setUi] = useState<'ready' | 'error' | 'exit'>('ready');
  const [retry, setRetry] = useState(0);
  const [synchronizing, setSynchronizing] = useState(false);
  // allow-hydration-volatile-state: TimerShell imports this view with ssr:false, and a resumed test needs the original baseline before saving.
  const [promotionBase] = useState(() => {
    try {
      return asAssessmentStage(sessionStorage.getItem(`cuberoot-stage-baseline:${owner}`)) ?? readStageAssessment(owner)?.stage;
    } catch { return readStageAssessment(owner)?.stage; }
  });
  const complete = draft.solves.length === 5;
  const latest = draft.solves.at(-1);
  const ao5Ms = assessmentAverage(draft.solves);
  const stage = stageFromAo5(ao5Ms);
  const name = learningStage(stage).name;
  const gap = useStageGap(stage, ao5Ms);
  const settings = getSettings();
  useDocumentTitle('五把定档测试', 'Five-solve stage test');

  function record(result: SolveResult) {
    const ms = Math.min(86400000, Math.max(1, Math.round(result.timeMs)));
    const measuredAt = new Date().toISOString();
    const penalty: AssessmentSolve['penalty'] = result.autoPenalty === 'DNF' ? 'dnf' : result.autoPenalty;
    setDraft(current => {
      if (current.solves.length >= 5) return current;
      const solves = [...current.solves, { ms, penalty }];
      return { solves, measuredAt: solves.length === 5 ? measuredAt : undefined };
    });
  }
  const timer = useTimer(record, undefined, () => ({ inspectionSec: assessmentInspectionSec() }));
  const enabled = Boolean(draft.scramble && !complete && ui !== 'exit');
  const canPenalize = timer.phase === 'idle' || timer.phase === 'stopped';

  useEffect(() => {
    persistDraft(owner, draft);
    if (!complete || !draft.measuredAt) return;
    storeStageAssessment(owner, { stage, ao5Ms, solves: draft.solves, measuredAt: draft.measuredAt });
    try {
      if (promotionBase && assessmentStages.indexOf(stage) > assessmentStages.indexOf(promotionBase)) {
        sessionStorage.setItem('cuberoot-stage-assessment-promotion', JSON.stringify({ owner, measuredAt: draft.measuredAt }));
      } else {
        sessionStorage.removeItem('cuberoot-stage-assessment-promotion');
      }
    } catch { /* Promotion copy is optional when storage is unavailable. */ }
  }, [owner, draft, complete, stage, ao5Ms, promotionBase]);

  useEffect(() => {
    if (complete || draft.scramble) return;
    const controller = new AbortController();
    void random.generate({ event: '333', cnMode: 'none' }, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (!result.ok) { setUi('error'); return; }
      setDraft(current => ({ ...current, scramble: result.scramble }));
    }).catch(() => { if (!controller.signal.aborted) setUi('error'); });
    return () => controller.abort();
  }, [complete, draft.scramble, draft.solves.length, retry]);

  const { onPressDown, onPressUp, cancelPress } = timer;
  useEffect(() => {
    if (!enabled) return;
    let pressed = false;
    const down = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || shouldIgnoreTimerTarget(event.target)) return;
      event.preventDefault();
      if (pressed || event.repeat) return;
      pressed = true;
      onPressDown();
    };
    const up = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || !pressed) return;
      event.preventDefault();
      pressed = false;
      onPressUp();
    };
    const cancel = () => { if (pressed) { pressed = false; cancelPress(); } };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', cancel);
    };
  }, [enabled, onPressDown, onPressUp, cancelPress]);

  function applyPenalty(penalty: AssessmentSolve['penalty']) {
    setDraft(current => ({ ...current,
      solves: current.solves.map((solve, index) => index === current.solves.length - 1 ? { ...solve, penalty } : solve),
    }));
  }
  const penalties = latest && <TimerPenaltyActions value={latest.penalty} disabled={synchronizing || (!canPenalize && !complete)} language={language} onChange={applyPenalty} />;
  const digits = formatTimerTimingDisplay({
    displayMs: timer.displayMs, inspectionDisplayMs: timer.inspectionDisplayMs, inspectionLimitSec: timer.snapshot().inspectionSec ?? assessmentInspectionSec(),
    phase: timer.phase, timingEnabled: true, hideTime: false, precision: 2, runningPrecision: settings.runningPrecision,
    lastPenalty: latest?.penalty === 'dnf' ? 'DNF' : latest?.penalty ?? 'ok',
  });
  const nextSolve = Math.min(5, draft.solves.length + 1);
  const ranked = draft.solves.map((solve, index) => ({ index, time: assessmentTime(solve) }))
    .sort((a, b) => (a.time < 0 ? Infinity : a.time) - (b.time < 0 ? Infinity : b.time));
  const pointer = useRef<number | null>(null);
  function leave() {
    persistDraft(owner);
    router.replace(explicitEnglish && !returnTo.startsWith('/zh/') ? `/en${returnTo}` : returnTo);
  }
  async function returnWithResult() {
    if (synchronizing) return;
    if (owner !== 'guest' && getOwnerKey() === owner && draft.measuredAt) {
      setSynchronizing(true);
      try {
        await accountLearningStage(AbortSignal.timeout(2500), stage, false, {
          ao5Ms, solves: draft.solves, measuredAt: draft.measuredAt,
        });
      } catch { /* The learning homepage retries from the device record. */ }
    }
    leave();
  }
  return <main className="stage-test">
    <header className="stage-test-bar">
      <h1>{t(`定档测试 · 第 ${nextSolve} / 5 把`, `Stage test · solve ${nextSolve} of 5`)}</h1>
      <HomeAssessmentSlots scores={draft.solves.map(score)} active={!complete} />
      <button type="button" className="stage-test-link" onClick={() => { timer.cancelPress(); setUi('exit'); }}>{t('退出测试', 'Exit test')}</button>
    </header>
    {draft.scramble && <TimerScrambleStrip scramble={draft.scramble} timingEnabled={false} fontScale={settings.scrambleFontScale}
      copiedLabel={t('已复制打乱', 'Scramble copied')} verificationLabels={{ copiedCorrection: '' }} />}
    {!draft.scramble && !complete && <p role="status">{ui === 'error' ? <>
      {t('暂时无法生成打乱。', 'Could not generate a scramble.')} <button type="button" onClick={() => { setUi('ready'); setRetry(value => value + 1); }}>{t('重试', 'Retry')}</button>
    </> : t('正在生成打乱…', 'Generating scramble…')}</p>}
    <div className="stage-test-readout" data-phase={timer.phase}
      onPointerDown={event => {
        if (!enabled || event.button !== 0 || pointer.current !== null) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        onPressDown();
      }}
      onPointerUp={event => {
        if (pointer.current !== event.pointerId) return;
        pointer.current = null;
        onPressUp();
      }}
      onPointerCancel={() => { pointer.current = null; cancelPress(); }}
      onLostPointerCapture={() => { if (pointer.current !== null) { pointer.current = null; cancelPress(); } }}>
      <span aria-live={timer.phase === 'stopped' ? 'polite' : 'off'}>{digits}</span>
      {timer.phase !== 'running' && <small>{t('长按计时区或空格键，松开后开始', 'Hold the timer or Space, then release to start')}</small>}
    </div>
    {!complete && penalties}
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
        <button type="button" className="stage-test-button" disabled={synchronizing} onClick={() => { timer.reset(); setDraft({ solves: [] }); }}>{t('再测一次', 'Test again')}</button>
      </div>
    </SettingsDialog>}
  </main>;
}

export default function StageAssessmentView({ returnTo }: { returnTo: string }) {
  const owner = useOwnerKey() || 'guest';
  return <Assessment key={owner} owner={owner} returnTo={returnTo} />;
}
