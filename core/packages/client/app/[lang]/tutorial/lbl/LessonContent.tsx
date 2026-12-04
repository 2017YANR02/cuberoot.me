'use client';

import useTeachingFollow from '../components/useTeachingFollow';
import SettingsDialog from '@/components/SettingsDialog';
import { InteractiveQuestionHelpButton } from '../components/InteractiveQuestionCopy';
import ReadingFit from '../components/ReadingFit';
import TutorialCubeCallout from '../components/TutorialCubeCallout';
import LeftThumbMarker from './LeftThumbMarker';
import VideoProgress from '../components/VideoProgress';
import { useEffect, useMemo, useRef, useState, type ReactNode, type ComponentProps, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Alg } from 'cubing/alg';
import { resolvePlayerSetup } from '@/components/AlgPlayer/player-setup';
import { syncPlayerToMoveCount } from '@/lib/recon-alg-utils';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { tr } from '@/i18n/tr';
import { LBL_STEPS, lblDemoView, LESSON_STICKERING, LBL_STAGE_GOALS, LBL_LEARNING_FOCUS, RIGHT, LEFT, LEFT_SUNE, LBL_LEFT_VIEW_YAW, CORNER_POSITION, CORNER_ALIGNMENT_COPY, J_ALG } from './content';
import SegmentedInstructions from './SegmentedInstructions';
import { getLblAlgGroups } from './alg-cues';
import { ALG_LESSONS } from './alg-lessons';
import CompleteDemo, { WhiteCrossCompleteDemo } from './CompleteDemo';
import { buildFishAlignment, buildYellowTouchAlignment, daisyBlockedStickers, middleLessonHiddenStickers, middleDirectionStickers, middleAlignmentStickers, yellowFaceNonYellowStickers, yellowFaceTouchSticker, yellowFishRecognitionStickers, type CompleteDemoStage } from './complete-demo-state';
import BasicsGuide, { BasementGuide } from './BasicsGuide';
import IntroLesson from './IntroLesson';
import MiddleCases from './MiddleCases';
import LastLayerTerms, { HeadlightsTerms } from './LastLayerTerms';
import { chapters, type Lesson } from './curriculum';
import { PieceLesson, NotationLesson, TriggerOverview, JOverview } from './IntroContent';
import { usePlayerVisible } from './use-player-visible';
import { useSideTurnView } from './use-side-turn-view';
import { SIDE_VIEW_PAUSE_MS, SIDE_VIEW_TURN_MS } from './schedule-demo-play';
import { whiteEdgeStickering } from './white-edge';
import { FishOverview } from './FishLessons';
import { DaisySummary } from './DaisyTerms';
import CrossOverview from './CrossOverviewAnimation';
import { crossStickering } from './cross-display';
import SolveFlowchart from './SolveFlowchart';
import { StageImage } from './StageImage';
export { StageImage } from './StageImage';
import EdgeObservation from './EdgeObservation';
import SpecialCasePrelude, { cornerPrelude } from './SpecialCasePrelude';
import AlignmentPrelude, { CORNER_ALIGNMENTS } from './CornerAlignmentPrelude';
import JFormulaReference from './JFormulaPrelude';

// Put the green face on the left, then create the matching pair for both the film and practice.
const jLessonSetup = `y ${new Alg(CORNER_POSITION).invert()}`;

const ignoreCaseCue = () => {};

