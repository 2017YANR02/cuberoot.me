'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import type { PreviewSetupCut } from '@/components/AlgPlayer/player-setup';
import { T, tr } from '@/i18n/tr';
import { LessonPane } from '../InteractiveTutorial';
import useTeachingFollow from '../useTeachingFollow';
import { groupPhaseMoves, MoveGroups } from './CourseSections';
import { algOf, type Demo } from './lesson';
import { SectionDialogLinks } from './SectionDialogs';
import CourseExtras from './CourseExtras';
import SectionLinks from './SectionLinks';
import type { StageNavigation } from './IndependentPlayback';
import type { StudioSection } from './studio/studio-model';

export default function PuzzlePlayback({ puzzle, demo, section, navigation, captionMode, showPhaseMarkers, links }: {
  section?: StudioSection;
  puzzle: 'fto' | 'ivy';
  demo: Demo;
  navigation?: StageNavigation;
} & Pick<StudioSection, 'captionMode' | 'showPhaseMarkers' | 'links'>) {
  const [observationIndex, setObservationIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const [ready, setReady] = useState(false);
  const player = useRef<AlgPlayerHandle>(null);
  useEffect(() => {
    if (ready && navigation?.initialMove !== undefined) player.current?.playMove?.(navigation.initialMove);
  }, [ready, navigation?.initialMove]);
  const { paneProps, playbackProps } = useTeachingFollow(position, demo.title.en);
  const { phases, setupCuts } = useMemo(() => {
    const setupCuts: PreviewSetupCut[] = [];
    let step = 0;
    const phases = demo.phases.map(phase => {
      if (phase.setup !== undefined) {
        setupCuts.push({ beforeMove: step - setupCuts.length, setup: phase.setup });
        step++;
      }
      const moves = groupPhaseMoves(phase.moves, step);
      const start = step;
      step = moves.end;
      return { ...phase, ...moves, start };
    });
    return { phases, setupCuts };
  }, [demo.phases]);
  const total = phases.at(-1)?.end ?? 0;
  const observation = total === 0;
  const active = observation ? phases[observationIndex] ?? phases[0] : phases.findLast(phase => phase.start <= position) ?? phases[0];
  const stages = phases.filter(phase => phase.stageTitle);
  const currentStage = observation
    ? stages.find(phase => phase === active)
    : stages.findLast(phase => phase.start <= position);
  const markers = [...new Set(phases.filter(phase => showPhaseMarkers || phase.stageTitle || phase.setup !== undefined)
    .map(phase => phase.start).filter(step => step > 0 && step < total))];
  const cutStarts = phases.filter(phase => phase.setup !== undefined).map(phase => phase.start);
  const pauses = [0, ...markers, ...cutStarts.map(start => start - 1)];
  const firstTitle = phases[0].stageTitle?.label;
  const showTitle = captionMode === 'steps' || firstTitle?.zh !== demo.title.zh || firstTitle?.en !== demo.title.en;
  const overlay = active.stageTitle?.showOnCube !== false && position === active.start ? active.stageTitle : undefined;
  const moveButton = (move: string, index: number) => {
    const number = index + 1 - cutStarts.filter(start => start <= index).length;
    return <button type="button" className="four-reduction-button"
      key={index} disabled={!ready} data-active={position === index + 1 || undefined}
      aria-label={tr({ zh: `播放第 ${number} 步 ${move}`, en: `Play move ${number}, ${move}` })}
      onClick={() => player.current?.playMove?.(index)}><code>{move}</code></button>;
  };

  const titled = captionMode === 'steps' || stages.length > 0;
  const hasIntro = Boolean(demo.intro.zh || demo.intro.en);

  return <LessonPane layout="B" captionProps={{ ...paneProps, className: 'four-reduction-caption' }} cube={
    <div className="course-cube" data-course-cube data-ready={ready} data-drag-enabled={ready} {...playbackProps}>
      <AlgPlayer ref={player} puzzle={puzzle} set={puzzle === 'fto' ? demo.ftoSet ?? '' : ''} setup={demo.setup} startSolved={!demo.setup}
        setupCuts={setupCuts.length ? setupCuts : undefined}
        alg={demo.phases.map(phase => algOf(phase.moves)).join(' ')} sceneRot={demo.sceneRot}
        ftoPieceFocus={active.ftoPieceFocus} ftoFocusStickers={active.ftoFocusStickers ?? demo.ftoFocusStickers}
        autoPlay={!!navigation && navigation.initialMove === undefined} onPlaybackEnd={navigation?.advance}
        fillPane controlMode={total ? 'full' : 'none'} squareStage
        stepMarkers={markers}
        pauseAfterSteps={pauses} pauseAtStart sectionPauseMs={2200} moveDurationMs={550}
        stageOverlay={ready && overlay && <div className="four-reduction-stage-title" role="status"><T {...overlay.label} /></div>}
        onReady={() => setReady(true)} onStepChange={setPosition} />
    </div>
  }>
    <div className="course-copy four-reduction-phases" data-current-step={captionMode === 'narration' && !stages.length || undefined}>
      {(titled || hasIntro) && showTitle && <h2><T {...demo.title} /></h2>}
      {hasIntro && <p><T {...demo.intro} /></p>}
      <SectionDialogLinks />
      {titled ? <ol className="four-reduction-steps four-reduction-narration-stages" role="list">
          {navigation?.before}
          {(captionMode === 'steps' ? phases : stages).map((phase, index) => {
            const current = phase === (captionMode === 'steps' ? active : currentStage);
            const shown = current ? active : phase;
            const summary = phase.stageTitle?.summary;
            return <li key={index} aria-current={current ? 'step' : undefined} data-stage-summary={summary ? true : undefined}>
              <h2 className="four-reduction-stage-heading"><button type="button" className="four-reduction-button four-reduction-phase-jump"
                disabled={!ready} onClick={() => {
                  if (observation) setObservationIndex(phases.indexOf(phase));
                  else player.current?.seekStep?.(phase.start);
                }}>
                <T {...(phase.stageTitle?.label ?? phase.title)} />
              </button></h2>
              {shown.end > shown.start && (captionMode === 'steps' || shown.showAlg) && <MoveGroups {...shown} renderMove={moveButton} />}
              <p data-course-narration={current || undefined} aria-live={current && !summary ? 'polite' : undefined}>
                <T {...(summary ?? shown.note)} />
              </p>
            </li>;
          })}
          {navigation?.after}
        </ol> : <>
        <h2><T {...active.title} /></h2>
        {active.end > active.start && active.showAlg && <MoveGroups {...active} renderMove={moveButton} />}
        <p data-course-narration aria-live="polite"><T {...active.note} /></p>
      </>}
      {captionMode === 'steps' && demo.result && <p className="four-reduction-note"><T {...demo.result} /></p>}
      {section?.customContent && <CourseExtras section={section} sceneId={active.id} step={Math.max(0, position - active.start)} />}
      <SectionLinks links={links} />
    </div>
  </LessonPane>;
}
