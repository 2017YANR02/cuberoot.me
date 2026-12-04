'use client';


import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Alg } from 'cubing/alg';
import { ArrowLeft, ArrowRight, Crosshair, Lightbulb, RotateCcw, X } from '@app-foundation/icons/lucide';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { resolvePlayerSetup } from '@/components/AlgPlayer/player-setup';
import { pickStickering } from '@/components/AlgPlayer/stickering';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { VisualCube } from '@/components/VisualCube';
import { stickeringMaskFn, mergeStickeringMaskFns, FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { resolveStageMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { stageStickerColors } from '@/lib/sim-stage-thumbnail';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import { tr, T } from '@/i18n/tr';
import { LBL_STEPS, LESSON_STICKERING, LBL_INITIAL_VIEW, type LblExample } from './content';
import { practiceState, practiceTargetStates, bottomCornerGoal, middleEdgeGoal, isFishWithSolvedLowerLayers, isWallWithSolvedLowerLayers } from './practice-state';
import AlgSteps from './AlgSteps';
import CourseHeader from '../components/CourseHeader';
import PracticeReferenceSheet from '../components/PracticeReferenceSheet';
import ReadingFit from '../components/ReadingFit';
import useReferenceFitFallback from '../components/useReferenceFitFallback';
import { practiceNextMove, practiceCompletedMoves, practiceRecoveryMoves, practiceGoalAllowsCompletion, practiceAlgFinished } from './practice-next-move';
import { practiceObjective } from './practice-objective';
import { crossMask, crossStickering } from './cross-display';
import { daisyPracticeExample, DAISY_PRACTICE_TARGET } from './daisy-practice';

/* 暂停按钮操作时保留的动作标签。
const practiceMoves = [
  { moves: ['R', "R'"], zh: '右边一层', en: 'Right layer', labels: ['右手上', '右手下'], english: ['Right up', 'Right down'], arrows: ['↑', '↓'] },
  { moves: ["L'", 'L'], zh: '左边一层', en: 'Left layer', labels: ['左手上', '左手下'], english: ['Left up', 'Left down'], arrows: ['↑', '↓'] },
  { moves: ['U', "U'"], zh: '最上面一层', en: 'Top layer', labels: ['顶层向左', '顶层向右'], english: ['Top left', 'Top right'], arrows: ['←', '→'] },
  { moves: ['F', "F'"], zh: '前面一层', en: 'Front layer', labels: ['前面顺时针', '前面逆时针'], english: ['Front clockwise', 'Front counterclockwise'], arrows: ['↻', '↺'] },
  { moves: ["D'", 'D'], zh: '最下面一层', en: 'Bottom layer', labels: ['底层向左', '底层向右'], english: ['Bottom left', 'Bottom right'], arrows: ['←', '→'] },
  { moves: ['B', "B'"], zh: '后面一层', en: 'Back layer', labels: ['后面顺时针', '后面逆时针'], english: ['Back clockwise', 'Back counterclockwise'], arrows: ['↻', '↺'] },
  { moves: ['f', "f'"], zh: '前面两层', en: 'Front two layers', labels: ['双层顺时针', '双层逆时针'], english: ['Two layers clockwise', 'Two layers counterclockwise'], arrows: ['↻', '↺'] },
  { moves: ['y', "y'"], zh: '整个魔方', en: 'Whole cube', labels: ['整体向左', '整体向右'], english: ['Rotate left', 'Rotate right'], arrows: ['←', '→'] },
  { moves: ["d'", 'd'], zh: '下面两层', en: 'Lower two layers', labels: ['下面两层向左', '下面两层向右'], english: ['Lower two left', 'Lower two right'], arrows: ['←', '→'] },
];
function moveLabel(move: string): string {
  const base = move.replace(/2'?$/, '');
  for (const row of practiceMoves) {
    const index = row.moves.indexOf(base);
    if (index >= 0) return tr({ zh: row.labels[index], en: row.english[index] }) + (move.includes('2') ? tr({ zh: '两次', en: ' twice' }) : '');
  }
  return move;
}

*/
export default function Practice({ step, initialIndex, exampleOrder, extraExample, onClose, onPreviousChapter, onNextChapter, onIndexChange, stepHints, setStepHints }: {
  stepHints: boolean; setStepHints: (value: boolean) => void; step: typeof LBL_STEPS[number]; initialIndex: number; exampleOrder?: number[]; extraExample?: LblExample; onClose: () => void; onPreviousChapter?: () => void; onNextChapter?: () => void; onIndexChange?: (index: number) => void;
}) {
  // const [textMoves, setTextMoves] = useState(false);
  const [index, setIndex] = useState(initialIndex);
  const chapterExamples = useMemo(() => step.id === 'daisy' ? step.examples.map(daisyPracticeExample) : step.examples, [step]);
  const orderedExamples = exampleOrder ? exampleOrder.map(index => chapterExamples[index]) : chapterExamples;
  const examples = extraExample ? [extraExample, ...orderedExamples] : orderedExamples;
  const selectIndex = (next: number) => { setIndex(next); onIndexChange?.(next); };
  const canPrevious = index > 0 || !!onPreviousChapter;
  const canNext = index < examples.length - 1 || !!onNextChapter;
  const onPrevious = () => { if (index > 0) selectIndex(index - 1); else onPreviousChapter?.(); };
  const onNext = () => { if (index < examples.length - 1) selectIndex(index + 1); else onNextChapter?.(); };
  const reviewLabel = tr({ zh: '回看本节教程', en: 'Review this lesson' });
  return <main className="lbl-support-page lbl-support-practice-page lbl-practice-page" data-compact-landscape-header>
    <CourseHeader title={<T zh="分步练习" en="Guided practice" />} backAction={{ label: reviewLabel, onClick: onClose }} />
    <Exercise key={index} stepHints={stepHints} setStepHints={setStepHints} step={step} example={examples[index]} index={index} total={examples.length}
      onNext={onNext} canPrevious={canPrevious} canNext={canNext} onPrevious={onPrevious} />
    <footer className="lbl-footer lbl-practice-footer">
      <button className="lbl-footer-button tutorial-page-button" type="button" onClick={onPrevious} disabled={!canPrevious}
        aria-label={tr({ zh: '上一个练习', en: 'Previous exercise' })}><ArrowLeft size={17} aria-hidden="true" /></button>
      <button className="lbl-footer-button lbl-practice-review" type="button" onClick={onClose}>{reviewLabel}</button>
      <button className="lbl-footer-button tutorial-page-button" type="button" onClick={onNext} disabled={!canNext}
        aria-label={tr({ zh: '下一个练习', en: 'Next exercise' })}><ArrowRight size={17} aria-hidden="true" /></button>
    </footer>
  </main>;
}

function Exercise({ step, example, index, total, onNext, onPrevious, canPrevious, canNext, stepHints: requestedHints, setStepHints }: {
  step: typeof LBL_STEPS[number]; example: LblExample; index: number; total: number; onNext: () => void;
  onPrevious: () => void; canPrevious: boolean; canNext: boolean; stepHints: boolean; setStepHints: (value: boolean) => void;
  // textMoves: boolean; onTextMovesChange: (value: boolean) => void;
}) {
  const beginner = step.id === 'daisy';
  const allowStepHints = step.id !== 'cross' || !step.examples.includes(example);
  const stepHints = allowStepHints && requestedHints;
  const practiceBody = useRef<HTMLDivElement>(null);
  const referenceTrigger = useRef<HTMLButtonElement>(null);
  const [referenceLayout, setReferenceLayout] = useState<'inline' | 'sheet' | 'portrait' | 'landscape'>('inline');
  const compactReference = referenceLayout !== 'inline';
  const landscape = referenceLayout === 'landscape';
  const [portraitReference, setPortraitReference] = useState<'sheet' | 'goal' | 'full'>('sheet');
  const inlinePortrait = referenceLayout === 'portrait' && portraitReference !== 'sheet';
  const referenceInSheet = compactReference && !landscape && !inlinePortrait;
  const directHint = landscape || (referenceLayout === 'portrait' && portraitReference !== 'full');
  const referenceLabel = allowStepHints ? { zh: '目标与提示', en: 'Goal and hints' } : { zh: '目标', en: 'Goal' };
  const exerciseTitle = tr({ zh: `${step.title.zh}：${example.title.zh}`, en: `${step.title.en}: ${example.title.en}` });
  const { compactFallback, onReferenceFit } = useReferenceFitFallback();
  const [referenceOpen, setReferenceOpen] = useState(false);
  useLayoutEffect(() => {
    const body = practiceBody.current;
    if (!body) return;
    const stacked = window.matchMedia('(max-width: 700px)');
    const portrait = window.matchMedia('(orientation: portrait)');
    const shortLandscape = window.matchMedia(
      '(orientation: landscape) and (max-height: 500px), '
      + '(orientation: landscape) and (max-width: 1100px) and (any-pointer: coarse)',
    );
    const update = () => {
      const inLandscape = shortLandscape.matches || (compactFallback && !portrait.matches);
      const inPortrait = portrait.matches && (stacked.matches || compactFallback);
      if (inLandscape) {
        setReferenceLayout('landscape');
        return;
      }
      const cubeSize = Math.min(body.clientWidth, 380);
      if (inPortrait) {
        setReferenceLayout('portrait');
        // Reserve the full cube, controls, and spacing before adding inline reference.
        const spareHeight = body.clientHeight - cubeSize - 76;
        const next = spareHeight >= 244 ? 'full' : spareHeight >= 144 ? 'goal' : 'sheet';
        setPortraitReference(next);
        if (next !== 'sheet') setReferenceOpen(false);
        return;
      }
      const compact = stacked.matches && body.clientHeight - cubeSize < 250;
      setReferenceLayout(compact ? 'sheet' : 'inline');
      if (!compact) setReferenceOpen(false);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(body);
    stacked.addEventListener('change', update);
    portrait.addEventListener('change', update);
    shortLandscape.addEventListener('change', update);
    return () => {
      observer.disconnect();
      stacked.removeEventListener('change', update);
      portrait.removeEventListener('change', update);
      shortLandscape.removeEventListener('change', update);
    };
  }, [compactFallback]);
  const setup = new Alg(resolvePlayerSetup('3x3', example.alg, example.setup, example.startSolved ?? false)).expand().toString();
  const target = beginner ? DAISY_PRACTICE_TARGET : new Alg(`${setup} ${example.alg}`).expand().toString();
  const colors = useMemo(() => {
    const name = pickStickering('3x3', LESSON_STICKERING[step.id], 'sim')!;
    const mask = step.id === 'cross' ? crossMask : stickeringMaskFn(3, name) ?? resolveStageMaskFn(3, name);
    const practiceMask = ['yellow-cross', 'yellow-face', 'edge-position'].includes(step.id) ? mergeStickeringMaskFns([mask, stickeringMaskFn(3, 'F2L')]) : mask;
    return stageStickerColors(3, practiceMask, orientedCubeFaceColors('z2'));
  }, [step.id]);
  const ejectCorner = step.id === 'corners' && example === step.examples[1];
  const cornerGoal = useMemo(() => ejectCorner ? bottomCornerGoal(setup, target, colors) : null, [ejectCorner, setup, target, colors]);
  const ejectEdge = step.id === 'middle' && (example === step.examples[2] || example === step.examples[3]);
  const edgeGoal = useMemo(() => ejectEdge ? middleEdgeGoal(setup, target, colors) : null, [ejectEdge, setup, target, colors]);
  const fishGoal = step.id === 'yellow-face' && (example === step.examples[2] || example === step.examples[3]);
  const wallGoal = step.id === 'edge-position' && example === step.examples[2];
  const pieceGoal = cornerGoal ?? edgeGoal;
  const targetStates = useMemo(() => practiceTargetStates(colors, target), [colors, target]);


  const [guidedMove, setGuidedMove] = useState<string>();
  const [restartRequired, setRestartRequired] = useState(false);
  const [solved, setSolved] = useState(false);
  const [completedHintDismissed, setCompletedHintDismissed] = useState(false);
  const [generation, setGeneration] = useState(0);
  const player = useRef<AlgPlayerHandle>(null);
  const [history, setHistory] = useState('');
  const recoveryMoves = useMemo(() => stepHints ? practiceRecoveryMoves(example.alg, history) : [], [stepHints, example.alg, history]);
  const recoveryLimitReached = restartRequired || recoveryMoves.length >= 10;
  useEffect(() => { if (recoveryMoves.length >= 10) setRestartRequired(true); }, [recoveryMoves.length]);
  const completedMoves = useMemo(() => stepHints ? practiceCompletedMoves(example.alg, history, { showRotations: true }) : 0, [stepHints, example.alg, history]);
  const completedByLessonAlg = useMemo(() => stepHints && solved && practiceAlgFinished(example.alg, history), [stepHints, solved, example.alg, history]);
  const record = (move: string) => {
    setCompletedHintDismissed(false);
    setGuidedMove(undefined);
    setHistory(previous => previous ? `${previous} ${move}` : move);
    setSolved(false);
  };
  const reset = () => {
    setCompletedHintDismissed(false);
    setRestartRequired(false);
    setGuidedMove(undefined);
    setHistory(''); setSolved(false); setGeneration(n => n + 1);
  };
  useEffect(() => {
    if (!stepHints || solved || recoveryLimitReached) {
      setGuidedMove(undefined);
      return;
    }
    const timer = window.setInterval(() => {
      if (!player.current || player.current.isUserMovePending?.()) return;
      window.clearInterval(timer);
      setGuidedMove(practiceNextMove(example.alg, history, { showRotations: true }));
    }, 100);
    return () => window.clearInterval(timer);
  }, [stepHints, solved, recoveryLimitReached, example.alg, history, generation]);
  /* 暂停按钮操作。
  const turn = (move: string) => {
    player.current?.applyUserMove?.(move);
  };
  */
  useEffect(() => {
    if (!history) return;
    const timer = window.setInterval(() => {
      if (!player.current || player.current.isUserMovePending?.()) return;
      window.clearInterval(timer);
      if (!(wallGoal ? isWallWithSolvedLowerLayers(`${setup} ${history}`) : fishGoal ? isFishWithSolvedLowerLayers(`${setup} ${history}`) : pieceGoal ? pieceGoal.matches(`${setup} ${history}`) : targetStates.has(practiceState(colors, `${setup} ${history}`)))) return;
      if (stepHints && !practiceGoalAllowsCompletion(example.alg, history)) return;
      setSolved(true);
    }, 100);
    return () => window.clearInterval(timer);
  }, [history, colors, setup, targetStates, pieceGoal, fishGoal, wallGoal, stepHints, example.alg]);

  useEffect(() => {
    const navigateOnKey = (event: KeyboardEvent) => {
      if (!['Space', 'ArrowLeft', 'ArrowRight'].includes(event.code) || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || (referenceOpen && referenceInSheet)) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"], dialog, .lbl-practice-side-content')) return;
      if (event.code === 'Space' && (event.target === referenceTrigger.current ||
        (event.target instanceof Element && event.target.closest('.lbl-practice-hint-trigger, .lbl-practice-hint-close')) ||
        (directHint && event.target instanceof Element && event.target.closest('.lbl-exercise-tools button')) ||
        (event.target instanceof Element && event.target.closest('.lbl-practice-page :is(.course-header, .lbl-practice-footer) button')))) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'ArrowLeft') { if (canPrevious) onPrevious(); }
      else if (canNext) onNext();
    };
    document.addEventListener('keydown', navigateOnKey, true);
    return () => document.removeEventListener('keydown', navigateOnKey, true);
  });
  /* 暂停按钮操作。
  const actionRows = (rows: typeof practiceMoves) => rows.map(row => <div className="lbl-action-row" key={row.en}>
    <span>{tr(row)}</span>{row.moves.map((move, i) => <button className="lbl-button" type="button" key={move} onClick={() => turn(move)}><b aria-hidden="true">{row.arrows[i]}</b>{moveLabel(move)}</button>)}
  </div>);
  */
  const reference = (
    <div className="lbl-basic-copy">
      <div className="lbl-practice-goal">
        <h3>{wallGoal ? <T zh="造出一面墙，保留完整底下两层；对色在左或右均可" en="Create a wall while keeping the first two layers solved; either edge-cycle direction is accepted" /> : fishGoal ? <T zh="变成左小鱼或右小鱼，保持下两层复原" en="Form either a left or right fish, keeping the first two layers solved" /> : edgeGoal ? <T zh="把目标中棱移到顶层，保留完整底层；顶层位置和朝向不限" en="Move the target middle edge to the top layer in any position or orientation, keeping the entire bottom layer intact" /> : cornerGoal ? <T zh="把目标角块移到顶层，保留底十字和其他已复原的底层角块" en="Move the target corner to the top layer, keeping the bottom cross and the other solved bottom corners intact" /> : tr(practiceObjective(step, example))}</h3>
        <div className="lbl-exercise-target"><VisualCube local view="iso" size={140} setup={target} stickerColors={pieceGoal?.targetColors ?? colors} stickerMaskColor={FM_FIXED_COLOR[FM_IGNORED]} alt={tr({ zh: '本题目标状态', en: 'Target state' })} /></div>
      </div>
      {allowStepHints && (landscape || !directHint || (!inlinePortrait && stepHints)) && <div className="lbl-exercise-reference">
        <div className="lbl-exercise-hint" data-site-surface="panel">
          {!stepHints && <button className="lbl-practice-hint-trigger" type="button" onClick={() => setStepHints(true)}>
            <Lightbulb size={22} strokeWidth={1.5} aria-hidden="true" />
            <T zh="点击此处获取提示" en="Click here for a hint" />
          </button>}
          <div className="lbl-practice-hint-content" aria-hidden={!stepHints}>
            <div className="lbl-practice-hint-stage">
              <AlgSteps step={step.id} alg={example.alg} completedMoves={stepHints ? completedMoves : 0} karaoke recovering={stepHints && !solved && (recoveryMoves.length > 0 || recoveryLimitReached)} />
              <div className="lbl-practice-recovery" data-site-surface="popover" role="status" hidden={solved ? completedHintDismissed : !stepHints || (recoveryMoves.length === 0 && !recoveryLimitReached)}>{solved ? <button className="lbl-practice-recovery-restart lbl-practice-recovery-dismiss" type="button" onClick={() => setCompletedHintDismissed(true)} aria-label={tr({ zh: '关闭完成提示，查看公式', en: 'Dismiss completion to view the algorithm' })}>{completedByLessonAlg ? <T zh="已完成" en="Completed" /> : <T zh="已通过其他方法完成" en="Completed using another method" />}</button> : stepHints && (recoveryLimitReached ? <button className="lbl-practice-recovery-restart" type="button" onClick={reset}><T zh="错误步骤较多，点击重来" en="Too many incorrect moves. Click to restart." /></button> : recoveryMoves.length > 0 ? <p><T zh="有转动错误，按箭头恢复" en="Incorrect turn. Follow the arrows to recover." /></p> : null)}</div>
            </div>
            <div className="lbl-practice-hint-footer">
              <button className="lbl-practice-hint-close" type="button" onClick={() => { setStepHints(false); }}><span className="lbl-practice-hint-close-icon" aria-hidden="true"><Lightbulb size={22} strokeWidth={1.5} /><X className="lbl-practice-hint-close-mark" size={10} strokeWidth={2} /></span><T zh="关闭提示" en="Hide hint" /></button>
            </div>
          </div>
        </div>
      </div>}
    </div>
  );
  const tools = (
    <div className="lbl-exercise-tools" data-direct-hint={directHint || undefined}>
      <button className="lbl-button" type="button" onClick={reset}><RotateCcw size={16} aria-hidden="true" />{beginner ? <T zh="重新开始" en="Restart" /> : <T zh="重来" en="Restart" />}</button>
      {referenceInSheet && <button ref={referenceTrigger} className="lbl-button" type="button" aria-haspopup="dialog" onClick={() => setReferenceOpen(true)}>
        {directHint || !allowStepHints ? <>
          <Crosshair size={16} aria-hidden="true" />
          <T zh="目标" en="Goal" />
        </> : <><Lightbulb size={16} aria-hidden="true" /><T zh="目标与提示" en="Goal and hints" /></>}
      </button>}
      {allowStepHints && directHint && <button className="lbl-button lbl-practice-turn-hint" type="button" aria-pressed={stepHints} onClick={() => setStepHints(!stepHints)}>
        <Lightbulb size={16} aria-hidden="true" /><T zh="转动提示" en="Turn hints" />
      </button>}
    </div>
  );
  return <section className="lbl-basics lbl-exercise" data-compact-reference={compactReference ? referenceLayout : undefined}>
    <div className="lbl-exercise-heading">
      <h2>{exerciseTitle}</h2>
      <span className="lbl-basic-progress">{index + 1} / {total}</span>
    </div>
    <div ref={practiceBody} className="lbl-basic-content" data-portrait-reference={inlinePortrait || undefined}>
      <div className="lbl-basic-demo">
        <div className="lbl-cube"><AlgPlayer ref={player} key={generation} puzzle="3x3" engine="sim" hiddenStickers={edgeGoal?.hiddenStickers} set={LESSON_STICKERING[step.id]} additionalStickering={step.id === 'corners' ? 'centers-only' : ['yellow-cross', 'yellow-face', 'edge-position'].includes(step.id) ? 'F2L' : undefined} orientation="z2" sceneRot={example.sceneRot ?? LBL_INITIAL_VIEW} highlightDaisyAlignment={step.id === 'cross' && allowStepHints} alg="" setup={setup} controlMode="none" hideResetView interactionMode={solved ? 'view' : 'turn'} onUserMove={record} fillPane moveDurationMs={525}
          wholeCubeDrag="rotate" orbitSnapDegrees={solved ? undefined : 30}
          moveHint={stepHints && !solved && !recoveryLimitReached ? guidedMove : undefined} moveHintRecovery={recoveryMoves.length > 0}
          moveHintStyle={guidedMove && /^[xyz]/.test(guidedMove) ? 'orbit' : undefined} stickeringAtStep={step.id === 'cross' ? crossStickering : undefined} />
          <TrainingFeedbackOverlay kind={solved ? 'correct' : null} correctLabel={tr({ zh: '已达到本题目标', en: 'Target reached' })} wrongLabel="" />
        </div>
        {/* 暂停按钮操作，练习直接拖动 AlgPlayer；保留以便恢复。
        <div className="lbl-move-display"><select className="lbl-move-select" aria-label={tr({ zh: '操作显示方式', en: 'Move label format' })} value={textMoves ? 'text' : 'notation'} onChange={event => onTextMovesChange(event.target.value === 'text')}><option value="notation">{tr({ zh: '字母操作', en: 'Letter controls' })}</option><option value="text">{tr({ zh: '文字操作', en: 'Word controls' })}</option></select></div>
        {textMoves ? <div className="lbl-beginner-controls" role="group" aria-label={tr({ zh: '转动魔方', en: 'Turn the cube' })}>
          <p><T zh="想动哪一层？" en="Which layer?" /><small><T zh="每点一次转四分之一圈" en="Each tap turns a quarter turn" /></small></p>
          {actionRows(practiceMoves.slice(0, 3))}
          {step.id === 'cross' && actionRows(practiceMoves.slice(7))}
          <details><MoreToggle as="summary"><T zh="更多动作" en="More moves" /></MoreToggle><p><T zh="顺、逆时针都要正对所转的面判断；转后面时，想象从背后看它。" en="Judge clockwise while looking directly at the face being turned; for the back face, imagine looking from behind." /></p>{actionRows(practiceMoves.slice(3, step.id === 'cross' ? 7 : 8))}</details>
        </div> : <div className="lbl-move-buttons" role="group" aria-label={tr({ zh: '转动魔方', en: 'Turn the cube' })}>{['R', "R'", 'L', "L'", 'U', "U'", 'F', "F'", 'D', "D'", 'B', "B'", 'f', "f'", 'y', "y'", ...(step.id === 'cross' ? ['d', "d'"] : [])].map(move => <button className="lbl-button" type="button" key={move} onClick={() => turn(move)}>{move}</button>)}</div>}
        */}
        {!landscape && tools}
      </div>
      {landscape && <div className="lbl-practice-side">
        {tools}
        <div className="lbl-practice-side-content" tabIndex={0}
          role="region" aria-label={tr(referenceLabel)}>
          {reference}
        </div>
      </div>}
      {inlinePortrait && <div className="lbl-practice-portrait-content">{reference}</div>}
      {!compactReference && <ReadingFit layout="F" onFit={onReferenceFit}>{reference}</ReadingFit>}
    </div>
    {referenceInSheet && referenceOpen && <PracticeReferenceSheet title={tr(directHint && !stepHints ? { zh: '目标', en: 'Goal' } : referenceLabel)} onClose={() => {
      setReferenceOpen(false);
      requestAnimationFrame(() => referenceTrigger.current?.focus({ preventScroll: true }));
    }}>{reference}</PracticeReferenceSheet>}
  </section>;
}
