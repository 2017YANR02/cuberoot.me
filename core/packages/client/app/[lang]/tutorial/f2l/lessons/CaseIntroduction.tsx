'use client';

import useTeachingFollow from '../../components/useTeachingFollow';
import TutorialCubeCallout from '../../components/TutorialCubeCallout';
import TutorialNavigationShell from '../../components/TutorialNavigationShell';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alg } from 'cubing/alg';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { BookOpen } from 'lucide-react';
import { VisualCube } from '@/components/VisualCube';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { resolveSimPreviewMoves } from '@/components/AlgPlayer/player-setup';
import { T, tr } from '@/i18n/tr';
import { F2L_TOP_ADJUSTMENTS, ORDERED_BASIC_CASES } from '../data/basic-cases';
import { f2lDiagramFacelets, f2lPlaybackSections } from '../lib/cube-preview';
import AlgCard from '../components/AlgCard';
import StudyActions from '../components/StudyActions';
import SectionNavigation from '../components/SectionNavigation';
import SettingsDialog from '@/components/SettingsDialog';
import './case-introduction.css';

const TARGET_PAIR_STICKERS = ['F5', 'R3', 'D2', 'F8', 'R6'] as const;
const NO_HIGHLIGHTS: readonly string[] = [];

type BasicCase = (typeof ORDERED_BASIC_CASES)[number];
const alignmentTitle = { zh: '调整顶层', en: 'Adjust the top layer' };
const basicCasesTitle = { zh: '基态', en: 'Basic cases' };

export default function CaseIntroduction({ orientation }: { orientation: string }) {
  const [selected, setSelected] = useState<BasicCase | null>(null);
  const [alignmentCase, setAlignmentCase] = useState<BasicCase['name']>('A+');
  const [section, setSection] = useQueryState('section', parseAsStringEnum(['alignment', 'basic']).withDefault('alignment'));
  const [dialogContainer, setDialogContainer] = useState<HTMLDivElement | null>(null);
  const cases = useMemo(() => ORDERED_BASIC_CASES.map(lesson => {
    const setup = new Alg(lesson.alg).invert().expand().toString();
    return { lesson, setup, reference: f2lDiagramFacelets(setup, orientation) };
  }), [orientation]);
  const isAlignment = section === 'alignment';
  const active = isAlignment ? undefined : cases.find(item => item.lesson === selected);
  const alignmentExample = cases.find(item => item.lesson.name === alignmentCase)!;
  const openAlignment = () => { setSelected(null); void setSection('alignment'); };
  const openBasicCases = () => { void setSection('basic'); };
  return <TutorialNavigationShell className="f2l-study-layout">
    <SectionNavigation label={tr(isAlignment ? alignmentTitle : basicCasesTitle)} items={[
      { id: 'alignment', label: tr(alignmentTitle), active: isAlignment, onSelect: openAlignment },
      { id: 'basic', label: tr(basicCasesTitle), active: !isAlignment, onSelect: openBasicCases },
    ]} />
    <div className="f2l-study-main">
      <div ref={setDialogContainer} className="f2l-alg-dialog-host" />
      {isAlignment ? <div className="f2l-case-alignment-section">
        <LiquidGlassChips className="f2l-case-alignment-picker"
          items={ORDERED_BASIC_CASES.map(item => ({ value: item.name, label: item.name }))}
          value={alignmentCase} onChange={setAlignmentCase} ariaLabel={tr(alignmentTitle)} controls="f2l-case-alignment-stage" />
        <div id="f2l-case-alignment-stage" className="f2l-case-alignment-stage">
          <BasicCaseAlignment key={alignmentExample.lesson.id} {...alignmentExample} orientation={orientation} />
        </div>
      </div> :
      <section className="f2l-basic-cases" data-tutorial-layout="E" aria-label={tr(basicCasesTitle)}>
        <ul className="f2l-alg-card-grid">
          {cases.map(({ lesson, reference }) => <AlgCard key={lesson.id} name={lesson.name}
            alg={new Alg(lesson.alg).expand().toString()} onOpen={() => setSelected(lesson)}
            diagram={<VisualCube local view="iso" size={116} faceletColors={reference} alt="" />} />)}
        </ul>
      </section>}
      <StudyActions onPrevious={isAlignment ? undefined : openAlignment} onContinue={isAlignment ? openBasicCases : undefined} />
      {active && dialogContainer && <SettingsDialog label={active.lesson.name} heading
        surface="dialog" panelClassName="f2l-alg-dialog f2l-study-layout f2l-basic-case-dialog" portalContainer={dialogContainer}
        onClose={() => setSelected(null)}>
        {close => <div className="f2l-alg-dialog-content">
          <BasicCaseDemo lesson={active.lesson} setup={active.setup} orientation={orientation} onClose={close} />
        </div>}
      </SettingsDialog>}
    </div>
  </TutorialNavigationShell>;
}

