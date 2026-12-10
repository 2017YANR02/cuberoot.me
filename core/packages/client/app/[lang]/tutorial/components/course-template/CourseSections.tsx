'use client';

import { createContext, useContext, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { ArrowRight } from '@app-foundation/icons/lucide';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { fadeStickerGrayAmount } from '@/components/AlgPlayer/cubelet-case-transition';
import type { PreviewSetupCut } from '@/components/AlgPlayer/player-setup';
import { dimStickerColors } from '@/components/AlgPlayer/sticker-hint-fade';
import { renderFtoEifSvg } from '@/lib/fto-eif-image';
import { VisualCube } from '@/components/VisualCube';
import { T, tr } from '@/i18n/tr';
import { CUBE_COLOR_LETTER_FOR_FACE, CUBE_COLOR_NAMES, CUBE_FILL } from '@/lib/cube-colors';
import { CUBE_FRAMING_EDGE, LessonPane } from '../InteractiveTutorial';
import SharedCourseOverview from '../CourseOverview';
import TutorialCubeCallout from '../TutorialCubeCallout';
import useTeachingFollow from '../useTeachingFollow';
import { algOf, type Demo, type Phase, type PieceFocus, type StickerPaint, type Text } from './lesson';
import { createPieceFocus, paintOverrides } from './piece-focus';
import './course-template.css';

const cubePuzzles = { 2: '2x2', 3: '3x3', 4: '4x4', 5: '5x5', 6: '6x6', 7: '7x7' } as const;
type CourseCubeOrder = keyof typeof cubePuzzles;
type NxNCourseCube = ReturnType<typeof createPieceFocus> & {
  order: CourseCubeOrder;
  scheme: string;
  orientation: string;
};
const CourseCubeContext = createContext<NxNCourseCube | 'fto' | null>(null);

export function CourseCubeProvider({ order, scheme, orientation, children }: {
  order: CourseCubeOrder | null;
  scheme: string;
  orientation: string;
  children: ReactNode;
}) {
  const config = useMemo(() => order === null ? 'fto' : ({ order, scheme, orientation, ...createPieceFocus(order, scheme) }), [order, scheme, orientation]);
  return <CourseCubeContext.Provider value={config}>{children}</CourseCubeContext.Provider>;
}

function useCourseCube() {
  const config = useContext(CourseCubeContext);
  if (!config || config === 'fto') throw new Error('CourseCubeProvider is required for cube demonstrations');
  return config;
}

const narrationFadeMs = 420;
const moveDurationMs = 720;
const calloutReadingMs = 4500;
const stageTitleMs = 1300;
const calloutFadeMs = 280;
const centerSwapMs = 2 * narrationFadeMs;

function stageColorName([firstFace, secondFace]: NonNullable<NonNullable<Phase['stageTitle']>['colors']>): Text {
  const first = CUBE_COLOR_NAMES[firstFace];
  const second = CUBE_COLOR_NAMES[secondFace];
  return { zh: first.zh + second.zh, en: first.en + '–' + second.en };
}

function useSettledOverlay(player: RefObject<AlgPlayerHandle | null>, waitForTurn: boolean) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!waitForTurn) return;
    const handle = player.current;
    const reveal = () => {
      if (!handle?.isUserMovePending?.(false)) setSettled(true);
    };
    let frame = requestAnimationFrame(reveal);
    const unsubscribe = handle?.subscribeSettledCube?.(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(reveal);
    });
    return () => {
      unsubscribe?.();
      cancelAnimationFrame(frame);
    };
  }, [player, waitForTurn]);
  return !waitForTurn || settled;
}

function PlaybackStageTitle({ label, colors, player }: NonNullable<Phase['stageTitle']> & {
  player: RefObject<AlgPlayerHandle | null>;
}) {
  const visible = useSettledOverlay(player, true);
  if (!visible) return null;
  if (!colors) return <div className="four-reduction-stage-title" role="status">
    <T {...label} />
  </div>;

  return <div className="four-reduction-stage-title" role="status"
    style={{ '--stage-title-color': CUBE_FILL[colors[1]] } as CSSProperties}>
    <span className="four-reduction-stage-swatches" aria-hidden="true">
      {colors.map(face => <span key={face} style={{ backgroundColor: CUBE_FILL[face] }} />)}
    </span>
    <span><T zh={label.zh + '：'} en={label.en + ': '} /><strong><T {...stageColorName(colors)} /></strong></span>
  </div>;
}

