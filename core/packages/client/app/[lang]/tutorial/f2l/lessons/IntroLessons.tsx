'use client';

import TutorialNavigationShell from '../../components/TutorialNavigationShell';
import ReadingFit from '../../components/ReadingFit';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { Alg } from 'cubing/alg';
import { Play } from 'lucide-react';
import SettingsDialog from '@/components/SettingsDialog';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import ProgressSlider from '@/components/ProgressSlider';
import VideoControls from '../../components/VideoControls';
import VideoStage from '../components/VideoStage';
import { VisualCube } from '@/components/VisualCube';
import { tr, T } from '@/i18n/tr';
import { ORDERED_BASIC_CASES } from '../data/basic-cases';
import { F2L_INTRO_ALG, LBL_INTRO_ALG, lblIntroStickering, f2lDiagramFacelets, f2lGoalDiagrams, f2lIntroStickering } from '../lib/cube-preview';
import StudyActions from '../components/StudyActions';
import SectionNavigation from '../components/SectionNavigation';
import { TerminologyReading } from '../components/TerminologySummary';
import FirstTwoLayersIntro from './FirstTwoLayersIntro';
import NonstandardIntro from './NonstandardIntro';
import { INTRO_COMPARE_AT, INTRO_CROSS_MS, INTRO_SPLIT_MS, INTRO_VIDEO_DURATION, introEase } from '../lib/intro-timeline';

function IntroComparison({ orientation, onContinue }: { orientation: string; onContinue: () => void }) {
  const [playRequest, setPlayRequest] = useState(0);
  return <div className="f2l-intro-comparison">
    <div className="f2l-intro-players">
      <section className="f2l-demo" aria-label={tr({ zh: '层先法逐块复原演示', en: 'LBL piece-by-piece demonstration' })}>
        <div className="f2l-cube"><AlgPlayer puzzle="3x3" set="f2l-overview" engine="sim" alg={LBL_INTRO_ALG}
          orientation={orientation} fillPane moveDurationMs={650} stickeringAtStep={lblIntroStickering}
          autoPlay playRequest={playRequest} /></div>
        <h3>LBL</h3>
      </section>
      <section className="f2l-demo" aria-label={tr({ zh: 'F2L 成对复原演示', en: 'F2L pair-by-pair demonstration' })}>
        <div className="f2l-cube"><AlgPlayer puzzle="3x3" set="f2l-overview" engine="sim" alg={F2L_INTRO_ALG}
          orientation={orientation} fillPane moveDurationMs={650} stickeringAtStep={f2lIntroStickering}
          autoPlay playRequest={playRequest} /></div>
        <h3>F2L</h3>
      </section>
    </div>
    <StudyActions onContinue={onContinue}>
      <button type="button" className="f2l-restart" onClick={() => setPlayRequest(current => current + 1)}><T zh="重新播放" en="Replay" /></button>
    </StudyActions>
  </div>;
}