function BasicCaseAlignment({ lesson, setup, reference, orientation }: {
  lesson: BasicCase;
  setup: string;
  reference: ReturnType<typeof f2lDiagramFacelets>;
  orientation: string;
}) {
  const [adjustment, setAdjustment] = useState<(typeof F2L_TOP_ADJUSTMENTS)[number]>(F2L_TOP_ADJUSTMENTS[0]);
  useEffect(() => {
    setAdjustment(F2L_TOP_ADJUSTMENTS[Math.floor(Math.random() * F2L_TOP_ADJUSTMENTS.length)]);
  }, []);
  const [step, setStep] = useState(0);
  const turn = new Alg(adjustment).invert().toString();
  return <div className="f2l-case-introduction" data-tutorial-layout="C">
    <div className="f2l-case-model" data-selected="true">
      <AlgPlayer puzzle="3x3" engine="sim" set="f2l-tutorial" orientation={orientation} fillPane
        setup={`${setup} ${adjustment}`} alg={turn} moveHint={step === 0 ? turn : undefined}
        autoPlay pauseAtStart pauseAfterSteps={[0]} sectionPauseMs={4000} moveDurationMs={950}
        controlMode="full" interactionMode="view" hideResetView onStepChange={setStep} />
    </div>
    <TutorialCubeCallout className="f2l-case-alignment-status" role="status">
      <span className="f2l-case-alignment-signal" aria-hidden="true"><TrainingFeedbackOverlay kind={step > 0 ? 'correct' : 'wrong'} correctLabel="" wrongLabel="" /></span>
      {step > 0 ? <T zh="顶层已对齐" en="Top layer aligned" /> : <T zh="顶层朝向需要调整" en="The top layer needs alignment" />}
    </TutorialCubeCallout>
    <div className="f2l-case-narration">
      <div className="f2l-case-reference">
        <figure className="f2l-case-reference-sheet">
          <figcaption><BookOpen size={18} aria-hidden="true" /><T zh="公式库" en="Algorithms" /><span>{lesson.name}</span></figcaption>
          <VisualCube local view="iso" size={160} faceletColors={reference}
            alt={tr({ zh: `${lesson.name} 公式的初始状态`, en: `Starting state for ${lesson.name}` })} />
          <code>{new Alg(lesson.alg).expand().toString()}</code>
        </figure>
        <p className="f2l-case-alignment-caption">
          <span>{tr(alignmentTitle)}</span>
          <span><T zh="使魔方和公式的初始状态一样" en="Match the cube to the algorithm’s starting state" /></span>
        </p>
      </div>
    </div>
  </div>;
}