export function FtoDiagram({ setup, alt, size }: { setup: string; alt: string; size: number }) {
  return <div role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}
    style={{ width: size, maxWidth: '100%' }} dangerouslySetInnerHTML={{ __html: renderFtoEifSvg(setup) }} />;
}

type FtoSnapshot = Pick<Demo, 'setup' | 'sceneRot' | 'ftoFocusStickers'>;

export function FtoStatePreview({ snapshot }: { snapshot: FtoSnapshot }) {
  return <div className="course-fto-state-preview">
    <AlgPlayer puzzle="fto" set="" setup={snapshot.setup} startSolved={!snapshot.setup} alg=""
      sceneRot={snapshot.sceneRot} ftoFocusStickers={snapshot.ftoFocusStickers} fillPane controlMode="none" />
  </div>;
}

function Diagram(props: Parameters<typeof NxNDiagram>[0]) {
  const puzzle = useContext(CourseCubeContext);
  if (puzzle === 'fto') return <FtoDiagram setup={props.setup} alt={tr(props.alt)} size={props.size} />;
  return <NxNDiagram {...props} />;
}

function NxNDiagram({ alt, size, setup, focus, stickerPaint }: { alt: Text; size: number; setup: string; focus: PieceFocus; stickerPaint?: StickerPaint }) {
  const { order, scheme, lessonStickerColors } = useCourseCube();
  const stickerColors = useMemo(() => lessonStickerColors(setup, focus, stickerPaint), [lessonStickerColors, setup, focus, stickerPaint]);
  return <VisualCube puzzleSize={order} view="iso" scheme={scheme} size={size} setup={setup}
    stickerColors={stickerColors} local alt={tr(alt)} />;
}

export function Observation({ title, note, setup, focus, stickerPaint }: { title: Text; note: Text; setup: string; focus: PieceFocus; stickerPaint?: StickerPaint }) {
  return <section className="course-stage four-reduction-observation-stage" data-course-stage data-tutorial-layout="A">
    <figure className="four-reduction-observation">
      <Diagram alt={title} size={440} setup={setup} focus={focus} stickerPaint={stickerPaint} />
      <figcaption className="course-copy">
        <h2><T {...title} /></h2>
        <p><T {...note} /></p>
      </figcaption>
    </figure>
  </section>;
}

function OverviewState({ snapshot, label }: { snapshot: FtoSnapshot & Pick<Demo, 'focus'>; label: Text }) {
  if (useContext(CourseCubeContext) !== 'fto') {
    return <Diagram setup={snapshot.setup} focus={snapshot.focus} size={256} alt={label} />;
  }
  return <figure className="course-fto-overview-state" aria-label={tr(label)}>
    <FtoStatePreview snapshot={snapshot} />
    <figcaption><T {...label} /></figcaption>
  </figure>;
}

export function chapterOverview({ title, note, before, after }: {
  title: Text;
  note: Text;
  before: FtoSnapshot & Pick<Demo, 'focus'>;
  after: FtoSnapshot & Pick<Demo, 'focus'>;
}) {
  return {
    id: 'overview',
    title: { zh: '概览', en: 'Overview' },
    index: () => <div className="four-reduction-reading four-reduction-chapter-overview">
      <h2><T {...title} /></h2>
      <div className="four-reduction-chapter-states">
        <div className="four-reduction-overview-cube">
          <OverviewState snapshot={before} label={{ zh: '起始状态', en: 'Starting state' }} />
        </div>
        <ArrowRight aria-hidden="true" size={24} />
        <div className="four-reduction-overview-cube">
          <OverviewState snapshot={after} label={{ zh: '目标状态', en: 'Goal state' }} />
        </div>
      </div>
      <p><T {...note} /></p>
    </div>,
  };
}

type PlaybackCalloutProps = {
  player: RefObject<AlgPlayerHandle | null>;
  paneRef: RefObject<HTMLDivElement | null>;
};
type Callout = NonNullable<Phase['callout']>;

