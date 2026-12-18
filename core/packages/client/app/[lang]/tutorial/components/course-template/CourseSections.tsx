'use client';

import { createContext, useContext, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import SettingsDialog from '@/components/SettingsDialog';
import { ArrowRight } from '@app-foundation/icons/lucide';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { fadeStickerGrayAmount } from '@/components/AlgPlayer/cubelet-case-transition';
import type { PreviewSetupCut } from '@/components/AlgPlayer/player-setup';
import { dimStickerColors } from '@/components/AlgPlayer/sticker-hint-fade';
import { renderFtoEifSvg } from '@/lib/fto-eif-image';
import { VisualCube } from '@/components/VisualCube';
import CourseExtras from './CourseExtras';
import { CalloutText } from './CalloutText';
import { T, tr, trFor, useLang } from '@/i18n/tr';
import { CUBE_COLOR_LETTER_FOR_FACE, CUBE_COLOR_NAMES, CUBE_FILL } from '@/lib/cube-colors';
import { SectionDialogLinks } from './SectionDialogs';
import { LessonPane } from '../InteractiveTutorial';
import SharedCourseOverview from '../CourseOverview';
import TutorialCubeCallout from '../TutorialCubeCallout';
import useTeachingFollow from '../useTeachingFollow';
import { algOf, calloutReadingMs, centerSwapMs, cueRange, narrationFadeMs, stageTitleMs, tutorialTurnMs, observationPausesAt, visibleTeachingCues, type Demo, type Phase, type PieceFocus, type StickerPaint, type TeachingCue, type Text } from './lesson';
import { buildStageTimeline, playbackCues, resolveCueTiming, sceneCallouts, type CueRange, type StageSegment } from './studio/studio-stage-timeline';
import type { PlaybackInterval } from '@/components/AlgPlayer/AlgSimPlayer';
import { paintOverrides } from './piece-focus';
import { diagramCubeConfig, type tutorialCubeConfig } from './tutorial-cube-config';
import { AllFaces } from '@cuberoot/visualcube';
import type { StageNavigation } from './IndependentPlayback';
import { galleryDemo, galleryGroups, singlePhaseDemo } from './studio/gallery-demo';
import { previewDemo, type ComparisonDiagram, type StudioSection } from './studio/studio-model';
import './course-template.css';

const cubePuzzles = { 2: '2x2', 3: '3x3', 4: '4x4', 5: '5x5', 6: '6x6', 7: '7x7' } as const;
const CourseCubeContext = createContext<ReturnType<typeof tutorialCubeConfig>['context'] | null>(null);
export const CourseCubeProvider = CourseCubeContext.Provider;

function useCourseCube() {
  const config = useContext(CourseCubeContext);
  if (!config || config === 'fto') throw new Error('CourseCubeProvider is required for cube demonstrations');
  return config;
}

const moveDurationMs = tutorialTurnMs;
const calloutFadeMs = 280;

export function stageColorName([firstFace, secondFace]: NonNullable<NonNullable<Phase['stageTitle']>['colors']>): Text {
  const first = CUBE_COLOR_NAMES[firstFace];
  const second = CUBE_COLOR_NAMES[secondFace];
  return { zh: first.zh + second.zh, en: first.en + '–' + second.en };
}

function useSettledPosition(player: RefObject<AlgPlayerHandle | null>, position: number, enabled: boolean) {
  const [settledPosition, setSettledPosition] = useState<number>();
  useEffect(() => {
    if (!enabled) return;
    const handle = player.current;
    const unsubscribe = handle?.subscribeSettledCube?.(pending => {
      if (!pending) setSettledPosition(position);
    });
    let frame = requestAnimationFrame(function checkTurn() {
      if (player.current?.isUserMovePending?.(false)) {
        frame = requestAnimationFrame(checkTurn);
      } else {
        setSettledPosition(position);
      }
    });
    return () => {
      unsubscribe?.();
      cancelAnimationFrame(frame);
    };
  }, [player, enabled, position]);
  return settledPosition;
}

function useSettledOverlay(player: RefObject<AlgPlayerHandle | null>, waitForTurn: boolean) {
  const settledPosition = useSettledPosition(player, 0, waitForTurn);
  return !waitForTurn || settledPosition === 0;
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

function ComparisonCube({ diagram, interactive }: { diagram: ComparisonDiagram; interactive: boolean }) {
  const { order, title, setup, focus, stickerPaint, opacity, hideUnselected } = diagram;
  const { markers, scheme } = diagramCubeConfig(order);
  const colors = useMemo(() => markers.lessonStickerColors(setup, focus, stickerPaint, hideUnselected),
    [markers, setup, focus, stickerPaint, hideUnselected]);
  const projection = useMemo(() => ({ cubeOpacity: opacity * 100, highlightHiddenFaces: AllFaces }), [opacity]);
  return <VisualCube puzzleSize={order} view={opacity < 1 ? 'trans' : 'iso'} scheme={scheme} setup={setup}
    stickerColors={colors} projection={projection} local interactive={interactive} enlargeable={interactive} size={256} alt={tr(title)} />;
}

export function GalleryPlayer({ diagram, sceneRot, language, initialAlternate = false }: {
  language?: keyof Text; initialAlternate?: boolean;
  diagram: ComparisonDiagram; sceneRot: Demo['sceneRot'];
}) {
  const locale = useLang();
  const [alternate, setAlternate] = useState(initialAlternate);
  const { order } = diagram;
  const supplement = diagram.explanation?.supplement;
  const demo = useMemo(() => galleryDemo(diagram, sceneRot, alternate, language), [diagram, sceneRot, alternate, language]);
  return <CourseCubeProvider value={diagramCubeConfig(order).context}>
    <Playback key={String(alternate)} demo={demo} captionMode="narration" captionAction={supplement &&
      <button type="button" className="course-supplement-button" onClick={() => setAlternate(!alternate)}>
        <VideoPlayIcon />{tr(alternate ? { zh: '返回原解法', en: 'Back to original' } : supplement.label, language ?? locale)}
      </button>} />
  </CourseCubeProvider>;
}

export function DiagramGallery({ section, language, introEditor, onEditCase }: { onEditCase?: (id: string) => void; section: StudioSection; language?: 'zh' | 'en'; introEditor?: ReactNode }) {
  const locale = useLang();
  const copy = (value: Text) => tr(value, language ?? locale);
  const [selected, setSelected] = useState<string>();
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const groups = galleryGroups(section);
  const intro = copy(section.demo.intro);
  const accent = section.introAccent && copy(section.introAccent);
  const start = accent ? intro.indexOf(accent) : -1;
  return <div className="course-gallery">
    <h2>{copy(section.demo.title)}</h2>
    {introEditor ?? (intro && <p>{accent && start >= 0
      ? <>{intro.slice(0, start)}<span style={{ color: 'var(--accent)' }}>{accent}</span>{intro.slice(start + accent.length)}</>
      : intro}</p>)}
    <SectionDialogLinks />
    {section.customContent && <CourseExtras section={section} step={0} language={language} editing={!!onEditCase} />}
    {groups.map(diagrams => {
      const heading = diagrams[0].groupStart;
      const cases = diagrams.filter(item => item.explanation);
      const index = cases.findIndex(item => item.id === selected);
      const current = cases[index];
      const title = heading?.title ?? section.demo.title;
      const counter = (i: number) => copy({ zh: '案例 ', en: 'Case ' }) + (i + 1) + ' / ' + cases.length;
      return <div key={diagrams[0].id} className={heading && 'course-gallery-group'}>
        {heading && <h3 data-tone={heading.tone}>
          {heading.tone !== 'neutral' && <span aria-hidden>{heading.tone === 'positive' ? '✓' : '×'}</span>}
          {copy(heading.title)}
        </h3>}
        <div className="course-gallery-grid" data-playable={cases.length === diagrams.length || undefined} data-pair={diagrams.length === 2 || diagrams.length === 4}>
          {diagrams.map(diagram => diagram.explanation ? <button type="button" key={diagram.id}
            className="course-gallery-case" aria-haspopup="dialog" data-selected={selected === diagram.id || undefined}
            aria-label={[copy(title), counter(cases.indexOf(diagram)), copy(diagram.title)].join(' ').trim()}
            onClick={event => {
              if (onEditCase) return onEditCase(diagram.id);
              setSelected(diagram.id);
              setPortal(event.currentTarget.ownerDocument.body);
            }}>
            <ComparisonCube diagram={diagram} interactive={false} />
            <span aria-hidden="true"><VideoPlayIcon /></span>
          </button> : <figure key={diagram.id}>
            <ComparisonCube diagram={diagram} interactive={section.interactiveDiagrams ?? false} />
            <figcaption><strong>{copy(diagram.title)}</strong><span>{copy(diagram.note)}</span></figcaption>
          </figure>)}
        </div>
        {portal && current && <SettingsDialog label={copy(title)} surface="solid" portalContainer={portal}
          panelClassName="course-supplement-dialog course-gallery-dialog" onClose={() => setPortal(null)}>
          <header aria-live="polite">{copy(title)} <span>{counter(index)}</span></header>
          <GalleryPlayer key={current.id} diagram={current}
            sceneRot={section.demo.sceneRot} />
          {cases.length > 1 && <footer>
            <button className="course-gallery-nav" type="button" disabled={!index} onClick={() => setSelected(cases[index - 1].id)}>
              <T zh="上一个案例" en="Previous case" />
            </button>
            <button className="course-gallery-nav" type="button" disabled={index === cases.length - 1} onClick={() => setSelected(cases[index + 1].id)}>
              <T zh="下一个案例" en="Next case" />
            </button>
          </footer>}
        </SettingsDialog>}
      </div>;
    })}
  </div>;
}

function Diagram(props: Parameters<typeof NxNDiagram>[0]) {
  const puzzle = useContext(CourseCubeContext);
  if (puzzle === 'fto') return <FtoDiagram setup={props.setup} alt={tr(props.alt)} size={props.size} />;
  return <NxNDiagram {...props} />;
}

function NxNDiagram({ alt, size, setup, focus, stickerPaint }: { alt: Text; size: number; setup: string; focus: PieceFocus; stickerPaint?: StickerPaint }) {
  const { order, scheme, lessonStickerColors, focusXray } = useCourseCube();
  const stickerColors = useMemo(() => lessonStickerColors(setup, focus, stickerPaint), [lessonStickerColors, setup, focus, stickerPaint]);
  return <VisualCube puzzleSize={order} view={focusXray ? 'trans' : 'iso'} scheme={scheme} size={size} setup={setup}
    stickerColors={stickerColors} local alt={tr(alt)} />;
}

export function Observation({ title, note, setup, focus, stickerPaint, children }: { children?: ReactNode; title: Text; note: Text; setup: string; focus: PieceFocus; stickerPaint?: StickerPaint }) {
  return <section className="course-stage four-reduction-observation-stage" data-course-stage data-tutorial-layout="A">
    <figure className="four-reduction-observation">
      <Diagram alt={title} size={440} setup={setup} focus={focus} stickerPaint={stickerPaint} />
      <figcaption className="course-copy">
        <h2><T {...title} /></h2>
        <p><T {...note} /></p>
        <SectionDialogLinks />
        {children}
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

export function chapterOverview({ title, note, before, after, extra }: {
  extra?: ReactNode;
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
      <SectionDialogLinks />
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
      {extra}
    </div>,
  };
}

type PlaybackCalloutProps = {
  player: RefObject<AlgPlayerHandle | null>;
  paneRef: RefObject<HTMLDivElement | null>;
};
type Callout = NonNullable<Phase['callout']>;

function PlaybackCallout({ callout, exiting, timed = false, player, paneRef }: PlaybackCalloutProps & {
  callout: Callout;
  exiting: boolean;
  timed?: boolean;
}) {
  const language = useLang();
  const visible = useSettledOverlay(player, callout.afterTurn === true);
  return visible ? <TutorialCubeCallout paneRef={paneRef} player={player} followRotation={false} preferBelowForLowerTarget keepInsideCanvas
    data-tone={callout.tone} followSticker={callout.followSticker} targetStickers={callout.targetStickers} fixedPosition={callout.position} className="four-reduction-playback-callout"
    style={{ '--playback-callout-fade': `${timed ? 0 : calloutFadeMs}ms` } as CSSProperties}
    data-exiting={exiting || undefined} aria-hidden={exiting || undefined} role="status">
    <CalloutText value={callout.message[language]} marks={callout.marks?.[language]} />
  </TutorialCubeCallout> : null;
}

function PlaybackCallouts({ callout, calloutKey, timed, ...props }: PlaybackCalloutProps & {
  callout: Callout | undefined;
  calloutKey: string;
  timed: boolean;
}) {
  const [current, setCurrent] = useState({ callout, key: calloutKey, timed });
  const [outgoing, setOutgoing] = useState<typeof current | null>(null);
  if (current.callout !== callout || current.key !== calloutKey || current.timed !== timed) {
    setOutgoing(current.callout && !current.timed && !timed ? current : null);
    setCurrent({ callout, key: calloutKey, timed });
  }
  useEffect(() => {
    if (!outgoing) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setOutgoing(null), reduced ? 0 : calloutFadeMs);
    return () => window.clearTimeout(timer);
  }, [outgoing]);
  return <>
    {outgoing?.callout && <PlaybackCallout key={outgoing.key} callout={outgoing.callout} exiting {...props} />}
    {current.callout && <PlaybackCallout key={current.key} callout={current.callout} timed={current.timed} exiting={false} {...props} />}
  </>;
}

type ScheduledOverlay = CueRange & { key: string; callout?: Callout; stickers?: readonly string[] };

function scheduledOverlays(
  demo: Demo,
  phases: readonly { id?: string; start: number }[],
  focusedStickers: ReturnType<typeof useCourseCube>['focusedStickers'],
) {
  const source = demo.previewSource?.phases ?? demo.phases;
  const segmentsByStep = new Map<string, StageSegment>();
  const overlays: ScheduledOverlay[] = [];
  const identified = source.flatMap(phase => phase.id ? [{ ...phase, id: phase.id }] : []);
  if (!identified.some(phase => phase.teachingCues?.some(cue => cue.timing) || sceneCallouts(phase).some(entry => entry.cue.timing))) {
    return { overlays, segmentsByStep, openingSteps: [] };
  }

  const timeline = buildStageTimeline(identified);
  const byId = new Map(phases.map(phase => [phase.id, phase.start]));
  const openingSteps: number[] = [];
  for (const part of timeline.segments) {
    const start = byId.get(part.sceneId);
    if (start === undefined || part.kind === 'scene') continue;
    const step = start + part.localStep + (part.kind === 'move' ? 1 : 0);
    segmentsByStep.set(`${part.kind}:${step}`, part);
    if (part.kind === 'opening') openingSteps.push(step);
  }
  if (!segmentsByStep.size) return { overlays, segmentsByStep, openingSteps };
  let setup = demo.previewSource?.setup ?? demo.setup;
  for (const phase of identified) {
    setup = phase.setup ?? setup;
    for (const cue of phase.teachingCues ?? []) {
      const range = cue.timing && resolveCueTiming(timeline.segments, cue.timing);
      if (range) overlays.push(cue.kind === 'callout'
        ? { ...range, key: `${phase.id}:cue:${cue.id}`, callout: cue }
        : { ...range, key: `${phase.id}:cue:${cue.id}`, stickers: cue.targetStickers });
    }
    for (const { cue, key } of sceneCallouts(phase)) {
      const range = cue.timing && resolveCueTiming(timeline.segments, cue.timing);
      if (!range) continue;
      const targetStickers = 'targetPieceSlots' in cue
        ? [...focusedStickers(setup, { at: cue.targetPieceSlots })] : cue.targetStickers;
      overlays.push({ ...range, key: `${phase.id}:callout:${key}`, callout: { ...cue, targetStickers, afterTurn: undefined } });
    }
    setup += ' ' + algOf(phase.moves);
  }
  return { overlays: playbackCues(overlays, segmentsByStep.values()), segmentsByStep, openingSteps };
}

function useScheduledOverlays(
  { overlays, segmentsByStep }: ReturnType<typeof scheduledOverlays>,
  interval: PlaybackInterval | null, position: number,
) {
  const [clock, setClock] = useState<{ interval: PlaybackInterval; time: number }>();
  const part = interval && (segmentsByStep.get(`${interval.kind}:${interval.step}`)
    ?? (interval.kind === 'opening' ? segmentsByStep.get(`pause:${interval.step}`) : undefined));
  useEffect(() => {
    if (!part || !interval) return;
    const { start, end } = part;
    const initialMs = performance.now() - interval.startedAt;
    const timeAt = (ms: number) => start + (end - start) * Math.max(0, Math.min(1, ms / interval.durationMs));
    setClock({ interval, time: timeAt(initialMs) });
    const times = [...new Set(overlays.flatMap(cue => [cue.start, cue.end]))];
    const timers = times.filter(time => start < time && time <= end).map(time => {
      const ms = (time - start) / (end - start) * interval.durationMs;
      return ms > initialMs ? window.setTimeout(() => setClock({ interval, time }), ms - initialMs) : undefined;
    });
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [part, interval, overlays]);

  const fallback = segmentsByStep.get(`move:${position}`)?.end
    ?? segmentsByStep.get(`opening:${position}`)?.start
    ?? segmentsByStep.get(`pause:${position}`)?.start;
  const time = part ? (clock && clock.interval === interval ? clock.time : part.start) : fallback;
  return time === undefined ? [] : overlays.filter(cue => cue.start <= time && time < cue.end);
}

type PhaseMoveGroup = { moves: string[]; start: number; positions?: readonly number[] };

export function groupPhaseMoves(notation: Phase['moves'], start: number) {
  const grouped = typeof notation !== 'string';
  let end = start;
  const groups: PhaseMoveGroup[] = (grouped ? notation : [notation]).map(group => {
    const moves = group.trim().split(/\s+/).filter(Boolean);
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
    {groups.map(({ moves, start, positions }, groupIndex) => {
      const tokens = moves.map((move, index) => renderMove(move, positions?.[index] ?? start + index));
      return grouped ? <span className="four-reduction-move-group" key={groupIndex}>
        <code aria-hidden="true">(</code>{tokens}<code aria-hidden="true">)</code>
      </span> : tokens;
    })}
  </div>;
}

export function SceneAlg({ moves, activeIndex }: Pick<Phase, 'moves'> & { activeIndex?: number }) {
  const notation = groupPhaseMoves(moves, 0);
  if (!notation.end) return null;
  return <MoveGroups {...notation} renderMove={(move, index) =>
    <span className="four-reduction-button" aria-current={activeIndex === index ? "step" : undefined} key={index}><code>{move}</code></span>} />;
}

const OpenSupplement = createContext<((id: string) => void) | null>(null);

export function SupplementButton({ scene }: { scene: Pick<Phase, 'id' | 'supplement'> }) {
  const open = useContext(OpenSupplement);
  const { id, supplement } = scene;
  if (!open || !id || !supplement?.moves.trim()) return null;
  return <button type="button" className="course-supplement-button" aria-haspopup="dialog" onClick={() => open(id)}>
    <T {...supplement.label} /><VideoPlayIcon />
  </button>;
}

export function Playback({ demo, section, navigation, captionAction, captionMode = 'steps', showPhaseMarkers = false }: {
  section?: StudioSection;
  demo: Demo;
  captionMode?: 'steps' | 'narration';
  showPhaseMarkers?: boolean;
  navigation?: StageNavigation;
  captionAction?: ReactNode;
}) {
  const tr = trFor(useLang());
  const { order, orientation, lessonStickering, focusedStickers, focusXray, relocateFocus } = useCourseCube();
  const [supplement, setSupplement] = useState<{ demo: Demo; portal: HTMLElement }>();
  const [position, setPosition] = useState(0);
  const [interval, setInterval] = useState<PlaybackInterval | null>(null);
  const [inspectionStep, setInspectionStep] = useState<number | null>(null);
  const [showStageTitle, setShowStageTitle] = useState(false);
  const [stageReveal, setStageReveal] = useState<{ step: number; gray: number } | null>(null);
  const [centerSwap, setCenterSwap] = useState<{ step: number; progress: number } | null>(null);
  const [calloutIndex, setCalloutIndex] = useState(0);
  const [settledViewStep, setSettledViewStep] = useState<number>();
  const [ready, setReady] = useState(false);
  const player = useRef<AlgPlayerHandle>(null);
  const cubeColumn = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ready && navigation?.initialMove !== undefined) player.current?.playMove?.(navigation.initialMove);
  }, [ready, navigation?.initialMove]);
  const previousView = useRef<{ step: number; rotation: Demo['sceneRot'] } | null>(null);
  const { phases, setupCuts, markers, pauseSteps, titledStages, pauseAtPlaybackStartSteps, fadeInStickeringSteps, stickeringAtStep, timedCues, pauseEnds } = useMemo(() => {
    const defaultStickering = lessonStickering(demo.setup, demo.focus)();
    const setupCuts: PreviewSetupCut[] = [];
    const pauseEnds = new Set<number>();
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
      const pauses = observationPausesAt(phase.observationPauses, end - start);
      const beforeScene = start - setupCuts.length;
      for (const [offset, pause] of pauses.entries()) {
        pauseEnds.add(start + pause.beforeMove + offset + 1);
        setupCuts.push({ beforeMove: beforeScene + pause.beforeMove, pauseMs: pause.durationMs });
      }
      const playbackGroups = pauses.length ? groups.map(group => ({
        ...group,
        positions: group.moves.map((_, index) => {
          const move = group.start + index;
          return move + pauses.filter(pause => pause.beforeMove <= move - start).length;
        }),
      })) : groups;
      step = end + pauses.length;
      const timelineLength = step - start;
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
      return { ...phase, paint, beforeTurnCallouts, grouped, groups: playbackGroups, start, timelineLength, end: Math.max(step, start + 1) };
    });
    const markers = phases.slice(1)
      .filter(phase => showPhaseMarkers || captionMode !== 'narration' || phase.stageTitle || phase.setup !== undefined)
      .map(phase => phase.start);
    const timedCues = phases.flatMap(phase => (phase.teachingCues ?? []).filter(cue => !cue.timing).map((cue): TeachingCue => {
      const { start, end } = cueRange(cue, phase.timelineLength);
      return { ...cue, start: phase.start + start, end: phase.start + end };
    })).sort((first, second) => first.start - second.start);
    const legacyPauseSteps = setupCuts.some(cut => cut.pauseMs === undefined) || (captionMode === 'narration' && phases.length > 1)
      ? phases.flatMap(phase => phase.setup === undefined ? [phase.start] : [phase.start - 1, phase.start])
      : phases.filter(phase => phase.stageTitle || phase.callout || phase.beforeTurnCallouts?.length || phase.openingCalloutMs).map(phase => phase.start);
    const titledStages = phases.flatMap(phase => phase.stageTitle ? [{ ...phase, stageTitle: phase.stageTitle }] : []);
    return {
      phases, setupCuts, markers, timedCues, pauseEnds, pauseSteps: legacyPauseSteps.filter(step => !phases.some(phase => phase.start === step && phase.openingCalloutMs === 0)),
      titledStages, pauseAtPlaybackStartSteps: titledStages.map(phase => phase.start),
      fadeInStickeringSteps: phases.filter(phase => phase.focus && phase.revealFocus).map(phase => phase.start),
      stickeringAtStep: (position: number) => masks.findLast(mask => mask.step <= position)?.stickering ?? defaultStickering,
    };
  }, [demo, captionMode, showPhaseMarkers, lessonStickering, focusedStickers]);
  const scheduled = useMemo(() => scheduledOverlays(demo, phases, focusedStickers), [demo, phases, focusedStickers]);
  const visibleScheduled = useScheduledOverlays(scheduled, interval, position);
  const scheduledHighlights = visibleScheduled.flatMap(cue => cue.stickers ?? []);
  const hasCuts = setupCuts.some(cut => cut.pauseMs === undefined);
  const hasPauses = setupCuts.some(cut => cut.pauseMs !== undefined);
  const setupCutFadeStickers = useMemo(() => demo.setupCutFadeFocus
    ? focusedStickers(demo.setup, demo.setupCutFadeFocus) : undefined, [demo.setup, demo.setupCutFadeFocus, focusedStickers]);
  const { paneProps, playbackProps, resume } = useTeachingFollow(position, demo.title.en);
  const active = phases.findLast(phase => phase.start <= position) ?? phases[0];
  const closingView = position === active.start && active === phases.at(-1)
    && active.groups.every(group => group.moves.length === 0) ? active.sceneRotBeforeTurn : undefined;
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
  const defaultStageCallouts = useMemo<Callout[] | undefined>(() => titleAtBoundary?.colors && stageStickers
    ? [{ message: active.title, targetStickers: stageStickers }] : undefined, [active.title, stageStickers, titleAtBoundary]);
  const beforeTurnCallouts = position === active.start ? active.beforeTurnCallouts ?? defaultStageCallouts : undefined;
  const openingCalloutMs = active.openingCalloutMs ?? calloutReadingMs;
  const hasCallout = !!(beforeTurnCallouts?.length || active.callout);
  const beforeTurnCallout = centerPreview && swapProgress === 1 ? centerPreview.result : beforeTurnCallouts?.[calloutIndex];
  const canShowCallout = !titleAtBoundary || (inspectionStep === position && !showStageTitle);
  const settledPosition = useSettledPosition(player, position, ready && timedCues.length > 0);
  const cuePosition = pauseEnds.has(position) ? position
    : settledPosition !== position && pauseEnds.has(position - 1) ? position - 1 : settledPosition;
  const visibleCues = visibleTeachingCues(timedCues, position, cuePosition);
  const timedBubbles = visibleCues.filter(cue => cue.kind === 'callout');
  const timedCallout = timedBubbles.at(-1);
  const timedHighlights = visibleCues.flatMap(cue => cue.kind === 'highlight' ? cue.targetStickers : []);
  const callout = timedCallout ?? (canShowCallout && (!closingView || settledViewStep === position)
    && (!hasCuts || position < active.end) ? (beforeTurnCallout ?? active.callout) : undefined);
  const legacyCallout = callout?.timing ? undefined : callout;
  const hasObservation = phases.some(phase => phase.inspection || phase.stageTitle || phase.beforeTurnCallouts?.length || phase.openingCalloutMs !== undefined);
  const onObservationPause = useCallback((step: number | null) => {
    const observationStep = step !== null && phases.some(phase => phase.start === step) ? step : null;
    setInspectionStep(observationStep);
    setShowStageTitle(observationStep !== null);
    if (observationStep !== null) {
      setStageReveal(null);
      setCenterSwap(null);
      setCalloutIndex(0);
    }
  }, [phases]);
  const onStepChange = useCallback((step: number) => {
    setPosition(step);
    setSettledViewStep(viewStep => viewStep === step ? viewStep : undefined);
    setStageReveal(reveal => reveal?.step === step ? reveal : null);
    setCenterSwap(swap => swap?.step === step ? swap : null);
    setCalloutIndex(0);
  }, []);
  const pauseDuration = useCallback((step: number) => {
    const phase = phases.find(phase => phase.start === step);
    if (phase?.openingCalloutMs === 0) return 0;
    const count = (phase?.beforeTurnCallouts?.length ?? (phase?.stageTitle?.colors || phase?.callout ? 1 : 0))
      || (phase?.openingCalloutMs ? 1 : 0);
    const readingMs = phase?.openingCalloutMs ?? calloutReadingMs;
    const observationMs = count * readingMs || (captionMode === 'narration' ? 1650 : 1250);
    return observationMs + (phase?.stageTitle && phase.stageTitle.showOnCube !== false ? stageTitleMs : 0)
      + (phase?.centerPreview ? centerSwapMs + (phase.centerPreview.result ? readingMs : 0) : 0);
  }, [phases, captionMode]);
  useEffect(() => {
    if (inspectionStep !== position) return;
    const titleMs = titleAtBoundary ? stageTitleMs : 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = (beforeTurnCallouts ?? []).slice(1).map((_, index) =>
      window.setTimeout(() => setCalloutIndex(index + 1), titleMs + (index + 1) * openingCalloutMs));
    const controller = new AbortController();
    if (centerPreview && beforeTurnCallouts?.length) {
      const count = beforeTurnCallouts.length;
      timers.push(window.setTimeout(() => {
        setCalloutIndex(count);
        const showSwap = (progress: number) => setCenterSwap({ step: position, progress });
        if (reducedMotion) showSwap(1);
        else void fadeStickerGrayAmount(showSwap, 0, 1, controller.signal, centerSwapMs);
      }, titleMs + count * openingCalloutMs));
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
  }, [beforeTurnCallouts, centerPreview, inspectionStep, openingCalloutMs, position, titleAtBoundary]);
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
    const adjacent = previous && Math.abs(previous.step - position) === 1;
    const turning = adjacent && previous.rotation !== to
      && handle?.isUserMovePending?.(false);
    const inspectionView = isInspecting ? inspection?.from : undefined;
    const from = inspectionView ?? (closingView && adjacent ? handle?.getSceneRotation?.()
      : turning && !reducedMotion ? previous.rotation : undefined);
    if (!from) {
      if (previous?.rotation !== to) showView(to);
      if (closingView) setSettledViewStep(position);
      return;
    }

    const approachView = inspectionView && !reducedMotion && previous?.rotation !== inspectionView
      ? previous?.rotation : undefined;
    const approachMs = approachView ? (hasCallout ? 520 : 360) : 0;
    const turnMs = reducedMotion ? 1 : hasCallout ? 1000 : isInspecting ? 660 : moveDurationMs;
    const observationMs = beforeTurnCallouts?.length
      ? Math.max(0, (titleAtBoundary ? stageTitleMs : 0) + openingCalloutMs - (beforeTurnCallouts.length === 1 ? turnMs : 0))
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
    let started: number | undefined;
    let frame = 0;
    const tick = (now: number) => {
      if (closingView && handle?.isUserMovePending?.(false)) {
        frame = requestAnimationFrame(tick);
        return;
      }
      started ??= now;
      const elapsed = now - started;
      const fraction = Math.max(0, Math.min(1, (elapsed - holdMs) / turnMs));
      showView(approachView && elapsed < approachMs
        ? interpolate(approachView, from, elapsed / approachMs)
        : fraction === 1 ? to : interpolate(from, to, fraction));
      if (fraction < 1) frame = requestAnimationFrame(tick);
      else if (closingView) setSettledViewStep(position);
    };
    if (closingView) frame = requestAnimationFrame(tick);
    else tick(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [ready, position, inspection, isInspecting, shotRotation, closingView, hasCallout, beforeTurnCallouts, openingCalloutMs, titleAtBoundary]);
  const narrated = captionMode === 'narration';
  const still = navigation && phases.length === 1 && phases[0].timelineLength === 0;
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
      aria-label={tr(hasCuts || hasPauses ? { zh: `播放动作 ${move}`, en: `Play move ${move}` }
        : { zh: `播放第 ${index + 1} 步 ${move}`, en: `Play move ${index + 1}, ${move}` })}>
      <code>{move}</code>
    </button>;

  function openSupplement(id: string) {
    if (!section) return;
    const index = section.scenes.findIndex(scene => scene.id === id);
    const extra = section.scenes[index]?.supplement;
    if (!extra) return;
    player.current?.seekStep?.(position);
    const { setup, focus, sceneRot, stickerPaint } = previewDemo(section, index, index + 1, relocateFocus);
    const portal = cubeColumn.current?.ownerDocument.body;
    if (portal) setSupplement({ demo: singlePhaseDemo({ setup, focus, sceneRot, stickerPaint }, extra), portal });
  }

  return <OpenSupplement.Provider value={section ? openSupplement : null}>
  <LessonPane layout="B" cubeColumnRef={cubeColumn} captionProps={{ ...paneProps, className: 'four-reduction-caption' }} cube={
    <div className="course-cube" data-course-cube data-ready={ready} data-drag-enabled={ready} {...playbackProps}>
      <AlgPlayer ref={player} puzzle={cubePuzzles[order]}
        focusXray={focusXray}
        set="" orientation={orientation} sceneRot={openingRotation} fillPane autoPlay={navigation?.initialMove === undefined}
        controlMode={still ? 'none' : 'full'}
        setup={demo.setup} startSolved={!demo.setup} alg={demo.phases.map(phase => algOf(phase.moves)).join(' ')}
        squareStage stepMarkers={markers} moveDurationMs={moveDurationMs} stickeringAtStep={stickeringAtStep}
        setupCuts={setupCuts.length ? setupCuts : undefined} setupCutFadeMs={narrated ? narrationFadeMs : undefined}
        setupCutFadeStickers={setupCutFadeStickers}
        fadeInStickeringSteps={fadeInStickeringSteps.length ? fadeInStickeringSteps : undefined}
        pauseAfterSteps={pauseSteps.length ? pauseSteps : undefined}
        pauseAtStart={pauseSteps.length > 0} sectionPauseMs={pauseSteps.length ? pauseDuration : undefined}
        pauseAtPlaybackStartSteps={pauseAtPlaybackStartSteps}
        waitForTurnBeforeAdvance={timedCues.length > 0 || hasPauses || scheduled.overlays.length > 0}
        onPlaybackInterval={scheduled.overlays.length ? setInterval : undefined}
        separatePausesAtSteps={scheduled.overlays.length ? scheduled.openingSteps : undefined}
        onSectionPauseChange={hasObservation ? onObservationPause : undefined}
        stickerColorOverrides={stickerColorOverrides}
        highlightedStickers={[...timedHighlights, ...scheduledHighlights,
          ...(legacyCallout && beforeTurnCallout === legacyCallout ? legacyCallout.targetStickers : [])]}
        stageOverlay={ready && <>
          {stageTitle && <PlaybackStageTitle key={active.start} {...stageTitle} player={player} />}
          {visibleScheduled.map(cue => cue.callout && <PlaybackCallout key={cue.key} callout={cue.callout} timed
            exiting={false} paneRef={cubeColumn} player={player} />)}
          {timedBubbles.slice(0, -1).map(cue => cue.kind === 'callout' && <PlaybackCallout key={cue.id}
            callout={cue} timed exiting={false} paneRef={cubeColumn} player={player} />)}
          <PlaybackCallouts callout={legacyCallout} timed={Boolean(timedCallout)}
            calloutKey={`${active.start}:${timedCallout?.id ?? (callout === beforeTurnCallout ? calloutIndex : 'phase')}`}
            paneRef={cubeColumn} player={player} />
        </>}
        onPlaybackEnd={navigation?.advance} onStepChange={onStepChange} onReady={() => setReady(true)} />
    </div>
  }>
    <div className="course-copy four-reduction-phases">
      {!groupedNarration && tr(narrated ? active.title : demo.title).trim() && (
        <h2><T {...(narrated ? active.title : demo.title)} /></h2>
      )}
      {groupedNarration && tr(demo.intro).trim() && <p className="course-stage-intro"><T {...demo.intro} /></p>}
      {section && <SectionDialogLinks />}
      {groupedNarration ? <ol className="four-reduction-steps four-reduction-narration-stages" role="list">
        {navigation?.before}
        {titledStages.map(stage => {
          const current = activeStage?.start === stage.start;
          const { colors, label, summary } = stage.stageTitle;
          const note = summary ?? (current ? narration : stage.note);
          const colorName = colors && stageColorName(colors);
          return <li key={stage.start} aria-current={current ? 'step' : undefined} data-stage-summary={summary ? true : undefined}>
            <h2 className="four-reduction-stage-heading">
              <button type="button" className="four-reduction-button four-reduction-phase-jump"
                onClick={() => seekToStage(stage.start)} disabled={!ready}>
                <T {...(colorName ? { zh: label.zh + '：' + colorName.zh, en: label.en + ': ' + colorName.en } : label)} />
              </button>
            </h2>
            {(current ? active.showAlg : stage.showAlg) && <MoveGroups {...(current ? active : stage)} renderMove={moveButton} />}
            {tr(note) && <p aria-live={current && !summary ? 'polite' : undefined} aria-atomic={current && !summary || undefined}
              data-course-narration={current || undefined}><T {...note} /></p>}
            <SupplementButton scene={current && active.supplement ? active : stage} />
          </li>;
        })}
        {navigation?.after}
      </ol> : narrated ? <>
        {active.showAlg && <MoveGroups {...active} renderMove={moveButton} />}
        {tr(narration).trim() && <p aria-live="polite" aria-atomic="true" data-course-narration>
          <T {...narration} />
        </p>}
        <SupplementButton scene={active} />
        {captionAction}
      </> : <>
        <p><T {...demo.intro} /></p>
        <ol className="four-reduction-steps" role="list">
        {navigation?.before}
        {phases.map(({ title, note, grouped, groups, start, id, supplement }) => <li key={start}
          aria-current={active.start === start ? 'step' : undefined}>
          {(navigation || (phases.length > 1 && !hasCuts)) && <button type="button" className="four-reduction-button four-reduction-phase-jump"
              onClick={() => navigation || hasPauses ? seekToStage(start) : playMove(start)} disabled={!ready}><T {...title} /></button>}
          <MoveGroups grouped={grouped} groups={groups} renderMove={moveButton} />
          <p><T {...note} /></p>
          <SupplementButton scene={{ id, supplement }} />
        </li>)}
        {navigation?.after}
        </ol>
      </>}
      {section?.customContent && <CourseExtras section={section} sceneId={active.id} step={Math.max(0, position - active.start)} />}
      {!narrated && demo.result && <p className="four-reduction-note"><T {...demo.result} /></p>}
    </div>
  </LessonPane>
  {supplement && <SettingsDialog label={tr(supplement.demo.title)} surface="solid"
    portalContainer={supplement.portal} panelClassName="course-supplement-dialog"
    onClose={() => setSupplement(undefined)}>
    <Playback demo={supplement.demo} captionMode="narration" />
  </SettingsDialog>}
  </OpenSupplement.Provider>;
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