/** A timed observation film; completion never advances into the algorithm on its own. */
function MiddleAlignmentVideo({ setup, left }: { setup: string; left: boolean }) {
  const duration = 9000;
  const player = useRef<AlgPlayerHandle>(null);
  const visible = usePlayerVisible(player, setup);
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seekVersion, setSeekVersion] = useState(0);
  const aligned = time >= 4000;
  const finished = time >= duration;
  const index = finished ? 2 : aligned ? 1 : 0;
  const sceneRot = useMemo(() => { const view = lblDemoView(); return left ? { ...view, y: -view.y } : view; }, [left]);
  const hidden = useMemo(() => middleLessonHiddenStickers(setup), [setup]);
  const outlined = useMemo(() => index === 0 ? middleAlignmentStickers(setup).slice(0, 2)
    : index === 1 ? middleAlignmentStickers(setup) : middleDirectionStickers(setup, left), [setup, index, left]);
  const caption = index === 0
    ? { zh: '转顶层，让棱块侧面与中心同色', en: 'Turn the top layer to match the edge’s side color to the center' }
    : index === 1 ? { zh: '棱块侧面与中心同色，形成“倒T”', en: 'The edge’s side color matches the center, forming an upside-down T' }
    : left ? { zh: '观察棱块，该放入左边，所以是“去左”', en: 'Look at the edge. It belongs on the left, so use the left insertion.' }
    : { zh: '观察棱块，该放入右边，所以是“去右”', en: 'Look at the edge. It belongs on the right, so use the right insertion.' };
  useEffect(() => {
    if (!visible) return;
    const adapter = player.current?.getPlayer();
    if (!adapter) return;
    if (aligned && playing && clock.current < 4500) { adapter.timestamp = 0; player.current?.playMove?.(0); }
    else adapter.timestamp = aligned ? 1 : 0;
  }, [visible, aligned, seekVersion, playing]);
  useEffect(() => {
    if (!visible || !playing || finished) return;
    let frame = 0, previous: number | undefined;
    const tick = (now: number) => {
      if (!document.hidden) clock.current = Math.min(duration, clock.current + Math.min(now - (previous ?? now), 50));
      previous = now;
      setTime(clock.current);
      if (clock.current >= duration) { setPlaying(false); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, playing, finished]);
  const seek = (value: number) => { clock.current = value; setTime(value); setSeekVersion(version => version + 1); if (value >= duration) setPlaying(false); };
  return <div className="lbl-lesson-video" data-tutorial-mode="timeline" data-tutorial-layout="A">
    <section className="lbl-demonstration"><div className="lbl-auto-player" data-visible={visible}>
      <AlgPlayer ref={player} puzzle="3x3" engine="sim" set={LESSON_STICKERING.middle}
        alg={left ? "U'" : 'U'} setup={setup + (left ? ' U' : " U'")} orientation="z2" sceneRot={sceneRot}
        highlightedStickers={outlined} hiddenStickers={hidden} frontFaceArrow={index === 2 ? { from: 1, to: left ? 3 : 5 } : undefined}
        controlMode="none" hideResetView lockView interactionMode="none" fillPane />
    </div></section>
    <p className="lbl-lesson-video-caption" aria-live="polite">{tr(caption)}</p>
    <div className="lbl-lesson-video-controls">
      <VideoProgress time={time} duration={duration} playing={playing}
        onPlayingChange={setPlaying} onSeek={seek} onReplay={() => seek(0)} />
    </div>
  </div>;
}


function LessonPlayer({ player, interacted, yellowCase, fishLeft, middleAlignment, showCornerResult = false, showMiddleResult = false, initialLeftView = false, pauseAfterObservation = false, onBasementObservation, ...props }: ComponentProps<typeof AlgPlayer> & {
  player: RefObject<AlgPlayerHandle | null>; interacted: RefObject<boolean>; yellowCase?: number; fishLeft?: boolean;
  middleAlignment?: boolean; showCornerResult?: boolean; showMiddleResult?: boolean; initialLeftView?: boolean;
  pauseAfterObservation?: boolean; onBasementObservation?: (observing: boolean) => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const cancelBasementObservation = useRef<(() => void) | null>(null);
  const visible = usePlayerVisible(player, props.alg);
  const [playRequest, setPlayRequest] = useState(0);
  const [step, setStep] = useState(0);
  const sidePauseSteps = useSideTurnView(player, props.alg, step, visible && !props.showHands, initialLeftView ? LBL_LEFT_VIEW_YAW : 0, props.moveDurationMs);
  const [alignmentReady, setAlignmentReady] = useState(false);
  const touchCase = yellowCase !== undefined && yellowCase >= 2;
  const recognizesFish = yellowCase !== undefined || fishLeft !== undefined;
  useEffect(() => {
    setAlignmentReady(false);
    if (!touchCase || step !== 1) return;
    let frame = 0;
    const wait = () => {
      if (player.current?.isUserMovePending?.()) frame = requestAnimationFrame(wait);
      else setAlignmentReady(true);
    };
    frame = requestAnimationFrame(wait);
    return () => cancelAnimationFrame(frame);
  }, [touchCase, step, player]);
  const highlights = useMemo(() => {
    if (middleAlignment) return middleAlignmentStickers(resolvePlayerSetup('3x3', props.alg, props.setup, props.startSolved ?? false));
    if (!recognizesFish) return undefined;
    const setup = resolvePlayerSetup('3x3', props.alg, props.setup, props.startSolved ?? false);
    const first = new Alg(props.alg).expand().toString().split(/\s+/)[0];
    if (touchCase) return step === 0 ? yellowFaceNonYellowStickers(setup, props.hiddenStickers)
      : [yellowFaceTouchSticker(`${setup} ${step === 1 && alignmentReady ? first : ''}`)];
    const alignedSetup = yellowCase !== undefined || /^U'?$/.test(first) ? `${setup} ${first}` : setup;
    return yellowFishRecognitionStickers(alignedSetup, fishLeft ?? yellowCase === 1);
  }, [middleAlignment, recognizesFish, props.alg, props.setup, props.startSolved, props.hiddenStickers, touchCase, step, alignmentReady, yellowCase, fishLeft]);
  useEffect(() => {
    if (!visible || middleAlignment || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    if (onBasementObservation && !interacted.current) {
      const tiltMs = 600;
      const returnAt = tiltMs + 1500;
      const targetPitch = -Math.PI / 7 - lblDemoView().x;
      let started: number | undefined;
      let pitch = 0;
      const observe = (now: number) => {
        started ??= now;
        const elapsed = now - started;
        const progress = Math.min(elapsed / tiltMs, 1, Math.max(0, 1 - (elapsed - returnAt) / tiltMs));
        const nextPitch = targetPitch * progress * progress * (3 - 2 * progress);
        player.current?.orbitView?.(0, nextPitch - pitch);
        pitch = nextPitch;
        if (elapsed < returnAt + tiltMs) {
          frame = requestAnimationFrame(observe);
          return;
        }
        cancelBasementObservation.current = null;
        onBasementObservation(false);
        if (!interacted.current && !document.hidden) setPlayRequest(1);
      };
      onBasementObservation(true);
      cancelBasementObservation.current = () => {
        cancelAnimationFrame(frame);
        cancelBasementObservation.current = null;
        player.current?.orbitView?.(0, -pitch);
        onBasementObservation(false);
      };
      frame = requestAnimationFrame(observe);
      return () => {
        cancelAnimationFrame(frame);
        cancelBasementObservation.current = null;
      };
    }
    let timer = 0;
    let started: number | undefined;
    let returnStarted: number | undefined;
    let yaw = 0;
    let returnYaw = 0;
    const targetYaw = props.alg === LEFT || props.alg === LEFT_SUNE ? LBL_LEFT_VIEW_YAW : 0;
    const schedulePlay = () => {
      timer = window.setTimeout(() => {
        if (!interacted.current && !document.hidden) setPlayRequest(1);
      }, props.showHands || recognizesFish || middleAlignment ? 2000 : 1000);
    };
    const waitForHands = (now: number) => {
      if (interacted.current) return;
      started ??= now;
      if (pauseAfterObservation && (player.current?.isUserMovePending?.(false)
        || props.alg.startsWith('L') && now - started < SIDE_VIEW_TURN_MS)) {
        frame = requestAnimationFrame(waitForHands);
        return;
      }
      if (props.showHands && player.current?.isUserMovePending?.()) {
        const nextYaw = .12 * Math.sin((now - started) / 3600 * Math.PI * 2);
        player.current.orbitView?.(nextYaw - yaw, 0);
        yaw = nextYaw;
        frame = requestAnimationFrame(waitForHands);
        return;
      }
      if (props.showHands && yaw !== targetYaw) {
        if (returnStarted === undefined) {
          returnStarted = now;
          returnYaw = yaw;
        }
        const progress = Math.min((now - returnStarted) / 450, 1);
        const nextYaw = progress === 1 ? targetYaw : returnYaw + (targetYaw - returnYaw) * progress * progress * (3 - 2 * progress);
        player.current?.orbitView?.(nextYaw - yaw, 0);
        yaw = nextYaw;
        if (progress < 1) {
          frame = requestAnimationFrame(waitForHands);
          return;
        }
      }
      schedulePlay();
    };
    frame = requestAnimationFrame(waitForHands);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [visible, recognizesFish, middleAlignment, interacted, player, props.alg, props.showHands, pauseAfterObservation, onBasementObservation]);
  const thumbStage = visible && touchCase && step === 1 && alignmentReady
    ? wrapper.current?.querySelector('.sim-stage')
    : null;
  const resultStage = visible && (showCornerResult || showMiddleResult) ? wrapper.current?.querySelector('.sim-stage') : null;
  const takeControl = () => {
    interacted.current = true;
    cancelBasementObservation.current?.();
  };
  return <div ref={wrapper} className="lbl-auto-player" data-visible={visible} onPointerDownCapture={takeControl} onKeyDownCapture={takeControl}>
    <AlgPlayer {...props} ref={player} playRequest={playRequest}
      highlightedStickers={(step === 0 || ((touchCase || yellowCase === 1) && step === 1)) ? highlights : undefined}
      lockView={touchCase || props.lockView}
      hideResetView={touchCase || props.hideResetView}
      pauseAfterSteps={touchCase ? [1, ...sidePauseSteps] : sidePauseSteps}
      sectionPauseMs={touchCase ? 2000 : sidePauseSteps.length ? SIDE_VIEW_PAUSE_MS : undefined}
      onStepChange={value => { setStep(value); props.onStepChange?.(value); }} />
    {resultStage && createPortal(
      <div className="lbl-left-thumb-overlay">
        <TutorialCubeCallout className="lbl-cube-callout" anchorY={showMiddleResult ? .4 : .55} role="status">
          {tr(showMiddleResult
            ? { zh: '需要根据实际情况选择去右或去左', en: 'Choose the right or left insertion according to your case' }
            : { zh: '此时应根据实际情况判断白块朝向', en: 'Now check which way the white sticker faces in your case' })}
        </TutorialCubeCallout>
      </div>,
      resultStage,
    )}
    {thumbStage && createPortal(
      <div className="lbl-left-thumb-overlay">
        <LeftThumbMarker />
        <TutorialCubeCallout className="lbl-cube-callout" player={player} targetStickers={highlights}>
          {yellowCase === 2
            ? tr({ zh: '顶面有 2 格非黄，左拇指碰黄', en: 'Two non-yellow corners on top. Left thumb touches yellow.' })
            : tr({ zh: '顶面有 4 格非黄，左拇指不碰黄', en: 'Four non-yellow corners on top. Left thumb stays off yellow.' })}
        </TutorialCubeCallout>
      </div>,
      thumbStage,
    )}
  </div>;
}

const daisyBlockedPhases = [
  { duration: 3500, step: 0 },
  { duration: 3500, step: 0 },
  { duration: 2400, step: 0, move: true },
  { duration: 1500, step: 1 },
  { duration: 2400, step: 1, move: true },
  { duration: 1500, step: 2 },
];
const daisyBlockedDuration = daisyBlockedPhases.reduce((sum, phase) => sum + phase.duration, 0);

function DaisyBlockedVideo({ setup }: { setup: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const player = useRef<AlgPlayerHandle>(null);
  const visible = usePlayerVisible(player, setup);
  const [stage, setStage] = useState(0);
  const showResult = stage >= 2;
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const playing = !paused;
  const [seekVersion, setSeekVersion] = useState(0);
  const stickers = useMemo(() => daisyBlockedStickers(setup), [setup]);
  const [outlineVisible, setOutlineVisible] = useState(true);
  useEffect(() => {
    setOutlineVisible(true);
    if (!visible || stage >= 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setOutlineVisible(value => !value), 650);
    return () => window.clearInterval(timer);
  }, [visible, stage]);
  const highlighted = stage < 2 ? outlineVisible ? [stickers[stage]] : [] : stickers;
  useEffect(() => {
    if (!visible) return;
    let index = 0, offset = 0;
    while (index < daisyBlockedPhases.length - 1 && clock.current >= offset + daisyBlockedPhases[index].duration) {
      offset += daisyBlockedPhases[index++].duration;
    }
    let elapsed = clock.current - offset;
    const enter = () => {
      const phase = daisyBlockedPhases[index];
      setStage(Math.min(index, 2));
      if (phase.move && playing) {
        elapsed = 0;
        player.current?.playMove?.(phase.step);
      } else {
        const adapter = player.current?.getPlayer();
        if (adapter) adapter.timestamp = phase.step;
      }
    };
    enter();
    if (!playing) return;
    let frame = 0, previous: number | undefined;
    const tick = (now: number) => {
      const phase = daisyBlockedPhases[index];
      elapsed = Math.min(phase.duration, elapsed + (document.hidden ? 0 : Math.min(now - (previous ?? now), 50)));
      previous = now;
      clock.current = offset + elapsed;
      setTime(clock.current);
      if (elapsed >= phase.duration && !player.current?.isUserMovePending?.()) {
        if (index === daisyBlockedPhases.length - 1) { setPaused(true); return; }
        offset += phase.duration;
        index++;
        elapsed = 0;
        enter();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, playing, seekVersion]);
  const seek = (value: number) => {
    clock.current = value;
    setTime(value);
    setSeekVersion(version => version + 1);
    if (value >= daisyBlockedDuration) setPaused(true);
  };
  const bubbleStage = visible ? wrapper.current?.querySelector('.sim-stage') : null;
  return <div ref={wrapper} className="lbl-lesson-video lbl-callout-video" data-tutorial-mode="timeline" data-tutorial-layout="A">
    <section className="lbl-demonstration">
      <div className="lbl-auto-player" data-visible={visible}>
        <AlgPlayer ref={player} puzzle="3x3" engine="sim"
          set={LESSON_STICKERING.daisy} alg="R R'" setup={setup} orientation="z2" sceneRot={lblDemoView()}
          highlightedStickers={highlighted} moveDurationMs={2400}
          controlMode="none" hideResetView lockView interactionMode="none" fillPane />
      </div>
      {bubbleStage && stage < 2 && createPortal(<div className="lbl-left-thumb-overlay">
        <TutorialCubeCallout className="lbl-cube-callout" anchorY={stage === 0 ? .55 : .3} player={player} targetStickers={[stickers[stage]]} role="status">
        {tr(stage === 0 ? { zh: '二楼棱块', en: 'Middle-floor edge' }
          : { zh: '有其他棱块挡住', en: 'Another edge is in the way' })}
      </TutorialCubeCallout></div>, bubbleStage)}
    </section>
    <div className="lbl-lesson-video-caption lbl-daisy-video-caption" aria-live="polite">
      <p aria-hidden={showResult}>{tr({ zh: '顶面挡住时，直接右手上会怎样？', en: 'What happens if you lift right while the top slot is occupied?' })}</p>
      <p aria-hidden={!showResult}>{tr({ zh: '白棱上去了，原来的白花瓣却被转走了', en: 'The white edge moves up, but the existing white petal moves away' })}</p>
    </div>
    <div className="lbl-lesson-video-controls">
      <VideoProgress time={time} duration={daisyBlockedDuration} playing={playing}
        onPlayingChange={playing => setPaused(!playing)} onSeek={seek} onReplay={() => seek(0)} />
    </div>
  </div>;
}

function ShortAlgHelp({ alg, instruction, fishSetup }: { alg: string; instruction: string; fishSetup?: string }) {
  const player = useRef<AlgPlayerHandle>(null);
  const interacted = useRef(false);
  const [move, setMove] = useState(0);
  const sceneRot = useMemo(() => lblDemoView(), []);
  return <div className="lbl-lesson-video lbl-formula-help lbl-short-formula-help" data-tutorial-layout="B">
    <section className="lbl-demonstration" aria-label={tr({ zh: '魔方演示', en: 'Cube demonstration' })}>
      <LessonPlayer player={player} interacted={interacted} puzzle="3x3" engine="sim"
        set={fishSetup ? LESSON_STICKERING['yellow-face'] : ''}
        additionalStickering={fishSetup ? 'F2L' : undefined}
        alg={alg} setup={fishSetup} orientation="z2" sceneRot={sceneRot} showHands fillPane onStepChange={setMove} />
    </section>
    <section className="lbl-formula-copy">
      <div className="lbl-formula-steps">
        <SegmentedInstructions step={fishSetup ? 'sune-learning' : 'trigger-learning'} alg={alg} instruction={instruction} instructionBelowFormula
          exampleIndex={-1} playbackStep={move} finalMoveSettled={false} selectedStepStart={null}
          onMoveClick={index => {
            interacted.current = true;
            player.current?.playMove?.(index);
          }}
          onStepClick={index => {
            interacted.current = true;
            syncPlayerToMoveCount(player.current?.getPlayer(), index);
          }} />
      </div>
    </section>
  </div>;
}

function JFormulaHelp() {
  const player = useRef<AlgPlayerHandle>(null);
  const interacted = useRef(false);
  const [move, setMove] = useState(0);
  const [selectedStepStart, setSelectedStepStart] = useState<number | null>(null);
  const sceneRot = useMemo(() => lblDemoView(), []);
  return <div className="lbl-lesson-video lbl-formula-help lbl-j-formula-help" data-tutorial-layout="C">
    <section className="lbl-demonstration" aria-label={tr({ zh: '魔方演示', en: 'Cube demonstration' })}>
      <LessonPlayer player={player} interacted={interacted} puzzle="3x3" engine="sim" set=""
        alg={J_ALG} setup={jLessonSetup} orientation="z2" sceneRot={sceneRot} showHands fillPane onStepChange={step => {
          setMove(step);
          setSelectedStepStart(selected => selected === step ? selected : null);
        }} />
    </section>
    <section className="lbl-formula-copy">
      <div className="lbl-formula-steps" role="region" tabIndex={0}
        aria-label={tr({ zh: 'J 公式分步演示', en: 'J algorithm steps' })}>
        <SegmentedInstructions step="corner-position" alg={J_ALG} instruction=""
          exampleIndex={-1} playbackStep={move} finalMoveSettled={false} selectedStepStart={selectedStepStart}
          onMoveClick={index => {
            interacted.current = true;
            setSelectedStepStart(null);
            player.current?.playMove?.(index);
          }}
          onStepClick={index => {
            interacted.current = true;
            setSelectedStepStart(index);
            syncPlayerToMoveCount(player.current?.getPlayer(), index);
          }} />
      </div>
      <JFormulaReference />
    </section>
  </div>;
}

const triggers = ALG_LESSONS.find(lesson => lesson.id === 'trigger-learning')?.algs;
const fishAlgs = ALG_LESSONS.find(lesson => lesson.id === 'sune-learning')?.algs;

export default function LessonContent({ chapter, lesson, hostChapterId, onSelectLesson, inlineAction }: {
  chapter: typeof chapters[number]; lesson: Lesson; hostChapterId: string; onSelectLesson?: (id: string) => void; inlineAction?: ReactNode;
}) {
  const player = useRef<AlgPlayerHandle>(null);
  const interacted = useRef(false);
  const [move, setMove] = useState(0);
  const [selectedStepStart, setSelectedStepStart] = useState<number | null>(null);
  const [finalMoveSettled, setFinalMoveSettled] = useState(false);
  const [moveReplay, setMoveReplay] = useState(0);
  const [lessonHelp, setLessonHelp] = useState<'terms' | 'video' | 'alg' | 'basement' | null>(null);
  const [observingBasement, setObservingBasement] = useState(false);
  const basementLesson = chapter.id === 'daisy' && lesson.id === 'case-5';
  const cornerLesson = chapter.id === 'corners' ? CORNER_ALIGNMENTS[lesson.id] : undefined;
  const fishLesson = useMemo(() => hostChapterId === 'yellow-face' && chapter.id === 'sune-learning' && lesson.kind === 'example'
    ? buildFishAlignment(lesson.id === 'sune-learning-0') : undefined, [hostChapterId, chapter.id, lesson.kind, lesson.id]);
  const fourNoTouch = lesson.id === 'case-3';
  const touchLesson = useMemo(() => chapter.id === 'yellow-face' && lesson.example && (lesson.id === 'case-2' || fourNoTouch)
    ? buildYellowTouchAlignment(lesson.example, fourNoTouch) : undefined, [chapter.id, lesson.id, lesson.example, fourNoTouch]);
  const alignmentLesson = cornerLesson ?? fishLesson;
  const headlightsCase = chapter.id === 'corner-position' && lesson.kind === 'example';
  const edgeCase = chapter.id === 'edge-position' && lesson.kind === 'example' ? lesson.example : undefined;
  const middleAlignment = chapter.id === 'middle' && ['case-0', 'case-1'].includes(lesson.id);
  const middleVideoSetup = middleAlignment ? lesson.example?.setup : undefined;
  const example = useMemo(() => {
    const original = lesson.example;
    if (alignmentLesson && original) {
      const [topTurn] = alignmentLesson.alignment.split(' ');
      const alignTop = cornerLesson ? CORNER_ALIGNMENT_COPY.alignTop : { zh: '调整顶层', en: 'Adjust the top layer' };
      return {
        ...original,
        alg: `${topTurn} ${alignmentLesson.alg}`,
        setup: `${alignmentLesson.alignedSetup} (${topTurn})'`,
        hint: {
          zh: `${alignTop.zh} → ${alignmentLesson.hint.zh}`,
          en: `${alignTop.en} → ${alignmentLesson.hint.en}`,
        },
      };
    }
    if (middleVideoSetup && original) {
      const [topTurn] = original.alg.split(' ');
      return {
        ...original,
        alg: `${topTurn} ${original.alg}`,
        setup: `${middleVideoSetup} (${topTurn})'`,
        hint: {
          zh: `转顶层对齐棱块 → ${original.hint.zh}`,
          en: `Turn the top to align the edge → ${original.hint.en}`,
        },
      };
    }
    if (!edgeCase) return original;
    // The observation clip teaches the setup rotation. Start the formula with the wall already at the back.
    const { alg, setup, startSolved, hint } = edgeCase;
    const moves = new Alg(alg).expand().toString().split(/\s+/);
    const preparation: string[] = [];
    while (moves[0]?.startsWith('y')) preparation.push(moves.shift()!);
    if (!preparation.length) return edgeCase;
    return { ...edgeCase, alg: moves.join(' '), startSolved: false,
      setup: `${resolvePlayerSetup('3x3', alg, setup, startSolved ?? false)} ${preparation.join(' ')}`,
      hint: { zh: hint.zh.split(' → ').slice(1).join(' → '), en: hint.en.split(' → ').slice(1).join(' → ') } };
  }, [lesson.example, alignmentLesson, cornerLesson, middleVideoSetup, edgeCase]);
  const middleHiddenStickers = useMemo(() => middleVideoSetup ? middleLessonHiddenStickers(middleVideoSetup) : undefined, [middleVideoSetup]);
  const initialLeftView = Boolean(alignmentLesson?.left) || chapter.id === 'middle' && lesson.id === 'case-1';
  const sceneRot = useMemo(() => {
    const view = lblDemoView();
    return initialLeftView ? { ...view, y: -view.y } : view;
  }, [initialLeftView]);
  const instructionStep = lesson.id.startsWith('l-alg-learning') ? 'corner-position' : chapter.id;
  const groups = useMemo(() => example ? getLblAlgGroups(instructionStep, example.alg) : [], [example, instructionStep]);
  const finalMove = groups.at(-1)?.at(-1)?.index ?? -1;
  const moveCount = finalMove + 1;
  const stepMarkers = useMemo(() => groups.slice(1).map(group => group[0].index), [groups]);
  useEffect(() => {
    if (!moveCount || move !== moveCount) return;
    let frame = 0;
    const waitForTurn = () => {
      if (player.current?.isUserMovePending?.()) frame = requestAnimationFrame(waitForTurn);
      else setFinalMoveSettled(true);
    };
    frame = requestAnimationFrame(waitForTurn);
    return () => cancelAnimationFrame(frame);
  }, [move, moveCount, moveReplay]);
  const { paneProps, playbackProps, resume: resumeFollowing } = useTeachingFollow(
    `${move}:${finalMoveSettled}:${selectedStepStart}`, `${chapter.id}:${lesson.id}`);
  if (chapter.id === 'structure' && ['facelet', 'centers', 'corners', 'edges'].includes(lesson.id)) return <PieceLesson id={lesson.id} />;
  if (lesson.kind === 'flowchart') return <SolveFlowchart stageId={chapter.id} onSelectLesson={onSelectLesson} />;
  if (lesson.kind === 'notation') return <NotationLesson />;
  if (chapter.id === 'trigger-learning' && lesson.kind === 'overview') return <TriggerOverview />;
  if (chapter.id === 'l-alg-learning' && lesson.kind === 'overview') return <JOverview />;
  if (lesson.kind === 'complete' && chapter.id === 'cross') return <div className="lbl-complete"><WhiteCrossCompleteDemo /></div>;
  const triggerHandsDemo = chapter.id === 'trigger-learning' && (example?.alg === RIGHT || example?.alg === LEFT);
  const cornerEjection = chapter.id === 'corners' && lesson.id === 'case-1';
  const middleEjection = chapter.id === 'middle' && lesson.id === 'case-2';
  const middleEdgeVideo = middleEjection ? { scenes: [
    { setup: '', purpleStickers: ['U7', 'F1'], targetLayer: 'top' as const, caption: { zh: '棱块在顶层时\n两种状态都已学会', en: 'With the edge in the top layer\nwe’ve learned both cases' }, observation: { zh: '棱在顶层', en: 'Edge in the top layer' }, duration: 4500 },
    { setup: '', purpleStickers: ['F5', 'R3'], caption: { zh: '有时目标棱块会出现在中层', en: 'Sometimes the target edge is in the middle layer' }, observation: { zh: '棱在中层', en: 'Edge in the middle layer' }, duration: 4500 },
    { setup: chapter.examples[2].setup!, caption: { zh: '棱在中层时\n朝向可能不对', en: 'When the edge is in the middle layer\nit may be flipped' }, observation: { zh: '朝向反了', en: 'Flipped orientation' }, duration: 5000 },
    { setup: `${chapter.examples[3].setup!} y`, caption: { zh: '棱在中层时\n位置也可能不对', en: 'When the edge is in the middle layer\nit may also be in the wrong slot' }, observation: { zh: '看侧面颜色', en: 'Check the side colors' }, duration: 6500 },
  ], ending: {
    setup: `${chapter.examples[3].setup!} y`, purple: true,
    caption: { zh: '无论哪种情况\n直接做“去右”公式', en: 'In either case\nuse the right insertion' },
  } } : undefined;
  const cornerTrigger = cornerLesson && ['case-0', 'case-2'].includes(lesson.id)
    ? triggers?.find(trigger => trigger.alg === cornerLesson.alg) : undefined;
  const shortAlg = fishLesson ? fishAlgs?.find(item => item.alg === fishLesson.alg) : cornerTrigger;
  const shortAlgLabel = shortAlg ? tr(shortAlg.title) : '';
  const daisyCase = chapter.id === 'daisy' && lesson.kind === 'example';
  const daisyBlockedSetup = daisyCase && lesson.id === 'case-2' ? example?.setup : undefined;
  const hasRecognitionVideo = Boolean(middleVideoSetup || middleEdgeVideo || cornerLesson || cornerEjection || fishLesson || touchLesson || edgeCase || daisyBlockedSetup);
  const hasLessonHelp = hasRecognitionVideo || headlightsCase || daisyCase;
  const recognitionSubject = touchLesson
    ? fourNoTouch ? { zh: '四不碰', en: 'avoid yellow' } : { zh: '二碰', en: 'touch yellow' }
    : fishLesson
    ? fishLesson.left ? { zh: '左鱼', en: 'left Sune' } : { zh: '右鱼', en: 'right Sune' }
    : edgeCase && lesson.id === 'case-2'
    ? { zh: '无墙', en: 'no wall' }
    : lesson.title;
  const recognitionVideoTitle = tr(daisyBlockedSetup ? { zh: '为什么要先移开花瓣？', en: 'Why move the petal out of the way first?' } : {
    zh: `如何识别“${recognitionSubject.zh}”？`,
    en: `How do I recognize “${recognitionSubject.en}”?`,
  });
  const jHelpLabel = tr({ zh: 'J 公式', en: 'J algorithm' });
  const basementHelpLabel = tr({ zh: '什么是地下室？', en: 'What is the basement?' });
  const termsLabel = tr(daisyCase ? { zh: '认识楼层', en: 'The layers' }
    : headlightsCase ? { zh: '什么是眼', en: 'What are headlights?' }
    : fishLesson ? { zh: '什么是小鱼', en: 'What is a fish?' }
    : edgeCase ? { zh: '什么是“墙”和“对色”？', en: 'What do “wall” and “opposite colors” mean?' }
    : { zh: '术语介绍', en: 'Terminology' });
  const openLessonHelp = (kind: NonNullable<typeof lessonHelp>) => {
    interacted.current = true;
    const adapter = player.current?.getPlayer();
    if (adapter) adapter.timestamp = move;
    setLessonHelp(kind);
  };
  const termsButton = (middleVideoSetup || fishLesson || headlightsCase || edgeCase || daisyCase) && <button type="button" className="btn-secondary course-question-heading-action" aria-haspopup="dialog"
    onClick={() => openLessonHelp('terms')}><span>{termsLabel}</span></button>;
  const shortAlgButton = shortAlg && <InteractiveQuestionHelpButton video onClick={() => openLessonHelp('alg')}>
    {shortAlgLabel}
  </InteractiveQuestionHelpButton>;
  const helpDialog = lessonHelp && hasLessonHelp && <SettingsDialog
    label={lessonHelp === 'terms' ? termsLabel
      : lessonHelp === 'basement' ? basementHelpLabel
      : lessonHelp === 'alg' ? shortAlgLabel : headlightsCase ? jHelpLabel : recognitionVideoTitle}
    panelClassName="lbl-lesson-help-dialog" onClose={() => setLessonHelp(null)}>
    {lessonHelp === 'basement' ? <BasementGuide />
      : lessonHelp === 'terms' ? (daisyCase ? <div className="lbl-layers"><BasicsGuide section="layers" /></div>
      : headlightsCase ? <HeadlightsTerms /> : fishLesson ? <FishOverview /> : edgeCase ? <LastLayerTerms /> : <MiddleCases />)
      : lessonHelp === 'alg' && shortAlg ? <ShortAlgHelp alg={shortAlg.alg}
        instruction={tr(fishLesson?.hint ?? shortAlg.naming)} fishSetup={fishLesson?.alignedSetup} />
      : headlightsCase ? <JFormulaHelp />
      : daisyBlockedSetup ? <DaisyBlockedVideo setup={daisyBlockedSetup} />
      : edgeCase ? <EdgeObservation example={edgeCase} caseIndex={chapter.examples.indexOf(edgeCase)} />
      : touchLesson ? <AlignmentPrelude lesson={touchLesson} sceneRot={sceneRot} stage="yellow-face" />
      : fishLesson ? <AlignmentPrelude lesson={fishLesson} sceneRot={sceneRot} stage="yellow-face" />
      : cornerLesson ? <AlignmentPrelude lesson={cornerLesson} sceneRot={sceneRot} />
      : cornerEjection ? <SpecialCasePrelude {...cornerPrelude} piece="corner" />
      : middleEdgeVideo ? <SpecialCasePrelude {...middleEdgeVideo} piece="edge" />
      : middleVideoSetup && <MiddleAlignmentVideo setup={middleVideoSetup} left={lesson.id === 'case-1'} />}
  </SettingsDialog>;
  const stackTrigger = hostChapterId === 'corners' && triggerHandsDemo;
  if (example) {
    const explanation = <section {...paneProps} className="lbl-explanation tutorial-follow-pane" aria-label={tr({ zh: '公式、口诀与解释', en: 'Algorithm, cues and explanation' })}><ReadingFit pane>
      {basementLesson && observingBasement ? <p className="lbl-lead" role="status">{tr({ zh: '白棱在地下室', en: 'The white edge is in the basement' })}</p>
        : <SegmentedInstructions onHeadlights={onSelectLesson ? () => onSelectLesson('case-0') : undefined} onMiddleRight={onSelectLesson ? () => onSelectLesson('case-0') : undefined} onWhiteRight={onSelectLesson ? () => onSelectLesson('case-0') : undefined} step={instructionStep} alg={example.alg} playbackStep={move} finalMoveSettled={finalMoveSettled}
        selectedStepStart={selectedStepStart}
        onLine={onSelectLesson ? () => onSelectLesson('case-0') : undefined}
        onFish={onSelectLesson ? () => onSelectLesson(chapter.examples.indexOf(example) === 2 ? 'sune-learning-0' : 'sune-learning-1') : undefined}
        exampleIndex={lesson.id === 'white-edge' ? 1 : chapter.examples.indexOf(lesson.example!)} instruction={tr(lesson.id !== 'white-edge' && ['corners', 'cross'].includes(chapter.id) ? chapter.paragraphs[0] ?? example.hint : example.hint)}
        onStepClick={moveCount => {
          interacted.current = true;
          resumeFollowing();
          setSelectedStepStart(moveCount);
          syncPlayerToMoveCount(player.current?.getPlayer(), moveCount);
        }}
        onMoveClick={index => {
          interacted.current = true;
          setSelectedStepStart(null);
          resumeFollowing();
          if (move === moveCount && index === finalMove && !player.current?.isUserMovePending?.()) {
            setFinalMoveSettled(false);
            setMoveReplay(value => value + 1);
          }
          player.current?.playMove?.(index);
        }} />}
      {inlineAction}
      {!fishLesson && lesson.paragraphs?.map((text, index) => <p key={index}>{tr(text)}</p>)}
      {!['structure', 'corners', 'cross', 'middle', 'corner-position'].includes(chapter.id) && !lesson.paragraphs && chapter.paragraphs.map((text, index) => text.zh !== example.hint.zh && <p key={index}>{tr(text)}</p>)}
    </ReadingFit></section>;
    return <div data-tutorial-layout="B" className={`lbl-content lbl-content-example${stackTrigger ? ' lbl-content-trigger' : ''}${cornerEjection ? ' lbl-content-corner-ejection' : ''}${middleEjection || middleAlignment ? ' lbl-content-middle-ejection' : ''}`}>
      <section {...playbackProps} className="lbl-demonstration" aria-label={tr({ zh: '魔方演示', en: 'Cube demonstration' })}
        onInputCapture={event => {
          if (event.target instanceof Element && event.target.closest('.playback-bar-scrub')) {
            setSelectedStepStart(null);
            resumeFollowing();
          }
        }}>
        {<LessonPlayer player={player} interacted={interacted} puzzle="3x3" engine="sim" set={lesson.id === 'white-edge' ? '' : lesson.mask ?? LESSON_STICKERING[chapter.id] ?? ''}
          onBasementObservation={basementLesson ? setObservingBasement : undefined}
          middleAlignment={false}
          pauseAfterObservation={chapter.id === 'edge-position' && ['case-0', 'case-1', 'case-2'].includes(lesson.id)}
          showCornerResult={cornerEjection && finalMoveSettled}
          showMiddleResult={middleEjection && finalMoveSettled}
          initialLeftView={initialLeftView}
          stickeringAtStep={lesson.id === 'white-edge' ? whiteEdgeStickering : chapter.id === 'cross' ? crossStickering : undefined}
          yellowCase={chapter.id === 'yellow-face' ? chapter.examples.indexOf(example) : undefined}
          fishLeft={chapter.id === 'sune-learning' ? lesson.id.endsWith('-0') : undefined}
          outlinedStickers={chapter.id === 'daisy' ? [['D5'], ['D3'], ['D5'], ['D5'], ['D5'], ['D5']][chapter.examples.indexOf(example)] : undefined}
          highlightDaisyAlignment={chapter.id === 'cross'}
          daisyAlignmentFace={example.alg.split(/\s+/)[move] === 'R2' ? 'R' : 'F'}
          showHands={triggerHandsDemo}
          hiddenStickers={middleHiddenStickers ?? (chapter.id === 'yellow-face' && lesson.id === 'case-3' ? ['U8'] : undefined)}
          additionalStickering={fishLesson || chapter.id.startsWith('yellow-') || chapter.id.endsWith('-position') ? 'F2L' : hostChapterId === 'corners' ? 'centers-only' : undefined}
          alg={example.alg} setup={example.setup} startSolved={example.startSolved} orientation="z2" sceneRot={sceneRot} stepMarkers={stepMarkers}
          fillPane onStepChange={step => {
            setSelectedStepStart(start => start === step ? start : null);
            setFinalMoveSettled(false);
            setMove(step);
          }} />}
      </section>
      {hasLessonHelp ? <div className="lbl-explanation lbl-explanation-with-help">
        <div className="lbl-lesson-help-actions">
          {termsButton}
          {basementLesson && <button type="button" className="btn-secondary course-question-heading-action" aria-haspopup="dialog"
            onClick={() => openLessonHelp('basement')}><span>{basementHelpLabel}</span></button>}
          {!fishLesson && shortAlgButton}
          {(hasRecognitionVideo || headlightsCase) && <InteractiveQuestionHelpButton video onClick={() => openLessonHelp('video')}>
            {headlightsCase ? jHelpLabel : recognitionVideoTitle}
          </InteractiveQuestionHelpButton>}
          {fishLesson && shortAlgButton}
        </div>
        {explanation}
      </div> : explanation}
      {helpDialog}
    </div>;
  }
  if (lesson.kind === 'complete') return <div className="lbl-complete">
    <CompleteDemo stage={chapter.id as CompleteDemoStage} onCaseCueChange={ignoreCaseCue} />
  </div>;
  if (lesson.kind === 'overview' && chapter.id === 'cross') return <CrossOverview />;
  const goal = LBL_STAGE_GOALS[chapter.id];
  const previous = LBL_STEPS[Math.max(0, LBL_STEPS.findIndex(item => item.id === chapter.id) - 1)];
  const content = <div className="lbl-content lbl-content-reading" data-tutorial-layout="E">
    <section className="lbl-explanation" aria-label={tr({ zh: '教学说明', en: 'Instructions' })}><ReadingFit pane>
      {lesson.kind === 'overview' && (chapter.id === 'structure' ? <IntroLesson /> : <>
        <div className="lbl-stage-overview">
          <figure><StageImage stage={previous.id} size={280} /></figure>
          <span className="lbl-stage-arrow" aria-hidden="true">⇒</span>
          <figure><StageImage stage={chapter.id} size={280} /></figure>
        </div>
        {chapter.id === 'daisy' ? <DaisySummary /> : <p className="lbl-lead">{tr(goal.summary ?? chapter.goal)}</p>}
        {LBL_LEARNING_FOCUS[chapter.id] && <p>{tr(LBL_LEARNING_FOCUS[chapter.id])}</p>}
      </>)}
      {inlineAction}
    </ReadingFit></section>
  </div>;
  return <ReadingFit>{content}</ReadingFit>;
}