function PlaybackCallout({ callout, exiting, player, paneRef }: PlaybackCalloutProps & {
  callout: Callout;
  exiting: boolean;
}) {
  const visible = useSettledOverlay(player, callout.afterTurn === true);
  return visible ? <TutorialCubeCallout paneRef={paneRef} player={player} followRotation={false} preferBelowForLowerTarget keepInsideCanvas
    targetStickers={callout.targetStickers} fixedPosition={callout.position} className="four-reduction-playback-callout"
    style={{ '--playback-callout-fade': `${calloutFadeMs}ms` } as CSSProperties}
    data-exiting={exiting || undefined} aria-hidden={exiting || undefined} role="status">
    <T {...callout.message} />
  </TutorialCubeCallout> : null;
}

function PlaybackCallouts({ callout, calloutKey, ...props }: PlaybackCalloutProps & {
  callout: Callout | undefined;
  calloutKey: string;
}) {
  const [current, setCurrent] = useState({ callout, key: calloutKey });
  const [outgoing, setOutgoing] = useState<typeof current | null>(null);
  if (current.callout !== callout || current.key !== calloutKey) {
    setOutgoing(current.callout ? current : null);
    setCurrent({ callout, key: calloutKey });
  }
  useEffect(() => {
    if (!outgoing) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setOutgoing(null), reduced ? 0 : calloutFadeMs);
    return () => window.clearTimeout(timer);
  }, [outgoing]);
  return <>
    {outgoing?.callout && <PlaybackCallout key={outgoing.key} callout={outgoing.callout} exiting {...props} />}
    {current.callout && <PlaybackCallout key={current.key} callout={current.callout} exiting={false} {...props} />}
  </>;
}

export function groupPhaseMoves(notation: Phase['moves'], start: number) {
  const grouped = typeof notation !== 'string';
  let end = start;
  const groups = (grouped ? notation : [notation]).map(group => {
    const moves = group.split(' ').filter(Boolean);
    const start = end;
    end += moves.length;
    return { moves, start };
  });
  return { grouped, groups, end };
}

export function MoveGroups({ grouped, groups, renderMove }: Pick<ReturnType<typeof groupPhaseMoves>, 'grouped' | 'groups'> & {
  renderMove: (move: string, index: number) => ReactNode;
}) {
  return <div className="four-reduction-moves">
    {groups.map(({ moves, start }, groupIndex) => {
      const tokens = moves.map((move, index) => renderMove(move, start + index));
      return grouped ? <span className="four-reduction-move-group" key={groupIndex}>
        <code aria-hidden="true">(</code>{tokens}<code aria-hidden="true">)</code>
      </span> : tokens;
    })}
  </div>;
}

export function SceneAlg({ moves }: Pick<Phase, 'moves'>) {
  const notation = groupPhaseMoves(moves, 0);
  if (!notation.end) return null;
  return <MoveGroups {...notation} renderMove={(move, index) =>
    <span className="four-reduction-button" key={index}><code>{move}</code></span>} />;
}

