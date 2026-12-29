'use client';

import { parseAsStringEnum } from 'nuqs';
import { useTrainingQueryState } from '@/lib/training-host';
import PageHeading from '@/components/PageHeading';
import AppLink from '@/components/AppLink';
import TrainingStatsPanel, { TrainingSelfCheck } from '@/components/TrainingStatsPanel';
import { useTrainingStats } from '@/hooks/useTrainingStats';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import CuberReconPlayer from '@/components/CuberReconPlayer';
import { Spinner } from '@/components/Spinner/Spinner';
import TrainingNavButton from '@/components/TrainingNavButton';
import TrainingSettings, { useTrainingAutoAdvance } from '@/components/TrainingSettings';
import { SubsetColorPicker, COLOR_NAME, useSubsetSelection, type ColorLetter } from '@/components/SubsetColorPicker/SubsetColorPicker';
import { tr } from '@/i18n/tr';
import { applyOrientationPrefix } from '@/lib/cube-orientation';
import { useBluetoothCube } from '@/lib/bluetooth';
import { applyScramble, facesEqual, isSolvedFaces, toFaceletString, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { countExecutedHtm } from '@cuberoot/shared/timer/reconstruct/htm';
import { generateStageQuestion } from './_lib/stage-training-engine';
import {
  STAGE_FIXED_LENGTH,
  STAGE_ORDER,
  effectiveStageSlot,
  isStageTrainingSolved,
  reframeStageAlg,
  stageGripColors,
  stageGripPrefix,
  stageTrainingMasks,
  stageSlotCombos,
  stageSlotLabel,
  type SmartTrainingMode,
  type StageGripMode,
  type StageQuestion,
  type StageScrambleStyle,
  type StageSlot,
  type StageTrainingConfig,
  type StageTrainingMode,
  type StageTrainingStage,
} from './_lib/stage-training';
import './cross-training.css';

interface TrainingResult {
  correct: boolean;
  moves?: number;
}

type SmartPhase = 'disconnected' | 'needs-solved' | 'scrambling' | 'solving' | 'result';

interface StageTrainingSnapshot {
  question: StageQuestion;
  revealed: boolean;
  result: TrainingResult | null;
  smartPhase: SmartPhase;
  smartMoveCount: number;
  smartMoves: string[];
}

const SOLVER_FACE_COLOR: ColorLetter[] = ['Y', 'W', 'O', 'R', 'G', 'B'];

const stageName = (stage: StageTrainingStage) => ({
  cross: 'Cross',
  xcross: 'XCross',
  xxcross: 'XXCross',
  xxxcross: 'XXXCross',
})[stage];

const modeLabel = (mode: StageTrainingMode) => ({
  plan: tr({ zh: '最优解', en: 'Optimal solution' }),
  guess: tr({ zh: '最优步数', en: 'Optimal move count' }),
  smart: tr({ zh: '智能魔方', en: 'Smart cube' }),
})[mode];

const styleLabel = (style: StageScrambleStyle, stage: StageTrainingStage) => ({
  current: tr({ zh: '常规打乱', en: 'Regular scramble' }),
  optimal: tr({ zh: '最优', en: 'Optimal' }),
  'plus-one': tr({ zh: '最优 + 1', en: 'Optimal + 1' }),
  fixed: tr({
    zh: `上帝之数（${STAGE_FIXED_LENGTH[stage]}）`,
    en: `God's number (${STAGE_FIXED_LENGTH[stage]})`,
  }),
})[style];

export default function CrossTrainingClient() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const moveHandlerRef = useRef<(move: string, timestamp: number) => void>(() => {});
  const macResolverRef = useRef<((mac: string | null) => void) | null>(null);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const [macInput, setMacInput] = useState('');
  const requestMac = useCallback((deviceName: string, isWrongKey?: boolean) => new Promise<string | null>((resolve) => {
    macResolverRef.current = resolve;
    setMacPrompt({ deviceName, isWrongKey });
  }), []);
  const resolveMac = useCallback((mac: string | null) => {
    macResolverRef.current?.(mac);
    macResolverRef.current = null;
    setMacPrompt(null);
    setMacInput('');
  }, []);
  const cube = useBluetoothCube({
    shareConnection: true,
    onMove: (move, timestamp) => moveHandlerRef.current(move, timestamp),
    onNeedMac: requestMac,
  });
  const colors = useSubsetSelection('single', 'W');
  const [stage, setStage] = useTrainingQueryState('stage', parseAsStringEnum(STAGE_ORDER).withDefault('cross'));
  const [slot, setSlot] = useState<StageSlot>('best');
  const [mode, setMode] = useState<StageTrainingMode>('plan');
  const [style, setStyle] = useState<StageScrambleStyle>('current');
  const [smartMode, setSmartMode] = useState<SmartTrainingMode>('virtual');
  const [gripMode, setGripMode] = useState<StageGripMode>('base-down');
  const [question, setQuestion] = useState<StageQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [transparent, setTransparent] = useState(true);
  const [result, setResult] = useState<TrainingResult | null>(null);
  const [smartPhase, setSmartPhase] = useState<SmartPhase>('disconnected');
  const [restart, setRestart] = useState(0);
  const [smartMoveCount, setSmartMoveCount] = useState(0);
  const [smartMoves, setSmartMoves] = useState<string[]>([]);
  const [connectError, setConnectError] = useState('');
  const [past, setPast] = useState<StageTrainingSnapshot[]>([]);
  const [future, setFuture] = useState<StageTrainingSnapshot[]>([]);
  const [reviewingHistory, setReviewingHistory] = useState(false);
  const autoAdvance = useTrainingAutoAdvance();
  const requestRef = useRef(0);
  const cubeRef = useRef(cube);
  cubeRef.current = cube;
  const phaseRef = useRef<SmartPhase>('disconnected');
  const movesRef = useRef<Array<{ m: string; ts: number }>>([]);
  const answeredRef = useRef(false);

  const config = useMemo<StageTrainingConfig>(() => ({
    stage,
    colors: colors.subsetKey,
    slot,
  }), [stage, colors.subsetKey, slot]);
  const resolvedSlot = effectiveStageSlot(config);
  const activeStyle: StageScrambleStyle = mode === 'guess' ? 'fixed' : style;
  const slotOptions = stageSlotCombos(stage);
  const showSlot = stage !== 'cross' && colors.selectedColors.length === 1;
  const statKey = `${mode === 'smart' ? `smart-${smartMode}` : mode}:${stage}`;
  const { record } = useTrainingStats(statKey);
  const startedAt = useRef(0);
  const recordedQuestion = useRef(new WeakSet<StageQuestion>());
  const isSingleColor = colors.selectedColors.length === 1;
  const effectiveGripMode: StageGripMode = isSingleColor ? gripMode : 'standard';
  const gripPrefix = stageGripPrefix(colors.subsetKey, effectiveGripMode);
  const gripColors = stageGripColors(gripPrefix);
  const displayScramble = reframeStageAlg(question?.scramble ?? '', gripPrefix);
  const displaySmartMoves = reframeStageAlg(mode === 'smart' && !revealed ? smartMoves.join(' ') : '', gripPrefix);
  const simScramble = applyOrientationPrefix(
    [displayScramble, displaySmartMoves].filter(Boolean).join(' '),
    gripPrefix,
  );
  const target = useMemo<CubeFaces | null>(() => {
    if (!question) return null;
    try {
      return applyScramble(3, question.scramble);
    } catch {
      return null;
    }
  }, [question]);

  const setPhase = useCallback((next: SmartPhase) => {
    phaseRef.current = next;
    setSmartPhase(next);
  }, []);

  const snapshotRef = useRef<StageTrainingSnapshot | null>(null);
  snapshotRef.current = question ? {
    question,
    revealed,
    result,
    smartPhase,
    smartMoveCount,
    smartMoves,
  } : null;

  const recordResult = useCallback((correct: boolean) => {
    if (!question || recordedQuestion.current.has(question)) return;
    recordedQuestion.current.add(question);
    record(correct, Date.now() - startedAt.current);
  }, [record, question]);

  const restoreSnapshot = useCallback((snapshot: StageTrainingSnapshot) => {
    autoAdvance.cancel();
    requestRef.current++;
    cubeRef.current.clearHijack();
    setQuestion(snapshot.question);
    startedAt.current = Date.now();
    setLoading(false);
    setError('');
    setRevealed(snapshot.revealed);
    setResult(snapshot.result);
    setSmartMoveCount(snapshot.smartMoveCount);
    setSmartMoves(snapshot.smartMoves);
    setPhase(snapshot.smartPhase);
    setReviewingHistory(snapshot.revealed || snapshot.result !== null);
    answeredRef.current = snapshot.result !== null;
    movesRef.current = [];
  }, [autoAdvance.cancel, setPhase]);

  const newQuestion = useCallback((rememberCurrent = true) => {
    const request = ++requestRef.current;
    autoAdvance.cancel();
    const currentSnapshot = snapshotRef.current;
    if (rememberCurrent && currentSnapshot) {
      setPast((items) => [...items, currentSnapshot]);
      setFuture([]);
    }
    cubeRef.current.clearHijack();
    setQuestion(null);
    setLoading(true);
    setError('');
    setRevealed(false);
    setResult(null);
    setSmartMoveCount(0);
    setSmartMoves([]);
    setReviewingHistory(false);
    answeredRef.current = false;
    movesRef.current = [];
    void generateStageQuestion(config, activeStyle)
      .then((next) => {
        if (requestRef.current !== request) return;
        setQuestion(next);
        startedAt.current = Date.now();
        setLoading(false);
      })
      .catch(() => {
        if (requestRef.current !== request) return;
        setError(tr({
          zh: '这组条件暂时没构造出题目，请重试或换一种打乱长度。',
          en: 'Could not construct a question for these settings. Retry or choose another scramble length.',
        }));
        setLoading(false);
      });
  }, [activeStyle, autoAdvance.cancel, config]);

  const previousQuestion = useCallback(() => {
    const previous = past.at(-1);
    if (!previous) return;
    const currentSnapshot = snapshotRef.current;
    if (currentSnapshot) setFuture((items) => [currentSnapshot, ...items]);
    setPast((items) => items.slice(0, -1));
    restoreSnapshot(previous);
  }, [past, restoreSnapshot]);

  const nextQuestion = useCallback(() => {
    autoAdvance.cancel();
    const next = future[0];
    if (!next) {
      newQuestion();
      return;
    }
    const currentSnapshot = snapshotRef.current;
    if (currentSnapshot) setPast((items) => [...items, currentSnapshot]);
    setFuture((items) => items.slice(1));
    restoreSnapshot(next);
  }, [autoAdvance.cancel, future, newQuestion, restoreSnapshot]);

  // A different grading mode needs a fresh question even with the same scramble style.
  useEffect(() => {
    setPast([]);
    setFuture([]);
    newQuestion(false);
    return () => { requestRef.current++; };
  }, [newQuestion, statKey]);

  useEffect(() => {
    if (mode !== 'smart') {
      resolveMac(null);
      setConnectError('');
    }
  }, [mode, resolveMac]);

  useEffect(() => () => cubeRef.current.clearHijack(), []);
  useEffect(() => () => {
    macResolverRef.current?.(null);
    macResolverRef.current = null;
  }, []);

  const locked = reviewingHistory || (mode === 'smart' && (revealed || result !== null));
  const resetSmartAttempt = () => {
    autoAdvance.cancel();
    setRevealed(false);
    setReviewingHistory(false);
    setRestart(value => value + 1);
  };

  // Arm the chosen smart-cube flow whenever a fresh question or connection arrives.
  useEffect(() => {
    if (locked) {
      cubeRef.current.clearHijack();
      return;
    }
    movesRef.current = [];
    answeredRef.current = false;
    setSmartMoveCount(0);
    setSmartMoves([]);
    if (mode !== 'smart' || !question || !target) {
      cubeRef.current.clearHijack();
      return;
    }
    if (!cube.status.connected) {
      cubeRef.current.clearHijack();
      setPhase('disconnected');
      return;
    }
    if (smartMode === 'virtual') {
      if (cubeRef.current.hijackTo(target)) setPhase('solving');
      else setPhase('disconnected');
      return;
    }
    cubeRef.current.clearHijack();
    const physical = cubeRef.current.getFaces();
    setPhase(physical && isSolvedFaces(physical) ? 'scrambling' : 'needs-solved');
  }, [cube.status.connected, mode, question, locked, restart, smartMode, target, setPhase]);

  useEffect(() => {
    moveHandlerRef.current = (move, timestamp) => {
      if (locked || mode !== 'smart' || !question || !target || answeredRef.current) return;
      const faces = cubeRef.current.getFaces();
      if (!faces) return;

      if (smartMode === 'physical') {
        if (phaseRef.current === 'needs-solved') {
          if (isSolvedFaces(faces)) setPhase('scrambling');
          return;
        }
        if (phaseRef.current === 'scrambling') {
          if (facesEqual(faces, target)) {
            movesRef.current = [];
            setSmartMoveCount(0);
            setSmartMoves([]);
            setPhase('solving');
          }
          return;
        }
      }

      if (phaseRef.current !== 'solving') return;
      if (movesRef.current.length === 0) startedAt.current = Date.now();
      movesRef.current.push({ m: move, ts: timestamp });
      setSmartMoves(movesRef.current.map(({ m }) => m));
      const moveCount = countExecutedHtm(movesRef.current);
      setSmartMoveCount(moveCount);
      if (!isStageTrainingSolved(toFaceletString(faces), config)) return;

      answeredRef.current = true;
      const correct = moveCount === question.optimal;
      setResult({ correct, moves: moveCount });
      recordResult(correct);
      setPhase('result');
      if (correct) autoAdvance.schedule(nextQuestion);
    };
    return () => { moveHandlerRef.current = () => {}; };
  }, [autoAdvance, config, mode, nextQuestion, question, recordResult, locked, setPhase, smartMode, target]);

  const answerGuess = (answer: number) => {
    if (!question || result) return;
    const correct = answer === question.optimal;
    setResult({ correct });
    setRevealed(true);
    recordResult(correct);
    if (correct) autoAdvance.schedule(nextQuestion);
  };

  const connect = () => {
    setConnectError('');
    void cubeRef.current.connect().catch(() => setConnectError(tr({
      zh: '连接失败，请确认浏览器支持蓝牙并重试。',
      en: 'Connection failed. Check browser Bluetooth support and try again.',
    })));
  };

  const frameText = question ? [
    tr(COLOR_NAME[SOLVER_FACE_COLOR[question.face] ?? 'Y']),
    question.combo.replace(/\s+/g, '+'),
  ].filter(Boolean).join(' ') : '';
  const simMasks = useMemo(() => (
    question ? stageTrainingMasks(question, stage, colors.subsetKey) : []
  ), [colors.subsetKey, question, stage]);
  const canAdvance = mode === 'smart' || future.length > 0 || revealed;
  const displaySolution = question ? reframeStageAlg(question.solution, gripPrefix) : '';
  const colorName = (color: ColorLetter) => tr(COLOR_NAME[color]);
  const gripSummary = effectiveGripMode === 'base-down'
    ? tr({
        zh: `${colorName(gripColors.bottom)}底${colorName(gripColors.front)}前`,
        en: `${colorName(gripColors.bottom)} down, ${colorName(gripColors.front)} front`,
      })
    : tr({
        zh: `${colorName(gripColors.top)}顶${colorName(gripColors.front)}前`,
        en: `${colorName(gripColors.top)} top, ${colorName(gripColors.front)} front`,
      });
  const isVirtualSmart = mode === 'smart' && smartMode === 'virtual';
  const needsFullySolved = stage !== 'cross' || !isSingleColor || (mode === 'smart' && smartMode === 'physical');
  const preparationNote = isVirtualSmart
    ? tr({
        zh: `以${gripSummary}拿好魔方，直接还原屏幕状态。`,
        en: `Hold the cube ${gripSummary}, then solve the on-screen state directly.`,
      })
    : needsFullySolved
      ? tr({
          zh: `打乱前请完整还原魔方。以${gripSummary}拿好魔方后执行打乱。`,
          en: `Fully solve the cube first. Hold it ${gripSummary}, then apply the scramble.`,
        })
      : tr({
          zh: `打乱前先做好所选底色的十字，四条棱的侧色都要对齐中心。以${gripSummary}拿好魔方后执行打乱。`,
          en: `Solve the selected cross first, matching all four side centres. Hold the cube ${gripSummary}, then apply the scramble.`,
        });

  return (
    <main className="cross-training-page">
      <div className="cross-training-main">
        <div className="stage-training-head">
          <PageHeading backHref="/alg/3x3">{tr({ zh: '阶段最优训练', en: 'Optimal stage training' })}</PageHeading>
          <AppLink href={stage === 'cross' ? '/speed-training' : '/speed-training?track=slot'}>
            {tr({ zh: '学怎么想', en: 'Learn to plan' })}
          </AppLink>
        </div>

        <div className="stage-training-controls" data-no-timer>
          <label>
            <span>{tr({ zh: '练习方式', en: 'Training mode' })}</span>
            <select className="stage-training-select" value={mode} onChange={(event) => setMode(event.target.value as StageTrainingMode)}>
              {(['plan', 'guess', 'smart'] as StageTrainingMode[]).map((value) => <option key={value} value={value}>{modeLabel(value)}</option>)}
            </select>
          </label>
          <label>
            <span>{tr({ zh: '阶段', en: 'Stage' })}</span>
            <select className="stage-training-select" value={stage} onChange={(event) => { setStage(event.target.value as StageTrainingStage); setSlot('best'); }}>
              {STAGE_ORDER.map((value) => <option key={value} value={value}>{stageName(value)}</option>)}
            </select>
          </label>
          <div className="stage-training-color">
            <span>{tr({ zh: '底色', en: 'Base color' })}</span>
            <SubsetColorPicker sel={colors} isZh={isZh} />
          </div>
          <label>
            <span>{tr({ zh: '打乱朝向', en: 'Scramble orientation' })}</span>
            <select
              className="stage-training-select"
              value={effectiveGripMode}
              onChange={(event) => setGripMode(event.target.value as StageGripMode)}
            >
              {isSingleColor && <option value="base-down">{tr({ zh: '底色朝下', en: 'Base color down' })}</option>}
              <option value="standard">{tr({ zh: '白顶绿前', en: 'White top, green front' })}</option>
            </select>
          </label>
          {showSlot && (
            <label>
              <span>{tr({ zh: '槽位', en: 'Slot' })}</span>
              <select className="stage-training-select" value={resolvedSlot} onChange={(event) => setSlot(event.target.value === 'best' ? 'best' : Number(event.target.value))}>
                <option value="best">{tr({ zh: '最优槽组合', en: 'Best slot combination' })}</option>
                {slotOptions.map((_combo, index) => <option key={index} value={index}>{stageSlotLabel(stage, index)}</option>)}
              </select>
            </label>
          )}
          {mode !== 'guess' && (
            <label>
              <span>{tr({ zh: '打乱长度', en: 'Scramble length' })}</span>
              <select className="stage-training-select" value={style} onChange={(event) => setStyle(event.target.value as StageScrambleStyle)}>
                {(['current', 'optimal', 'plus-one', 'fixed'] as StageScrambleStyle[]).map((value) => <option key={value} value={value}>{styleLabel(value, stage)}</option>)}
              </select>
            </label>
          )}
          {mode === 'smart' && (
            <label>
              <span>{tr({ zh: '智能魔方流程', en: 'Smart cube flow' })}</span>
              <select className="stage-training-select" value={smartMode} onChange={(event) => setSmartMode(event.target.value as SmartTrainingMode)}>
                <option value="virtual">{tr({ zh: '免打乱，直接还原', en: 'Virtual scramble, solve directly' })}</option>
                <option value="physical">{tr({ zh: '先打乱，再还原', en: 'Scramble physically, then solve' })}</option>
              </select>
            </label>
          )}
          <BoolToggle
            value={transparent}
            onChange={setTransparent}
            label={tr({ zh: '透明', en: 'Transparent' })}
          />
          <TrainingSettings value={autoAdvance.enabled} onChange={autoAdvance.setEnabled} />
        </div>

        <p className="stage-training-note">{preparationNote}</p>

        {mode === 'guess' && (
          <p className="stage-training-note">
            {tr({
              zh: `${stageName(stage)} 猜步数题固定使用 ${STAGE_FIXED_LENGTH[stage]} 步打乱。`,
              en: `${stageName(stage)} length-guess questions use a fixed ${STAGE_FIXED_LENGTH[stage]}-move scramble.`,
            })}
          </p>
        )}

        {loading && <div className="stage-training-loading"><Spinner size={18} />{tr({ zh: '正在计算 HTM 最优题目…', en: 'Computing an HTM-optimal question…' })}</div>}
        {!loading && error && (
          <div className="stage-training-error" role="alert">
            <span>{error}</span>
            <button type="button" className="stage-training-button" onClick={() => newQuestion()}>{tr({ zh: '重试', en: 'Retry' })}</button>
          </div>
        )}

        {!loading && question && (
          <>
            <div className="stage-training-question">
              <div className="stage-training-player">
                <CuberReconPlayer
                  order={3}
                  scramble={simScramble}
                  alg={revealed ? displaySolution : ''}
                  backView={false}
                  hideControls={!revealed || !displaySolution}
                  transparent={transparent}
                  stickeringMasks={simMasks}
                  ariaLabel={tr({ zh: `${stageName(stage)} 训练打乱`, en: `${stageName(stage)} training scramble` })}
                />
              </div>
              <div className="stage-training-prompt">
                <div className="stage-training-scramble">{displayScramble}</div>
                <div className="stage-training-meta">
                  <span>{tr({ zh: `打乱 ${question.scrambleLength} HTM`, en: `${question.scrambleLength} HTM scramble` })}</span>
                </div>

                {mode === 'plan' && (
                  <div className="stage-training-answer-area">
                    <TrainingSelfCheck disabled={result !== null} onResult={(correct) => {
                      recordResult(correct);
                      setResult({ correct });
                      setRevealed(true);
                    }} />
                    <div className="stage-training-answer">
                      <strong>{tr({ zh: `最优步数：${question.optimal} HTM`, en: `Optimal: ${question.optimal} HTM` })}</strong>
                      {!revealed ? (
                        <button type="button" className="stage-training-primary" onClick={() => setRevealed(true)}>{tr({ zh: '显示最优答案', en: 'Reveal optimal answer' })}</button>
                      ) : (
                        <>
                          <span>{frameText}</span>
                          <code>{displaySolution || tr({ zh: '已完成', en: 'Already solved' })}</code>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {mode === 'guess' && (
                  <div className="stage-training-answer-area">
                    <div className="stage-training-number-grid" aria-label={tr({ zh: '选择最优步数', en: 'Choose the optimal length' })}>
                      {Array.from({ length: STAGE_FIXED_LENGTH[stage] }, (_, index) => index + 1).map((answer) => (
                        <button key={answer} type="button" className="stage-training-number-button" disabled={!!result} onClick={() => answerGuess(answer)}>{answer}</button>
                      ))}
                    </div>
                    {result && (
                      <div className={`stage-training-feedback ${result.correct ? 'is-correct' : 'is-wrong'}`} role="status">
                        <strong>{result.correct ? tr({ zh: '回答正确', en: 'Correct' }) : tr({ zh: '回答错误', en: 'Incorrect' })}</strong>
                        <span>{tr({ zh: `最优是 ${question.optimal} HTM`, en: `Optimal is ${question.optimal} HTM` })}</span>
                        <code>{displaySolution}</code>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'smart' && revealed && (
                  <div className="stage-training-answer">
                    <strong>{tr({ zh: `最优步数：${question.optimal} HTM`, en: `Optimal: ${question.optimal} HTM` })}</strong>
                    <span>{frameText}</span>
                    <code>{displaySolution || tr({ zh: '已完成', en: 'Already solved' })}</code>
                  </div>
                )}
                {mode === 'smart' && !revealed && (
                  <div className="stage-training-smart">
                    {smartPhase === 'disconnected' && (
                      <div className="stage-training-connect">
                        <span>{tr({ zh: '连接智能魔方后即可开始。', en: 'Connect a smart cube to begin.' })}</span>
                        <button type="button" className="stage-training-primary" onClick={connect}>{tr({ zh: '连接智能魔方', en: 'Connect smart cube' })}</button>
                        {connectError && <span className="stage-training-error-text">{connectError}</span>}
                        {macPrompt && (
                          <div className="stage-training-mac">
                            <label htmlFor="cross-training-mac">
                              {macPrompt.isWrongKey
                                ? tr({ zh: '这个 MAC 无法解密，请重新输入', en: 'That MAC could not decrypt the cube. Try another.' })
                                : tr({ zh: `请输入 ${macPrompt.deviceName} 的 MAC`, en: `Enter the MAC for ${macPrompt.deviceName}` })}
                            </label>
                            <span className="stage-training-mac-input">
                              <input
                                id="cross-training-mac"
                                className="stage-training-mac-field"
                                type="text"
                                value={macInput}
                                onChange={(event) => setMacInput(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' && macInput.trim()) resolveMac(macInput.trim());
                                }}
                                placeholder="AB:CD:EF:12:34:56"
                                autoComplete="off"
                                spellCheck={false}
                              />
                              {macInput && <ClearButton onClick={() => setMacInput('')} preserveFocus />}
                            </span>
                            <div className="stage-training-mac-actions">
                              <button type="button" className="stage-training-primary" disabled={!macInput.trim()} onClick={() => resolveMac(macInput.trim())}>
                                {tr({ zh: '确认', en: 'Confirm' })}
                              </button>
                              <button type="button" className="stage-training-button" onClick={() => resolveMac(null)}>
                                {tr({ zh: '取消', en: 'Cancel' })}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {smartPhase === 'needs-solved' && <p>{tr({ zh: '请先把智能魔方完整还原，再按题目打乱。', en: 'Solve the smart cube fully before applying the scramble.' })}</p>}
                    {smartPhase === 'scrambling' && <p>{tr({ zh: '请在智能魔方上完成上方打乱；匹配后自动开始记录解法。', en: 'Apply the scramble on the smart cube. Recording starts automatically when it matches.' })}</p>}
                    {smartPhase === 'solving' && (
                      <p>{smartMode === 'virtual'
                        ? tr({ zh: `虚拟打乱已就绪，直接还原 ${stageName(stage)}。当前 ${smartMoveCount} HTM。`, en: `Virtual scramble ready. Solve ${stageName(stage)} directly. ${smartMoveCount} HTM so far.` })
                        : tr({ zh: `打乱已匹配，开始还原 ${stageName(stage)}。当前 ${smartMoveCount} HTM。`, en: `Scramble matched. Solve ${stageName(stage)}. ${smartMoveCount} HTM so far.` })}</p>
                    )}
                    {smartPhase === 'result' && result && (
                      <div className={`stage-training-feedback ${result.correct ? 'is-correct' : 'is-wrong'}`} role="status">
                        <strong>{result.correct ? tr({ zh: '最优，回答正确', en: 'Optimal — correct' }) : tr({ zh: '已完成，但不是最优', en: 'Completed, but not optimal' })}</strong>
                        <span>{tr({ zh: `你的解法 ${result.moves} HTM；最优 ${question.optimal} HTM`, en: `Your solution: ${result.moves} HTM; optimal: ${question.optimal} HTM` })}</span>
                        <code>{displaySolution}</code>
                      </div>
                    )}
                  </div>
                )}

                {(past.length > 0 || canAdvance) && (
                  <div className="stage-training-actions">
                    {past.length > 0 && (
                      <TrainingNavButton direction="previous" onClick={previousQuestion}>
                        {tr({ zh: '上一题', en: 'Previous question' })}
                      </TrainingNavButton>
                    )}
                    {mode === 'smart' && !result && !macPrompt && (
                      <>
                        {!revealed && (
                          <button type="button" className="stage-training-button" onClick={() => setRevealed(true)}>
                            {tr({ zh: '显示最优答案', en: 'Reveal optimal answer' })}
                          </button>
                        )}
                        <button type="button" className="stage-training-button" onClick={resetSmartAttempt}>
                          {tr({ zh: '重置本题', en: 'Reset attempt' })}
                        </button>
                      </>
                    )}
                    {canAdvance && (
                      <TrainingNavButton direction="next" onClick={nextQuestion}>{tr({ zh: '下一题', en: 'Next question' })}</TrainingNavButton>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        <TrainingStatsPanel group={statKey} description={mode === 'plan'
          ? tr({ zh: '最优解模式使用自评；查看答案或跳题不会记入统计。', en: 'Optimal-solution practice is self-rated. Revealing or skipping does not count.' })
          : undefined} />
      </div>
    </main>
  );
}