function IntroGoalDiagram({ orientation }: { orientation: string }) {
  const goalDiagrams = useMemo(() => f2lGoalDiagrams(orientation), [orientation]);
  return <figure className="f2l-goal">
    <div className="f2l-goal-diagrams">
      <div className="f2l-goal-cube">
        <VisualCube local view="iso" size={190} faceletColors={goalDiagrams[0]} alt={tr({ zh: 'A：底十字已完成', en: 'A: solved bottom cross' })} />
        <span><T zh="A · 底十字完成" en="A · Cross solved" /></span>
      </div>
      <div className="f2l-goal-lbl-arrow">
        <span>LBL</span>
        <svg viewBox="0 0 48 32" aria-hidden="true"><path d="M 3 23 Q 24 2 45 23 M 36 21 L 45 23 L 43 14" /></svg>
      </div>
      <div className="f2l-goal-cube">
        <VisualCube local view="iso" size={190} faceletColors={goalDiagrams[1]} alt={tr({ zh: 'B：底层已完成', en: 'B: solved first layer' })} />
        <span><T zh="B · 完成底层" en="B · First layer solved" /></span>
      </div>
      <div className="f2l-goal-lbl-arrow">
        <span>LBL</span>
        <svg viewBox="0 0 48 32" aria-hidden="true"><path d="M 3 23 Q 24 2 45 23 M 36 21 L 45 23 L 43 14" /></svg>
      </div>
      <div className="f2l-goal-cube">
        <VisualCube local view="iso" size={190} faceletColors={goalDiagrams[2]} alt={tr({ zh: 'C：前两层已完成', en: 'C: solved first two layers' })} />
        <span><T zh="C · 前两层完成" en="C · First two layers solved" /></span>
      </div>
    </div>
    <div className="f2l-goal-f2l-arrow">
      <svg viewBox="0 0 720 90" preserveAspectRatio="none" aria-hidden="true"><path d="M 95 4 C 95 86 625 86 625 4 M 618 13 L 625 4 L 632 13" /></svg>
      <span>F2L</span>
    </div>
    <figcaption><T zh="层先法沿 A → B → C，先完成底层，再完成中层。F2L 从 A 直接走向 C，逐对还原四组棱角，完成前两层。"
      en="LBL follows A → B → C, solving the first layer before the middle layer. F2L goes from A directly to C, solving four edge-corner pairs to complete the first two layers." /></figcaption>
  </figure>;
}