export function Playback({ demo, captionMode = 'steps', showPhaseMarkers = false }: {
  demo: Demo;
  captionMode?: 'steps' | 'narration';
  showPhaseMarkers?: boolean;
}) {
  const { order, orientation, lessonStickering, focusedStickers } = useCourseCube();
  const [position, setPosition] = useState(0);
  const [inspectionStep, setInspectionStep] = useState<number | null>(null);
  const [showStageTitle, setShowStageTitle] = useState(false);
  const [stageReveal, setStageReveal] = useState<{ step: number; gray: number } | null>(null);
  const [centerSwap, setCenterSwap] = useState<{ step: number; progress: number } | null>(null);
  const [calloutIndex, setCalloutIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const player = useRef<AlgPlayerHandle>(null);
  const cubeColumn = useRef<HTMLDivElement>(null);
  const previousView = useRef<{ step: number; rotation: Demo['sceneRot'] } | null>(null);
  const { phases, setupCuts, markers, pauseSteps, titledStages, stageTitleSteps, fadeInStickeringSteps, stickeringAtStep } = useMemo(() => {
    const defaultStickering = lessonStickering(demo.setup, demo.focus)();
    const setupCuts: PreviewSetupCut[] = [];
    const masks: { step: number; stickering: ReturnType<ReturnType<typeof lessonStickering>> }[] = [];
    let setup = demo.setup;
    let paint = demo.stickerPaint;
    let step = 0;
    const phases = demo.phases.map(({ moves: notation, ...phase }, index) => {
      paint = phase.stickerPaint ?? (phase.setup === undefined ? paint : undefined);
      if (phase.setup !== undefined) {
        setupCuts.push({ beforeMove: step - setupCuts.length, setup: phase.setup });
        setup = phase.setup;
        step++;
      }
      if (phase.focus) masks.push({ step, stickering: lessonStickering(setup, phase.focus)() });
      const start = step;
      const { grouped, groups, end } = groupPhaseMoves(notation, start);
      step = end;
      const nextPhase = demo.phases[index + 1];
      // A setup cut already advances past an observation. A final observation can use the last move's endpoint.
      if (step === start && (nextPhase ? nextPhase.setup === undefined : step === 0)) {
        setupCuts.push({ beforeMove: step - setupCuts.length });
        step++;
      }
      const beforeTurnCallouts = phase.beforeTurnCallouts?.map(cue => 'targetPieceSlots' in cue
        ? { ...cue, targetStickers: [...focusedStickers(setup, { at: cue.targetPieceSlots })] }
        : cue);
      setup += ' ' + algOf(notation);
      return { ...phase, paint, beforeTurnCallouts, grouped, groups, start, end: Math.max(step, start + 1) };
    });
    const markers = phases.slice(1)
      .filter(phase => showPhaseMarkers || captionMode !== 'narration' || phase.stageTitle || phase.setup !== undefined)
      .map(phase => phase.start);
    const pauseSteps = setupCuts.length || (captionMode === 'narration' && phases.length > 1)
      ? phases.flatMap(phase => phase.setup === undefined ? [phase.start] : [phase.start - 1, phase.start])
      : phases.filter(phase => phase.stageTitle || phase.callout || phase.beforeTurnCallouts?.length).map(phase => phase.start);
    const titledStages = phases.flatMap(phase => phase.stageTitle ? [{ ...phase, stageTitle: phase.stageTitle }] : []);
    return {
      phases, setupCuts, markers, pauseSteps,
      titledStages, stageTitleSteps: titledStages.map(phase => phase.start),
      fadeInStickeringSteps: phases.filter(phase => phase.focus && phase.revealFocus).map(phase => phase.start),
      stickeringAtStep: (position: number) => masks.findLast(mask => mask.step <= position)?.stickering ?? defaultStickering,
    };
  }, [demo, captionMode, showPhaseMarkers, lessonStickering, focusedStickers]);
  const hasCuts = setupCuts.length > 0;
  const setupCutFadeStickers = useMemo(() => demo.setupCutFadeFocus
    ? focusedStickers(demo.setup, demo.setupCutFadeFocus) : undefined, [demo.setup, demo.setupCutFadeFocus, focusedStickers]);
  const { paneProps, playbackProps, resume } = useTeachingFollow(position, demo.title.en);
  const active = phases.findLast(phase => phase.start <= position) ?? phases[0];
  const cameraPhase = phases.findLast(phase => (phase.end <= position && phase.sceneRotAfterTurn)
    || (phase.start <= position && phase.sceneRotBeforeTurn));
  const shotRotation = cameraPhase
    ? (cameraPhase.end <= position ? cameraPhase.sceneRotAfterTurn : undefined) ?? cameraPhase.sceneRotBeforeTurn ?? demo.sceneRot
    : demo.sceneRot;
  const openingRotation = phases[0].inspection?.from ?? phases[0].sceneRotBeforeTurn ?? demo.sceneRot;
  const isInspecting = inspectionStep === position && active.inspection !== undefined;
  const inspection = isInspecting || position === 0 ? active.inspection : undefined;
  const titleAtBoundary = position === active.start && active.stageTitle?.showOnCube !== false ? active.stageTitle : undefined;
  const stageStickers = useMemo(() => {
    const colors = titleAtBoundary?.colors;
    const centers = titleAtBoundary?.revealCenters;
    if (!colors && !centers) return undefined;
    const wings = colors?.map(face => CUBE_COLOR_LETTER_FOR_FACE[face].toLowerCase()).join('');
    return [...focusedStickers('', { centers, wings: wings ? [wings] : undefined })];
  }, [titleAtBoundary, focusedStickers]);
  const stageTitle = (inspectionStep === position ? showStageTitle : stageReveal?.step !== position)
    ? titleAtBoundary : undefined;
  const stageGray = stageReveal?.step === position ? stageReveal.gray : 1;
  const centerPreview = position === active.start ? active.centerPreview : undefined;
  const centerPreviewStickers = useMemo(() => centerPreview ? {
    from: [...focusedStickers('', { centers: [centerPreview.from] })],
    to: [...focusedStickers('', { centers: [centerPreview.to] })],
  } : undefined, [centerPreview, focusedStickers]);
  const swapProgress = centerSwap?.step === position ? centerSwap.progress : 0;
  const stickerColorOverrides = useMemo(() => {
    const paint = paintOverrides(active.paint);
    if (centerPreviewStickers) {
      return {
        ...paint,
        ...dimStickerColors(centerPreviewStickers.from, orientation, Math.max(stageGray, Math.min(1, swapProgress * 2)), paint),
        ...dimStickerColors(centerPreviewStickers.to, orientation, Math.min(1, (1 - swapProgress) * 2), paint),
      };
    }
    return stageStickers && stageGray > 0 ? { ...paint, ...dimStickerColors(stageStickers, orientation, stageGray, paint) } : paint;
  }, [centerPreviewStickers, stageStickers, stageGray, swapProgress, orientation, active.paint]);
  const defaultStageCallouts = useMemo(() => titleAtBoundary?.colors && stageStickers
    ? [{ message: active.title, targetStickers: stageStickers }] : undefined, [active.title, stageStickers, titleAtBoundary]);
  const beforeTurnCallouts = position === active.start ? active.beforeTurnCallouts ?? defaultStageCallouts : undefined;
  const hasCallout = !!(beforeTurnCallouts?.length || active.callout);
  const beforeTurnCallout = centerPreview && swapProgress === 1 ? centerPreview.result : beforeTurnCallouts?.[calloutIndex];
  const canShowCallout = !titleAtBoundary || (inspectionStep === position && !showStageTitle);
  const callout = canShowCallout && (!hasCuts || position < active.end) ? beforeTurnCallout ?? active.callout : undefined;
  const hasObservation = phases.some(phase => phase.inspection || phase.stageTitle || phase.beforeTurnCallouts?.length);
  const onObservationPause = useCallback((step: number | null) => {
    setInspectionStep(step);
    setShowStageTitle(step !== null);
    if (step !== null) {
      setStageReveal(null);
      setCenterSwap(null);
      setCalloutIndex(0);
    }
  }, []);
  const onStepChange = useCallback((step: number) => {
    setPosition(step);
    setStageReveal(reveal => reveal?.step === step ? reveal : null);
    setCenterSwap(swap => swap?.step === step ? swap : null);
    setCalloutIndex(0);
  }, []);
  const pauseDuration = useCallback((step: number) => {
    const phase = phases.find(phase => phase.start === step);
    const count = phase?.beforeTurnCallouts?.length ?? (phase?.stageTitle?.colors || phase?.callout ? 1 : 0);
    const observationMs = count * calloutReadingMs || (captionMode === 'narration' ? 1650 : 1250);
    return observationMs + (phase?.stageTitle && phase.stageTitle.showOnCube !== false ? stageTitleMs : 0)
      + (phase?.centerPreview ? centerSwapMs + calloutReadingMs : 0);
  }, [phases, captionMode]);
  useEffect(() => {
    if (inspectionStep !== position) return;
    const titleMs = titleAtBoundary ? stageTitleMs : 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = (beforeTurnCallouts ?? []).slice(1).map((_, index) =>
      window.setTimeout(() => setCalloutIndex(index + 1), titleMs + (index + 1) * calloutReadingMs));
    const controller = new AbortController();
    if (centerPreview && beforeTurnCallouts?.length) {
      const count = beforeTurnCallouts.length;
      timers.push(window.setTimeout(() => {
        setCalloutIndex(count);
        const showSwap = (progress: number) => setCenterSwap({ step: position, progress });
        if (reducedMotion) showSwap(1);
        else void fadeStickerGrayAmount(showSwap, 0, 1, controller.signal, centerSwapMs);
      }, titleMs + count * calloutReadingMs));
    }
    if (titleMs) timers.push(window.setTimeout(() => {
      setShowStageTitle(false);
      if (reducedMotion) {
        setStageReveal({ step: position, gray: 0 });
        return;
      }
      void fadeStickerGrayAmount(gray => setStageReveal({ step: position, gray }), 1, 0, controller.signal, narrationFadeMs);
    }, titleMs));
    return () => {
      controller.abort();
      timers.forEach(timer => window.clearTimeout(timer));
    };
  }, [beforeTurnCallouts, centerPreview, inspectionStep, position, titleAtBoundary]);
  useLayoutEffect(() => {
    if (!ready || !shotRotation) return;
    const to = !isInspecting && inspection ? inspection.from : shotRotation;
    const previous = previousView.current;
    previousView.current = { step: position, rotation: previous?.rotation };
    const handle = player.current;
    const showView = (rotation: NonNullable<Demo['sceneRot']>) => {
      previousView.current = { step: position, rotation };
      handle?.setSceneRotation?.(rotation);
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const turning = previous && previous.rotation !== to && Math.abs(previous.step - position) === 1
      && handle?.isUserMovePending?.(false);
    const inspectionView = isInspecting ? inspection?.from : undefined;
    const from = inspectionView ?? (turning && !reducedMotion ? previous.rotation : undefined);
    if (!from) {
      if (previous?.rotation !== to) showView(to);
      return;
    }

    const approachView = inspectionView && !reducedMotion && previous?.rotation !== inspectionView
      ? previous?.rotation : undefined;
    const approachMs = approachView ? (hasCallout ? 520 : 360) : 0;
    const turnMs = reducedMotion ? 1 : hasCallout ? 1000 : isInspecting ? 660 : moveDurationMs;
    const observationMs = beforeTurnCallouts?.length
      ? (titleAtBoundary ? stageTitleMs : 0) + calloutReadingMs - (beforeTurnCallouts.length === 1 ? turnMs : 0)
      : approachMs + (hasCallout ? 800 : 430);
    const holdMs = isInspecting ? observationMs : 0;
    const interpolate = (start: typeof from, end: typeof to, fraction: number) => {
      const eased = fraction * fraction * (3 - 2 * fraction);
      return {
        x: start.x + (end.x - start.x) * eased,
        y: start.y + (end.y - start.y) * eased,
        z: start.z + (end.z - start.z) * eased,
      };
    };
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = now - started;
      const fraction = Math.max(0, Math.min(1, (elapsed - holdMs) / turnMs));
      showView(approachView && elapsed < approachMs
        ? interpolate(approachView, from, elapsed / approachMs)
        : fraction === 1 ? to : interpolate(from, to, fraction));
      if (fraction < 1) frame = requestAnimationFrame(tick);
    };
    tick(started);
    return () => cancelAnimationFrame(frame);
  }, [ready, position, inspection, isInspecting, shotRotation, hasCallout, beforeTurnCallouts, titleAtBoundary]);
  const narrated = captionMode === 'narration';
  const groupedNarration = narrated && titledStages.length > 0;
  const activeStage = titledStages.findLast(stage => stage.start <= position);
  const narration = inspection?.note ?? active.note;
  const playMove = (move: number) => {
    resume();
    player.current?.playMove?.(move);
  };
  const seekToStage = (step: number) => {
    resume();
    player.current?.seekStep?.(step);
    setStageReveal(null);
    setCenterSwap(null);
  };

  const moveButton = (move: string, index: number) =>
    <button className="four-reduction-button" key={index} type="button" disabled={!ready}
      data-active={position === index + 1 || undefined} onClick={() => playMove(index)}
      aria-label={tr(hasCuts ? { zh: `播放动作 ${move}`, en: `Play move ${move}` }
        : { zh: `播放第 ${index + 1} 步 ${move}`, en: `Play move ${index + 1}, ${move}` })}>
      <code>{move}</code>
    </button>;

  return <LessonPane layout="B" cubeColumnRef={cubeColumn} captionProps={{ ...paneProps, className: 'four-reduction-caption' }} cube={
    <div className="course-cube" data-course-cube data-ready={ready} data-drag-enabled={ready} {...playbackProps}>
      <AlgPlayer ref={player} puzzle={cubePuzzles[order]}
        set="" orientation={orientation} sceneRot={openingRotation} fillPane autoPlay
        setup={demo.setup} startSolved={!demo.setup} alg={demo.phases.map(phase => algOf(phase.moves)).join(' ')}
        maxFramingEdge={CUBE_FRAMING_EDGE} stepMarkers={markers} moveDurationMs={moveDurationMs} stickeringAtStep={stickeringAtStep}
        setupCuts={hasCuts ? setupCuts : undefined} setupCutFadeMs={narrated ? narrationFadeMs : undefined}
        setupCutFadeStickers={setupCutFadeStickers}
        fadeInStickeringSteps={fadeInStickeringSteps.length ? fadeInStickeringSteps : undefined}
        pauseAfterSteps={pauseSteps.length ? pauseSteps : undefined}
        pauseAtStart={pauseSteps.length > 0} sectionPauseMs={pauseSteps.length ? pauseDuration : undefined}
        pauseAtPlaybackStartSteps={stageTitleSteps.length ? stageTitleSteps : undefined}
        onSectionPauseChange={hasObservation ? onObservationPause : undefined}
        stickerColorOverrides={stickerColorOverrides}
        highlightedStickers={callout && beforeTurnCallout === callout ? callout.targetStickers : undefined}
        stageOverlay={ready && <>
          {stageTitle && <PlaybackStageTitle key={active.start} {...stageTitle} player={player} />}
          <PlaybackCallouts callout={callout}
            calloutKey={`${active.start}:${callout === beforeTurnCallout ? calloutIndex : 'phase'}`}
            paneRef={cubeColumn} player={player} />
        </>}
        onStepChange={onStepChange} onReady={() => setReady(true)} />
    </div>
  }>
    <div className="course-copy four-reduction-phases">
      {!groupedNarration && <h2><T {...(narrated ? active.title : demo.title)} /></h2>}
      {groupedNarration ? <ol className="four-reduction-steps four-reduction-narration-stages" role="list">
        {titledStages.map(stage => {
          const current = activeStage?.start === stage.start;
          const { colors, label, summary } = stage.stageTitle;
          const colorName = colors && stageColorName(colors);
          return <li key={stage.start} aria-current={current ? 'step' : undefined} data-stage-summary={summary ? true : undefined}>
            <h2 className="four-reduction-stage-heading">
              <button type="button" className="four-reduction-button four-reduction-phase-jump"
                onClick={() => seekToStage(stage.start)} disabled={!ready}>
                <T {...(colorName ? { zh: label.zh + '：' + colorName.zh, en: label.en + ': ' + colorName.en } : label)} />
              </button>
            </h2>
            {(current ? active.showAlg : stage.showAlg) && <MoveGroups {...(current ? active : stage)} renderMove={moveButton} />}
            <p aria-live={current && !summary ? 'polite' : undefined} aria-atomic={current && !summary || undefined}
              data-course-narration={current || undefined}><T {...(summary ?? (current ? narration : stage.note))} /></p>
          </li>;
        })}
      </ol> : narrated ? <>
        {active.showAlg && <MoveGroups {...active} renderMove={moveButton} />}
        <p aria-live="polite" aria-atomic="true" data-course-narration>
          <T {...narration} />
        </p>
      </> : <>
        <p><T {...demo.intro} /></p>
        <ol className="four-reduction-steps" role="list">
        {phases.map(({ title, note, grouped, groups, start }) => <li key={start}
          aria-current={active.start === start ? 'step' : undefined}>
          {phases.length > 1 && !hasCuts && <button type="button" className="four-reduction-button four-reduction-phase-jump"
              onClick={() => playMove(start)} disabled={!ready}><T {...title} /></button>}
          <MoveGroups grouped={grouped} groups={groups} renderMove={moveButton} />
          <p><T {...note} /></p>
        </li>)}
        </ol>
      </>}
      {!narrated && demo.result && <p className="four-reduction-note"><T {...demo.result} /></p>}
    </div>
  </LessonPane>;
}

type OverviewItem = { id: string; setup: string; focus: PieceFocus; title: Text; note: Text };

export function CourseOverview({ heading, introduction, items, select, actions }: {
  heading: Text;
  introduction?: Text;
  items: readonly OverviewItem[];
  select: (id: string) => void;
  actions?: ReactNode;
}) {
  return <SharedCourseOverview heading={heading} introduction={introduction} select={select} actions={actions}
    items={items.map(({ id, setup, focus, note, title }) => ({
      id, note, title, diagram: <Diagram setup={setup} focus={focus} alt={title} size={192} />,
    }))} />;
}