function BasicCaseDemo({ lesson, setup, orientation, onClose }: {
  lesson: BasicCase;
  setup: string;
  orientation: string;
  onClose: () => void;
}) {
  const playerRef = useRef<AlgPlayerHandle>(null);
  const [step, setStep] = useState(0);
  const [manualStage, setManualStage] = useState(false);
  const { paneProps, playbackProps } = useTeachingFollow(step, lesson.id);
  const [returnReady, setReturnReady] = useState(false);
  const [pairHintReady, setPairHintReady] = useState(false);
  const hasPairHint = lesson.name === 'B+' || lesson.name === 'B-';
  const showPairHint = hasPairHint && step === 1 && pairHintReady;
  const actualStep = useRef(0);
  useEffect(() => {
    if (manualStage) return;
    let frame = 0, last = performance.now(), waited = 0, requested = actualStep.current;
    const tick = (now: number) => {
      const delta = Math.min(100, now - last);
      last = now;
      const player = playerRef.current;
      if (!document.hidden && player?.getPlayer() && !player.isUserMovePending?.() && actualStep.current === requested) {
        if (requested === 3) return;
        waited += delta;
        if (waited >= 2400) {
          waited = 0;
          player.playMove?.(requested++);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [manualStage]);
  useEffect(() => {
    let frame = 0, previousReady = false, lessonFinished = false, previousHint = false;
    const update = () => {
      const handle = playerRef.current;
      const idle = !!handle?.getPlayer() && !handle.isUserMovePending?.();
      const hint = hasPairHint && idle && actualStep.current === 1;
      if (hint !== previousHint) { previousHint = hint; setPairHintReady(hint); }
      if (idle && actualStep.current === 3) lessonFinished = true;
      const ready = lessonFinished && idle;
      if (ready !== previousReady) { previousReady = ready; setReturnReady(ready); }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [hasPairHint]);
  const sections = useMemo(() => f2lPlaybackSections(lesson.alg), [lesson.alg]);
  const seekStage = (stage: number) => {
    const handle = playerRef.current;
    if (!handle || handle.isUserMovePending?.()) return;
    const player = handle.getPlayer();
    if (!player) return;
    const target = stage === 0 ? 0 : sections[stage - 1].end;
    player.timestamp = target;
    setManualStage(true);
    actualStep.current = target; setStep(target);
  };
  const demonstrateMove = (index: number) => {
    const handle = playerRef.current;
    if (!handle || handle.isUserMovePending?.()) return;
    setManualStage(true);
    handle.playMove?.(index);
  };
  return <div className="f2l-case-introduction" data-tutorial-layout="B">
    <div className="f2l-case-model" data-selected="true"
      onPointerDownCapture={event => {
        if (event.target instanceof Element && event.target.closest('button, input, [role="slider"]')) setManualStage(true);
        playbackProps.onPointerDownCapture(event);
      }}
      onKeyDownCapture={event => {
        if (event.target instanceof Element && event.target.closest('button, input, [role="slider"]')) setManualStage(true);
        playbackProps.onKeyDownCapture(event);
      }}
      onClickCapture={playbackProps.onClickCapture}>
      <AlgPlayer ref={playerRef} puzzle="3x3" engine="sim" set="f2l-tutorial"
        setup={setup} alg={lesson.alg} orientation={orientation} fillPane moveDurationMs={950}
        highlightedStickers={showPairHint ? TARGET_PAIR_STICKERS : NO_HIGHLIGHTS}
        controlMode="full" interactionMode="view" hideResetView
        onStepChange={value => { actualStep.current = value; setStep(value); }} />
    </div>
    {showPairHint && <TutorialCubeCallout className="f2l-case-alignment-status" player={playerRef} targetStickers={TARGET_PAIR_STICKERS} role="status">
      <T zh="组合好目标棱和角" en="Pair up the target edge and corner" />
    </TutorialCubeCallout>}
    <div {...paneProps} className="f2l-case-narration tutorial-follow-pane">
      <div className="f2l-case-instructions">
        <ol className="f2l-stage-list f2l-case-stages">
          {lesson.stageTitles.map((title, index) => <li key={index}>
            <button type="button" className="f2l-stage-button" aria-current={step === index ? 'step' : undefined}
              onClick={() => seekStage(index)}>
              <span className="f2l-stage-content"><span className="f2l-stage-title">{tr(title)}</span></span>
            </button>
            {index > 0 && <div className="f2l-case-stage-moves">
              {resolveSimPreviewMoves('3x3', sections[index - 1].alg).map((move, offset) => {
                const moveIndex = sections[index - 1].start + offset;
                return <button type="button" className="f2l-case-move" key={moveIndex}
                  aria-current={step === moveIndex + 1 ? 'step' : undefined}
                  aria-label={tr({ zh: `演示 ${move}`, en: `Demonstrate ${move}` })}
                  onClick={() => demonstrateMove(moveIndex)}><code>{move}</code></button>;
              })}
            </div>}
          </li>)}
        </ol>
        {returnReady && <button type="button" className="f2l-case-return-text tutorial-inline-action" onClick={onClose}>
          <T zh="点击返回选择" en="Click to return to case selection" />
        </button>}
      </div>
    </div>
  </div>;
}
