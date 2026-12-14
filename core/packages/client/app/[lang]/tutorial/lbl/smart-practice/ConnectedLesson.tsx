'use client';

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { ArrowRight, CircleHelp, LoaderCircle, RotateCcw } from '@app-foundation/icons/lucide';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { anchorAlgFor, LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import type { Quat } from '@cuberoot/shared/smart-cube/orientation';
import { createSmartCubeGuidanceController, type SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { orientedFaceColors } from '@cuberoot/shared/timer';
import { TimerScrambleHintText } from '@cuberoot/timer-ui';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import Link from '@/components/AppLink';
import { T, tr } from '@/i18n/tr';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import PracticeReferenceSheet from '../../components/PracticeReferenceSheet';
import { LBL_INITIAL_VIEW, LBL_STEPS } from '../content';
import { LBL_LESSON_STAGE_IDS, type LblLessonStageId } from '../lesson-runs';
import { daisyScramblePercent } from './daisy-scramble';
import { buildLessonGuide, lessonCanStart, lessonFormulaHint, lessonMoveHint, lessonRotationPending, lessonStart, lessonTargetPiece, observeLessonTurn, PRACTICE_GRIP, replanLessonAlignment, teachingFacelets, type LessonGuide, type LessonProgress, type PracticeCubeMove } from './lesson-guide';
import { matchesLessonRotation, type LessonRotationTracker } from './lesson-rotation';
import { drawLessonSetupTarget, solveLessonSetupPath, type LessonSetupPath, type LessonSetupTarget } from './lesson-setup';
import { PracticeCube, PracticeWorkspace } from './PracticeWorkspace';

const solve333: ConstructorParameters<typeof LiveSmartCubeAnchor>[0]['solve'] =
  async state => (await import('@/lib/kociemba/random_state')).solve333(state);
const EMPTY_ANCHOR: LiveSmartCubeAnchorSnapshot = { moves: [], algAnchored: false };
type Screen = 'intro' | 'setup' | 'planning' | 'lesson';
type RunningLesson = { guide: LessonGuide; progress: LessonProgress; finish?: { anchor: LiveSmartCubeAnchorSnapshot; pose: string } };

export default function ConnectedLesson({ stage, facelets, moves, gyro, brand, grayUnrelated, rotationTracker, calibrationRevision, onNext, deviceButton }: {
  stage: LblLessonStageId;
  facelets: string;
  moves: RefObject<PracticeCubeMove | null>;
  gyro: RefObject<((quat: Quat) => void) | null>;
  brand?: string;
  grayUnrelated?: boolean;
  rotationTracker: LessonRotationTracker;
  calibrationRevision: number;
  onNext: (stage: LblLessonStageId) => void;
  deviceButton?: ReactNode;
}) {
  const freeScramble = stage === 'daisy';
  const preparationScreen = freeScramble ? 'setup' : 'intro';
  const [screen, setScreen] = useState<Screen>(preparationScreen);
  const [setupTarget, setSetupTarget] = useState<LessonSetupTarget>();
  const [anchor, setAnchor] = useState(EMPTY_ANCHOR);
  const [setupHint, setSetupHint] = useState<SmartCubeGuidanceState>();
  const [setupError, setSetupError] = useState(false);
  const [running, setRunning] = useState<RunningLesson>();
  const settledGrip = useSyncExternalStore(rotationTracker.subscribeGrip, rotationTracker.getGrip, () => null);
  const [gripHint, setGripHint] = useState<{ pose: string; revision: number; rotation: string }>();
  const [signalResumedAt, setSignalResumedAt] = useState<number>();
  const [planError, setPlanError] = useState(false);
  const [help, setHelp] = useState(false);
  const latest = useRef(facelets);
  const lesson = useRef<RunningLesson | undefined>(undefined);
  const setupController = useRef<ReturnType<typeof createSmartCubeGuidanceController> | null>(null);
  const preset = useMemo(() => lessonStart(stage, 0), [stage]);
  const readyByState = useCallback((value: string) => freeScramble ? daisyScramblePercent(teachingFacelets(value)) === 100
    : lessonCanStart(stage, value), [freeScramble, stage]);
  const startEligible = useCallback((value: string) => setupTarget ? value === setupTarget.facelets
    : readyByState(value), [readyByState, setupTarget]);
  const scrambling = freeScramble && screen === 'setup';
  const scramblePercent = scrambling ? daisyScramblePercent(teachingFacelets(facelets)) : 0;
  const setupReady = screen === 'setup' && (scrambling ? scramblePercent === 100 : startEligible(facelets));
  useEffect(() => {
    if (signalResumedAt === undefined) return;
    const timer = window.setTimeout(() => setSignalResumedAt(undefined), 3000);
    return () => window.clearTimeout(timer);
  }, [signalResumedAt]);
  const startSetup = () => {
    const source = latest.current;
    const ready = readyByState(source);
    const target = ready ? undefined : drawLessonSetupTarget(stage, source, undefined, setupTarget?.facelets);
    setSetupTarget(target);
    setSetupError(!freeScramble && !ready && !target);
    setSetupHint(undefined);
    setScreen('setup');
  };
  const continueLesson = () => {
    if (startEligible(latest.current)) setScreen('planning');
  };
  const commitLesson = useCallback((next: RunningLesson | undefined) => {
    lesson.current = next;
    setRunning(next);
  }, []);
  const beginGuide = useCallback((guide: LessonGuide, facelets: string) => {
    commitLesson({ guide, progress: { index: 0, facelets, wrongTurns: [] } });
  }, [commitLesson]);
  const checkRotation = useEffectEvent((quat?: Quat) => {
    const current = lesson.current;
    const step = screen === 'lesson' && current && !current.finish ? current.guide.actions[current.progress.index] : undefined;
    const now = performance.now();
    const confirmed = quat ? rotationTracker.observe(quat, now, step, brand) : rotationTracker.confirm(step, now);
    const update = rotationTracker.takeGripUpdate();
    if (update === 'resumed') setSignalResumedAt(now);
    if (update === 'turn' && !confirmed && step && current) {
      const grip = rotationTracker.uprightGrip();
      const next = grip && replanLessonAlignment(current.guide, current.progress, current.progress.facelets, grip);
      if (next) {
        beginGuide(next, current.progress.facelets);
      }
    }
    return rotationTracker.confirmationAt();
  });
  useLayoutEffect(() => {
    let confirmationTimer: number | undefined;
    const check = (quat?: Quat) => {
      const deadline = checkRotation(quat);
      window.clearTimeout(confirmationTimer);
      if (deadline !== undefined) {
        confirmationTimer = window.setTimeout(() => check(), Math.max(0, Math.ceil(deadline - performance.now())));
      }
    };
    gyro.current = check;
    return () => {
      window.clearTimeout(confirmationTimer);
      gyro.current = null;
    };
  }, [gyro]);
  const onState = useEffectEvent((value: string, move: string | undefined, snapshot: LiveSmartCubeAnchorSnapshot) => {
    latest.current = value;
    if (screen === 'setup' && !freeScramble) {
      if (move) setupController.current?.observe(value, move);
      else setupController.current?.syncFacelets(value);
    }
    const current = lesson.current;
    if (screen !== 'lesson' || !current || current.finish) return;
    const next = observeLessonTurn(current.guide, current.progress, value, move);
    if (next === current.progress) return;
    if (next.index === current.progress.index && (next.wrongTurns === null || next.wrongTurns.length > 0)) {
      const aligned = replanLessonAlignment(current.guide, current.progress, value, rotationTracker.uprightGrip());
      if (aligned) {
        beginGuide(aligned, value);
        return;
      }
    }
    commitLesson({
      ...current, progress: next,
      finish: next.index === current.guide.actions.length
        ? { anchor: snapshot, pose: current.guide.actions[current.progress.index]?.pose ?? PRACTICE_GRIP }
        : undefined,
    });
  });
  const sync = useRef<((value: string) => void) | null>(null);
  useLayoutEffect(() => {
    const mirror = new LiveSmartCubeAnchor({ solve: solve333, onChange: setAnchor });
    mirror.setConnection('lbl-smart-lesson');
    const receive = (value: string, move?: string) => {
      mirror.observeFacelets(value);
      onState(value, move, mirror.getSnapshot());
    };
    sync.current = receive;
    moves.current = (move, timestamp, value) => {
      mirror.move(move, timestamp);
      receive(value, move);
    };
    return () => {
      moves.current = null;
      sync.current = null;
      mirror.setConnection(null);
    };
  }, [moves]);
  useEffect(() => { sync.current?.(facelets); }, [facelets]);

  useEffect(() => {
    if (screen !== 'setup' || setupReady || !setupTarget) return;
    let active = true;
    let worker: Worker | undefined;
    let pending: ((alg: string | null) => void) | undefined;
    const finishRequest = (alg: string | null) => {
      const resolve = pending;
      pending = undefined;
      resolve?.(alg);
    };
    try {
      worker = new Worker(new URL('./lesson-setup.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<string | null>) => finishRequest(data);
      worker.onerror = () => {
        worker?.terminate();
        worker = undefined;
        finishRequest(null);
      };
    } catch {
      // The existing solve worker can still handle the relative state.
    }
    const controller = createSmartCubeGuidanceController({
      onChange: setSetupHint,
      solve: async (source, target) => {
        const solver = worker;
        const path: LessonSetupPath = { source, target };
        const planned = solver ? await new Promise<string | null>(resolve => {
          pending = resolve;
          solver.postMessage(path);
        }) : null;
        if (!active) return null;
        const alg = planned ?? await solveLessonSetupPath(path, solve333);
        if (active && latest.current === source) setSetupError(alg === null);
        return alg;
      },
    });
    setupController.current = controller;
    controller.setConnected(true);
    controller.setContext({ id: stage, scramble: '', targetFacelets: setupTarget.facelets, orientation: PRACTICE_GRIP });
    controller.syncFacelets(latest.current);
    return () => {
      active = false;
      controller.dispose();
      worker?.terminate();
      finishRequest(null);
      setupController.current = null;
    };
  }, [screen, setupReady, setupTarget, stage]);

  useEffect(() => {
    if (screen !== 'planning' || planError) return;
    const start = latest.current;
    const opening = start === preset.facelets ? preset.deviceAlg.split(' ') : anchor.algAnchored
      && smartCubeTargetFacelets(anchor.moves.join(' ')) === start ? anchor.moves : null;
    if (!startEligible(start)) {
      setSetupHint(undefined);
      setScreen(freeScramble || setupTarget ? 'setup' : 'intro');
      return;
    }
    if (!opening) return;
    try {
      const guide = buildLessonGuide(stage, start, opening);
      const grip = rotationTracker.uprightGrip();
      const progress = { index: 0, facelets: start, wrongTurns: [] };
      const aligned = grip ? replanLessonAlignment(guide, progress, start, grip) : undefined;
      beginGuide(aligned ?? guide, start);
      setScreen('lesson');
    } catch {
      setPlanError(true);
    }
  }, [anchor, beginGuide, facelets, freeScramble, planError, preset, rotationTracker, screen, setupTarget, stage, startEligible]);

  useEffect(() => {
    const finish = running?.finish;
    if (!finish || finish.anchor.algAnchored) return;
    let active = true;
    void anchorAlgFor(running.progress.facelets, solve333).then(turns => {
      if (active && turns && lesson.current === running) {
        commitLesson({ ...running, finish: { ...finish, anchor: { moves: turns, algAnchored: true } } });
      }
    });
    return () => { active = false; };
  }, [commitLesson, running]);

  const action = running?.guide.actions[running.progress.index];
  const finished = !!running?.finish;
  const progressing = screen === 'lesson' && action && running && !finished;
  const targetPiece = progressing && action.targetPiece ? lessonTargetPiece(action.targetPiece) : undefined;
  const edgeColors = targetPiece?.faces.length === 2 ? targetPiece.faces.map(face => CUBE_COLOR_NAMES[face]) : undefined;
  const repairing = Boolean(progressing && (running.progress.wrongTurns?.length || running.progress.wrongTurns === null));
  const pose = screen === 'lesson' ? running?.finish?.pose ?? action?.pose ?? PRACTICE_GRIP : PRACTICE_GRIP;
  const rotation = progressing && lessonRotationPending(action, running.progress, matchesLessonRotation(settledGrip, action)) ? action.rotation : undefined;
  const displayPose = rotation ? `${pose} ${invertAlg(rotation)}` : pose;
  const gripTarget = screen === 'intro' || (screen === 'setup' && setupReady) ? PRACTICE_GRIP : undefined;
  const gripRotation = gripHint?.pose === gripTarget && gripHint?.revision === calibrationRevision ? gripHint.rotation : undefined;
  useEffect(() => {
    if (!gripTarget) return;
    // Read the physical grip while the displayed cube remains a fixed reference.
    const timer = window.setInterval(() => {
      const rotation = rotationTracker.gripCorrection(gripTarget, performance.now());
      setGripHint(previous => previous?.pose === gripTarget && previous.revision === calibrationRevision && previous.rotation === rotation
        ? previous : rotation ? { pose: gripTarget, revision: calibrationRevision, rotation } : undefined);
    }, 100);
    return () => window.clearInterval(timer);
  }, [calibrationRevision, gripTarget, rotationTracker]);
  const setupTurn = setupReady ? undefined : setupHint?.hint?.corrections?.[0] ?? setupHint?.hint?.current ?? undefined;
  const layerHint = screen === 'setup' ? setupTurn : progressing ? lessonMoveHint(action, running.progress) : undefined;
  const moveHint = gripRotation ? undefined : rotation ?? layerHint;
  const gripFeedback = gripRotation && gripTarget && <RotationHint rotation={gripRotation} pose={gripTarget} correction />;
  const displayAnchor = running?.finish?.anchor ?? anchor;
  const livePosition = useMemo(() => displayAnchor.algAnchored
    ? { turns: displayAnchor.moves.join(' '), pose: displayPose } : undefined, [displayAnchor, displayPose]);
  const orbitMove = (gripRotation ?? rotation)?.split(' ')[0];
  const nextStage = LBL_LESSON_STAGE_IDS[LBL_LESSON_STAGE_IDS.indexOf(stage) + 1];
  const stageInfo = LBL_STEPS.find(step => step.id === stage)!;
  const restart = () => {
    setPlanError(false);
    commitLesson(undefined);
    startSetup();
  };
  const setupCorrection = screen === 'setup' && !setupReady && Boolean(setupHint?.hint?.corrections?.length);
  const correcting = repairing || setupCorrection;
  const grayUnrelatedStage = grayUnrelated ? stage : undefined;
  const focusedMiddleFacelets = grayUnrelatedStage === 'middle' && targetPiece ? running?.progress.facelets : undefined;
  const liveCube = <PracticeCube position={livePosition}
    liveOrientation={screen === 'lesson' ? rotationTracker.liveOrientation : undefined}
    targetStickers={targetPiece?.stickers} grayUnrelatedStage={grayUnrelatedStage}
    deviceFacelets={focusedMiddleFacelets}
    moveHint={orbitMove ?? moveHint} moveHintStyle={orbitMove ? 'orbit' : undefined}
    recovery={!gripRotation && correcting} />;
  const signalLabel = signalResumedAt === undefined ? null
    : <T zh="姿态信号已恢复，沿用上次朝向。" en="Orientation signal restored. Your previous grip is retained." />;
  const lessonHint = progressing && !repairing ? lessonFormulaHint(action, Boolean(rotation)) : null;
  const strip = screen === 'setup' ? (setupReady ? null : setupHint?.hint) : lessonHint;
  const totalMoves = strip ? strip.done.length + Number(Boolean(strip.current)) + strip.pending.length : 0;
  const contextTitle = screen === 'setup' ? setupTarget?.title : undefined;

  if (screen === 'intro') {
    const canSkipSetup = readyByState(facelets);
    const visual = <figure className="lbl-smart-live">
      <div className="lbl-smart-cube">{liveCube}</div>
      <figcaption aria-live="polite">{signalLabel ?? <T zh="当前状态" en="Current state" />}</figcaption>
    </figure>;
    return <PracticeWorkspace phase="prepare" visual={visual} actions={<>
      <button className="lbl-smart-action lbl-smart-action--primary" type="button" onClick={canSkipSetup ? continueLesson : startSetup}>
        {canSkipSetup ? <T zh="开始练习" en="Start practice" /> : <T zh="开始摆题" en="Start setup" />}<ArrowRight size={17} aria-hidden="true" />
      </button>
      {deviceButton}
    </>}>
      <h2>{tr(stageInfo.title)}</h2>
      {gripFeedback}
      {!gripRotation && !canSkipSetup && <p><T zh="跟着屏幕指引，把手上的魔方转到可开练的状态" en="Follow the guide to bring your cube to a suitable starting state" /></p>}
      {!gripRotation && <p className="lbl-smart-grip"><T zh="开始时黄心朝上，红心朝前" en="Start with the yellow center on top and the red center facing you" /></p>}
    </PracticeWorkspace>;
  }

  const completionTitle = { zh: '本阶段完成', en: 'Stage complete' };
  const visual = <figure className="lbl-smart-live">
    <div className="lbl-smart-cube">
      {liveCube}
      <TrainingFeedbackOverlay kind={finished ? 'correct' : null} correctLabel={tr(completionTitle)} wrongLabel="" />
    </div>
    <figcaption aria-live="polite"><span className="lbl-smart-live-dot" aria-hidden="true" />{signalLabel ?? <T zh="真机状态" en="Live cube" />}</figcaption>
  </figure>;
  const actions = finished ? <>
    {nextStage && <button type="button" className="lbl-smart-action lbl-smart-action--primary" onClick={() => onNext(nextStage)}><T zh="下一阶段" en="Next stage" /><ArrowRight size={17} aria-hidden="true" /></button>}
    <button type="button" className="lbl-smart-action" onClick={restart}><RotateCcw size={16} aria-hidden="true" /><T zh="再练一次" en="Practice again" /></button>
  </> : scrambling || setupReady ? <button type="button" className="lbl-smart-action lbl-smart-action--primary" disabled={!setupReady} onClick={continueLesson}>
    <T zh="开始练习" en="Start practice" /><ArrowRight size={17} aria-hidden="true" />
  </button> : screen === 'planning' ? (planError && <button type="button" className="lbl-smart-action lbl-smart-action--primary" onClick={restart}><T zh="重新摆题" en="Set up again" /></button>) : <>
    <button type="button" className="lbl-smart-action" onClick={() => setHelp(true)}><CircleHelp size={17} aria-hidden="true" /><T zh="转动记号" en="Move notation" /></button>
    {screen === 'setup' && !strip && <button type="button" className="lbl-smart-action" onClick={startSetup}><T zh="重新计算" en="Recalculate" /></button>}
    {repairing && !layerHint && <button type="button" className="lbl-smart-action" onClick={restart}><T zh="重新生成步骤" en="Refresh steps" /></button>}
  </>;
  return <>
    <PracticeWorkspace phase={finished ? 'complete' : screen === 'lesson' ? 'practice' : 'prepare'} visual={visual} actions={<>{actions}{deviceButton}</>}>
      {(contextTitle || screen === 'setup') && <p className="lbl-smart-context">
        {contextTitle ? tr(contextTitle) : scrambling ? <T zh="自由打乱" en="Free scramble" /> : <T zh="摆题" en="Set up the cube" />}
      </p>}
      <h2>{tr(finished ? completionTitle : stageInfo.title)}</h2>
      {gripFeedback}
      {finished && running ? <>
        <p role="status">{tr(running.guide.done)}</p>
      </> : scrambling ? <>
        <div className="lbl-smart-scramble-meter">
          <div className="lbl-smart-scramble-ring" data-ready={setupReady} role="meter" aria-label={tr({ zh: '混乱程度', en: 'Scramble level' })}
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={scramblePercent}
            style={{ '--lbl-smart-scramble-percent': `${scramblePercent}%` } as React.CSSProperties}>
            <span aria-hidden="true">{scramblePercent}%</span>
          </div>
          <div className="lbl-smart-scramble-copy">
            <p><T zh="混乱程度" en="Scramble level" /></p>
            <p>{setupReady
              ? gripRotation ? <T zh="打乱完成。" en="Scramble complete." />
                : <T zh="可以开练了。黄心朝上，红心朝前。" en="Ready to practice. Hold yellow on top and red in front." />
              : <T zh="随意转动几面，把魔方拧乱。" en="Turn a few different faces to scramble your cube." />}</p>
          </div>
        </div>
      </> : setupReady ? (
        <p role="status"><T zh="摆题完成" en="Setup complete" /></p>
      ) : screen === 'planning' ? <>
        <p className="lbl-smart-loading" role="status">{!planError && <LoaderCircle size={17} aria-hidden="true" />}{planError ? <T zh="无法从当前状态生成教学步骤，可以重新摆题" en="Could not build a lesson from this state. Set up the exercise again." />
          : <T zh="正在根据魔方状态准备教学步骤…" en="Preparing steps for your cube…" />}</p>
      </> : <>
        {edgeColors && <p><T zh={`当前目标：${edgeColors[0].zh}${edgeColors[1].zh}棱块`} en={`Target: ${edgeColors[0].en}–${edgeColors[1].en} edge`} /></p>}
        {moveHint && <div className="lbl-smart-next-turn" data-recovery={correcting} aria-live="polite">
          <span>{correcting ? <T zh="纠正动作" en="Correction" /> : <T zh="下一步" en="Next move" />}</span>
          <strong>{moveHint}</strong>
        </div>}
        {rotation && <RotationHint rotation={rotation} pose={pose} />}
        {!correcting && !(screen === 'setup' && setupError) && <p>{screen === 'setup'
          ? <T zh="跟着箭头和动作，把魔方摆到起始状态" en="Follow the turns to reach the starting state" />
          : action?.content ? tr(action.content.text) : <T zh="照提示完成当前动作" en="Follow the next turn" />}</p>}
        {!correcting && action?.content?.detail && <p>{tr(action.content.detail)}</p>}
        {screen === 'setup' && !strip && (setupError
          ? <p role="status"><T zh="暂时没找到较短的摆法，请重新计算。" en="A short setup was not found. Try recalculating." /></p>
          : <p className="lbl-smart-loading" role="status"><LoaderCircle size={17} aria-hidden="true" /><T zh="正在计算摆法…" en="Finding a path to the starting state…" /></p>)}
        {correcting && !gripRotation && <p className="lbl-smart-correction" role="status">{moveHint
          ? <T zh="转动偏离了指引，先按箭头退回" en="That turn was off the guide. Follow the arrow to undo it." />
          : <T zh="当前状态和指引不同，请重新生成步骤" en="The cube differs from the guide. Refresh the steps." />}</p>}
        {!correcting && strip && totalMoves > 1 && <div className="lbl-smart-sequence">
          {screen === 'setup' && <div className="lbl-smart-step-count"><span><T zh="摆题进度" en="Setup progress" /></span><span>{strip.done.length} / {totalMoves}</span></div>}
          {screen === 'setup' && <progress value={strip.done.length} max={totalMoves} aria-label={tr({ zh: '摆题进度', en: 'Setup progress' })} />}
          <div className="lbl-smart-turns"><TimerScrambleHintText hint={strip} /></div>
        </div>}
      </>}
    </PracticeWorkspace>
    {help && <PracticeReferenceSheet title={<T zh="转动记号" en="Move notation" />} onClose={() => setHelp(false)}>
      <div className="lbl-smart-help">
        <p><T zh="以屏幕提示的中心朝向拿方。正对要转的面，字母表示顺时针，带 ' 表示逆时针，2 表示转半圈。" en="Match the centers shown. Look straight at the face you are turning. A letter means clockwise, ' means counterclockwise, and 2 means a half turn." /></p>
        {moveHint && <AlgPlayer puzzle="3x3" engine="sim" set="" alg={moveHint} startSolved sceneRot={LBL_INITIAL_VIEW}
          orientation={displayPose} interactionMode="none" autoPlay size={200} />}
        <Link href="/tutorial/lbl?step=structure&section=notation" prefetch={false}><T zh="查看转动记号教程" en="Review the notation lesson" /></Link>
      </div>
    </PracticeReferenceSheet>}
  </>;
}

function RotationHint({ rotation, pose, correction = false }: { rotation: string; pose: string; correction?: boolean }) {
  const { U, F } = orientedFaceColors(pose);
  const top = CUBE_COLOR_NAMES[U];
  const front = CUBE_COLOR_NAMES[F];
  return <p className={correction ? 'sr-only' : 'lbl-smart-rotation'} role={correction ? 'status' : undefined}>{correction
    ? <T zh={<>先做 <strong>{rotation}</strong> 转体，让{top.zh}心朝上、{front.zh}心朝前。</>}
      en={<>Rotate <strong>{rotation}</strong> so {top.en} is on top and {front.en} faces you.</>} />
    : /^y[2']?$/.test(rotation)
    ? <T zh={`转体后，${front.zh}心朝前`} en={`After the rotation, the ${front.en} center should face you`} />
    : <T zh={`转体后，${top.zh}心朝上，${front.zh}心朝前`} en={`After the rotation, the ${top.en} center should be on top and the ${front.en} center should face you`} />}
  </p>;
}
