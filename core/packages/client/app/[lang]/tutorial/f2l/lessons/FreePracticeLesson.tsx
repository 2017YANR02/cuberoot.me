'use client';

import useTeachingFollow from '../../components/useTeachingFollow';
import TutorialNavigationShell from '../../components/TutorialNavigationShell';

import { useCallback, useMemo, useState, type Ref } from 'react';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import { RotateCcw, Shuffle } from '@app-foundation/icons/lucide';
import { Tooltip } from '@/components/Tooltip';
import { tr, T } from '@/i18n/tr';
import { f2lPlaybackSections } from '../lib/cube-preview';
import { buildFreePracticeCases, freePlacementKey, placeFreePiece, SOLVED_FREE_PLACEMENT, type FreePlacement, type FreePracticeCase } from '../lib/free-practice';
import StudyActions from '../components/StudyActions';
import SectionNavigation from '../components/SectionNavigation';
import PairEditor from '../components/PairEditor';
import FreePracticeGuide from './FreePracticeGuide';

const NO_STOPS: readonly number[] = [];

export default function FreePracticeLesson({ orientation, pauseBetween, onDemonstrate, headingRef, initialPlacement }: {
  orientation: string; pauseBetween: boolean;
  onDemonstrate?: (exercise: FreePracticeCase) => void;
  headingRef?: Ref<HTMLHeadingElement>;
  initialPlacement?: FreePlacement;
}) {
  const embedded = Boolean(onDemonstrate);
  const table = useMemo(buildFreePracticeCases, []);
  const [placement, setPlacement] = useState(initialPlacement ?? SOLVED_FREE_PLACEMENT);
  const [preview, setPreview] = useState(false);
  const [guide, setGuide] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const exercise = table.get(freePlacementKey(placement));
  const sections = useMemo(() => f2lPlaybackSections(exercise?.alg ?? ''), [exercise?.alg]);
  const boundaries = useMemo(() => sections.slice(0, -1).map(section => section.end), [sections]);
  const playbackKey = freePlacementKey(placement) + ':' + orientation;
  const [playback, setPlayback] = useState({ key: '', step: 0 });
  const playbackStep = playback.key === playbackKey ? playback.step : 0;
  const { paneProps, playbackProps } = useTeachingFollow(playbackStep, `${playbackKey}:${preview}`);
  const activeSection = Math.max(0, sections.findIndex(section => playbackStep <= section.end));
  const choosePiece = useCallback((position: number) => setPlacement(current => placeFreePiece(current, position)), []);

  const reset = () => {
    setPlacement(SOLVED_FREE_PLACEMENT);
    setPreview(false);
    setPlayback({ key: '', step: 0 });
    setEditorVersion(current => current + 1);
  };
  const actions = <>
    <button type="button" className={embedded ? 'btn-primary' : 'f2l-restart'} disabled={!preview && !exercise?.alg} onClick={() => {
      if (onDemonstrate && exercise?.alg) {
        onDemonstrate(exercise);
        return;
      }
      setPlayback({ key: playbackKey, step: 0 });
      setPreview(current => !current);
    }}>
      {preview ? <T zh="重新摆放" en="Edit placement" /> : <T zh="演示复原" en="Play the solution" />}
    </button>
    {!embedded && <button type="button" className="f2l-restart" onClick={() => setGuide(true)}>
      <T zh="使用方法" en="How to use" />
    </button>}
  </>;
  const hasFormula = Boolean(exercise?.alg);
  const hiddenFormula = hasFormula ? undefined : { visibility: 'hidden' as const };
  const formula = <>
    <div className="f2l-stage-scramble" style={hiddenFormula} aria-hidden={!hasFormula}>
      <Tooltip content={tr({ zh: '打乱', en: 'Scramble' })}>{tip =>
        <span {...tip} className="f2l-teaching-alg-icon" tabIndex={0} role="img" aria-label={tr({ zh: '打乱', en: 'Scramble' })}><Shuffle size={19} aria-hidden="true" /></span>
      }</Tooltip><code>{hasFormula ? exercise?.setup : ''}</code>
    </div>
    <div className="f2l-free-solution" style={hiddenFormula} aria-hidden={!hasFormula}>
      <p className="f2l-caption"><T zh="公式" en="Algorithm" />&ensp;{exercise?.name}</p>
      <code {...paneProps} className="f2l-alg f2l-player-alg tutorial-follow-pane" data-site-surface="panel">
        {sections.map((section, index) => <span key={section.start}>
          {index > 0 && ' '}
          <span className="f2l-free-alg-section" aria-current={preview && activeSection === index ? 'step' : undefined}>{section.alg}</span>
        </span>)}
      </code>
    </div>
  </>;
  const workspace = guide ? <FreePracticeGuide table={table} orientation={orientation} onClose={() => setGuide(false)} /> :
      <div className={embedded ? 'f2l-catalog-picker' : 'f2l-lesson f2l-study-lesson'} data-tutorial-layout="F">
        <section {...playbackProps} className="f2l-demo" aria-label={tr({ zh: '自由练习魔方', en: 'Free practice cube' })}>
          <div className="f2l-cube">
            {preview && exercise ? <AlgPlayer puzzle="3x3" set="f2l-tutorial" engine="sim" setup={exercise.setup} alg={exercise.alg}
              orientation={orientation} fillPane autoPlay moveDurationMs={850} sectionPauseMs={2000}
              onStepChange={step => setPlayback({ key: playbackKey, step })}
              pauseAfterSteps={pauseBetween ? boundaries : NO_STOPS} />
              : <PairEditor key={editorVersion} setup={exercise?.setup ?? ''} orientation={orientation} onPiece={choosePiece} hideResetView />}
          </div>
          {!embedded && <div className="f2l-free-cube-actions">{actions}</div>}
        </section>
        {embedded ? <section className="f2l-catalog-picker-info">
          <div className="f2l-catalog-picker-heading">
            <h2 ref={headingRef} tabIndex={-1}><T zh="点选棱角位置" en="Select corner and edge positions" /></h2>
            <button type="button" className="btn-secondary f2l-catalog-picker-reset" onClick={reset}>
              <RotateCcw size={16} aria-hidden="true" /><T zh="重置" en="Reset" />
            </button>
          </div>
          <p><T zh="对照手上的魔方。点击角位移动角块，点击棱位移动棱块，重复点击可改变朝向。"
            en="Match your cube. Tap a corner or edge position to move the piece. Tap it again to change its orientation." /></p>
          <div className="f2l-catalog-picker-result">
            <p role="status">{hasFormula
              ? <><T zh="已匹配" en="Matched" />&ensp;{exercise?.name}</>
              : exercise
              ? <T zh="棱角已归位。点选其他位置可查看对应公式。" en="The pair is solved. Select another position to see its algorithm." />
              : <T zh="暂未收录对应公式" en="No matching algorithm is available yet" />}</p>
          </div>
          <div className="f2l-catalog-picker-actions">{actions}</div>
        </section> : <section className="f2l-guidance f2l-free-formulas" aria-label={tr({ zh: '练习公式', en: 'Practice algorithms' })}>
          {formula}
        </section>}
      </div>;

  if (embedded) return workspace;
  return <TutorialNavigationShell className="f2l-study-layout">
      <SectionNavigation label={tr({ zh: '自由练习', en: 'Free practice' })} items={[{ id: 'section-0', label: tr({ zh: '自由练习', en: 'Free practice' }), active: true, onSelect: () => { } }]} />
      <div className="f2l-study-main">
        {!exercise && <p role="status"><T zh="暂未收录这个情况的教学解法" en="A teaching solution for this case is not available yet" /></p>}
        {workspace}
        <StudyActions />
      </div>
    </TutorialNavigationShell>;
}