function IntroComparisonVideo({ orientation }: { orientation: string }) {
  const clock = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [seekVersion, setSeekVersion] = useState(0);
  const [comparisonPlaying, setComparisonPlaying] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const scrubbingActive = useRef(false);
  const resumeAfterScrub = useRef(false);
  const [leftReady, setLeftReady] = useState(false);
  const [rightReady, setRightReady] = useState(false);
  const comparisonReady = leftReady && rightReady;
  const comparisonComplete = time >= INTRO_VIDEO_DURATION;
  const playing = comparisonPlaying && !comparisonComplete && !scrubbing;
  const comparisonStage = time < INTRO_CROSS_MS ? 'cross' : time < INTRO_COMPARE_AT ? 'split' : 'compare';
  const prepareLeft = useCallback(() => setLeftReady(true), []);
  const prepareRight = useCallback(() => setRightReady(true), []);
  const beginScrub = () => {
    if (scrubbingActive.current) return;
    resumeAfterScrub.current = playing;
    scrubbingActive.current = true; setScrubbing(true);
  };
  const endScrub = useCallback(() => {
    if (!scrubbingActive.current) return;
    scrubbingActive.current = false; setScrubbing(false); setComparisonPlaying(resumeAfterScrub.current);
  }, []);
  const updateSplit = useCallback((value: number) => {
    const progress = Math.max(0, Math.min(1, (value - INTRO_CROSS_MS) / INTRO_SPLIT_MS));
    const split = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? Number(progress > 0) : introEase(progress);
    const style = scene.current?.style;
    if (!style) return;
    const joined = String(1 - split), opacity = String(Math.min(progress * 4, 1));
    if (style.getPropertyValue('--f2l-intro-joined') !== joined) style.setProperty('--f2l-intro-joined', joined);
    if (style.getPropertyValue('--f2l-intro-clone-opacity') !== opacity) style.setProperty('--f2l-intro-clone-opacity', opacity);
  }, []);
  const seek = useCallback((value: number) => {
    clock.current = Math.max(0, Math.min(INTRO_VIDEO_DURATION, value));
    setTime(clock.current); updateSplit(clock.current);
    setSeekVersion(version => version + 1);
  }, [updateSplit]);
  useEffect(() => {
    if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) setComparisonPlaying(false);
  }, []);
  useEffect(() => {
    const pauseHidden = () => { if (document.hidden) setComparisonPlaying(false); };
    document.addEventListener('visibilitychange', pauseHidden);
    return () => document.removeEventListener('visibilitychange', pauseHidden);
  }, []);
  useEffect(() => {
    if (!comparisonReady || !playing) return;
    let raf = 0, last = performance.now(), rendered = last;
    const tick = (now: number) => {
      if (document.hidden) return;
      clock.current = Math.min(INTRO_VIDEO_DURATION, clock.current + Math.min(50, now - last)); last = now;
      updateSplit(clock.current);
      if (now - rendered >= 40 || clock.current === INTRO_VIDEO_DURATION) { setTime(clock.current); rendered = now; }
      if (clock.current === INTRO_VIDEO_DURATION) return;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [comparisonReady, playing, updateSplit]);
  return <div className="f2l-intro-film f2l-concept-video">
    <VideoStage>
      <div ref={scene} className="f2l-intro-methods" data-tutorial-mode="timeline" data-tutorial-layout={comparisonStage === 'cross' ? 'A' : 'D'} data-stage={comparisonStage} data-playing={playing}>
        <div className="f2l-intro-method">
          <FirstTwoLayersIntro key={orientation} orientation={orientation} method="lbl"
            comparisonStage={comparisonStage} comparisonClock={clock} seekVersion={seekVersion}
            controlledPlaying={playing} onReady={prepareLeft} />
        </div>
        <div className="f2l-intro-method" inert={comparisonStage !== 'compare'} aria-hidden={comparisonStage !== 'compare'}>
          <FirstTwoLayersIntro key={orientation} orientation={orientation} method="f2l"
            comparisonStage={comparisonStage} comparisonClock={clock} seekVersion={seekVersion}
            controlledPlaying={playing} onReady={prepareRight} />
        </div>
      </div>
    </VideoStage>
    <div className="f2l-intro-progress">
      <ProgressSlider value={time} max={INTRO_VIDEO_DURATION} disabled={!comparisonReady} onChange={seek}
        keyboardStep={500} onInteractionStart={beginScrub} onInteractionEnd={endScrub}
        formatValue={value => tr({ zh: `${(value / 1000).toFixed(1)} 秒`, en: `${(value / 1000).toFixed(1)} seconds` })}
        ariaLabel={tr({ zh: '演示进度', en: 'Animation progress' })} />
      <VideoControls playing={playing}
        onTogglePlay={() => {
          if (comparisonComplete) { seek(0); setComparisonPlaying(true); }
          else setComparisonPlaying(value => !value);
        }}
        onReplay={() => { seek(0); setComparisonPlaying(true); }} />
    </div>
  </div>;
}

function IntroReading({ label, children, video, videoClassName }: {
  label: string; children: ReactNode; video: ReactNode; videoClassName?: string;
}) {
  const [showVideo, setShowVideo] = useState(false);
  return <div className="f2l-intro-reading" data-tutorial-layout="E">
    <button type="button" className="btn-secondary course-question-heading-action f2l-intro-watch"
      aria-haspopup="dialog" onClick={() => setShowVideo(true)}>
      <Play size={15} aria-hidden="true" /><T zh="观看演示" en="Watch demonstration" />
    </button>
    {children}
    {showVideo && <SettingsDialog label={label} surface="dialog"
      panelClassName={videoClassName ? `f2l-intro-video-dialog ${videoClassName}` : 'f2l-intro-video-dialog'}
      onClose={() => setShowVideo(false)}>
      {video}
    </SettingsDialog>}
  </div>;
}

export default function IntroLessons({ stepId, orientation, onNextChapter }: {
  stepId: 'lesson-1' | 'lesson-2' | 'lesson-14'; orientation: string; onNextChapter: () => void;
}) {
  const [section, setSection] = useState<'comparison' | 'lbl' | 'f2l'>('lbl');
  const [introSection, setIntroSection] = useQueryState('section', parseAsString);
  const showTerminology = stepId === 'lesson-1' && introSection === 'terminology';
  const chapterCases = ORDERED_BASIC_CASES;
  const diagrams = useMemo(() => chapterCases.map(item => f2lDiagramFacelets(new Alg(item.alg).invert().expand().toString(), orientation)), [orientation, chapterCases]);
  if (stepId === 'lesson-1') {
    const label = tr({ zh: 'F2L与层先法的区别', en: 'F2L vs. layer-by-layer' });
    const terminology = tr({ zh: '术语介绍', en: 'Terminology' });
    const openTerminology = () => void setIntroSection('terminology');
    const openComparison = () => void setIntroSection(null);
    return <TutorialNavigationShell className="f2l-study-layout">
      <SectionNavigation label={showTerminology ? terminology : label} items={[{ id: 'section-0', label, active: !showTerminology, onSelect: openComparison }, { id: 'section-1', label: terminology, active: showTerminology, onSelect: openTerminology }]} />
      <div className="f2l-study-main">
        {showTerminology ? <IntroReading key="terminology" label={terminology} videoClassName="f2l-terminology-video-dialog"
          video={<NonstandardIntro orientation={orientation} terminologyOnly />}>
          <TerminologyReading orientation={orientation} />
        </IntroReading> : <IntroReading key="comparison" label={label} video={<IntroComparisonVideo orientation={orientation} />}>
          <ReadingFit>
            <IntroGoalDiagram orientation={orientation} />
          </ReadingFit>
        </IntroReading>}
        <StudyActions onPrevious={showTerminology ? openComparison : undefined}
          onContinue={showTerminology ? onNextChapter : openTerminology} />
      </div>
    </TutorialNavigationShell>;
  }

  return <>{stepId === 'lesson-14' && <TutorialNavigationShell className="f2l-study-layout">
        <SectionNavigation label={tr(section === 'comparison' ? { zh: 'F2L与层先法的区别', en: 'F2L vs. layer-by-layer' } : section === 'lbl' ? { zh: '层先法的前两层', en: 'The first two layers with LBL' } : { zh: 'F2L', en: 'F2L' })} items={[{ id: 'section-2', label: tr({ zh: "F2L与层先法的区别", en: "F2L vs. layer-by-layer" }), active: section === 'comparison', onSelect: () => setSection('comparison') }, { id: 'section-3', label: tr({ zh: "层先法的前两层", en: "The first two layers with LBL" }), active: section === 'lbl', onSelect: () => setSection('lbl') }, { id: 'section-4', label: "F2L", active: section === 'f2l', onSelect: () => setSection('f2l') }]} />
        <div className="f2l-study-main">
        {section === 'comparison' && <IntroComparison orientation={orientation} onContinue={() => setSection('lbl')} />}
        {section === 'lbl' && <>
          <FirstTwoLayersIntro key={`lbl-${orientation}`} orientation={orientation} method="lbl" />
          <StudyActions onPrevious={() => setSection('comparison')} onContinue={() => setSection('f2l')} />
        </>}
        {section === 'f2l' && <>
          <FirstTwoLayersIntro key={`f2l-${orientation}`} orientation={orientation} method="f2l" />
          <StudyActions onPrevious={() => setSection('lbl')} onContinue={onNextChapter} />
        </>}
        </div>
      </TutorialNavigationShell>}

      {stepId === 'lesson-2' && <TutorialNavigationShell className="f2l-study-layout">
        <SectionNavigation label={tr({ zh: '认识四种三步基态', en: 'Meet the four three-move cases' })} items={[{ id: 'section-5', label: tr({ zh: "认识四种三步基态", en: "Meet the four three-move cases" }), active: true, onSelect: () => { } }]} />
        <div className="f2l-study-main">

        <ReadingFit><div className="f2l-recognition" data-tutorial-layout="E">
          {chapterCases.map((item, index) => <figure key={item.id}>
            <VisualCube view="iso" size={190} faceletColors={diagrams[index]} interactive enlargeable alt={item.name} />
            <figcaption>{item.name}</figcaption>
          </figure>)}
        </div></ReadingFit>

        <StudyActions onContinue={onNextChapter} />
        </div>
      </TutorialNavigationShell>}

</>;
}
