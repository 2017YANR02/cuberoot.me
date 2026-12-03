'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import VideoProgress from '../components/VideoProgress';
import ReadingFit from '../components/ReadingFit';
import { Play } from '@app-foundation/icons/lucide';
import SettingsDialog from '@/components/SettingsDialog';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { T, tr } from '@/i18n/tr';
import { CORNER_POSITION, LESSON_STICKERING, LBL_INITIAL_VIEW, LBL_LEARNING_FOCUS } from './content';
import { crossStickering } from './cross-display';
import { usePlayerVisible } from './use-player-visible';
import { StageImage } from './StageImage';

const crossInitialView = { ...LBL_INITIAL_VIEW, x: -Math.PI / 9 };
const undersideTilt = -Math.PI / 2 - LBL_INITIAL_VIEW.x;
const timingScale = 1.3;
const cross = ['D1', 'D3', 'D4', 'D5', 'D7'];
const phases: readonly {
  duration: number;
  stickers?: readonly string[];
  tilt?: number;
  fadeOut?: boolean;
}[] = [
  { duration: 1400 },
  { duration: 850, tilt: undersideTilt },
  { duration: 650, stickers: cross },
  { duration: 400 },
  { duration: 650, stickers: cross },
  { duration: 400 },
  { duration: 650, stickers: cross },
  { duration: 850, tilt: -undersideTilt },
  { duration: 450, fadeOut: true },
  { duration: 180, fadeOut: true },
];
const noStickers: readonly string[] = [];

// Use the animation's own clock, including its pauses and reset, rather than a second timer.
function updateTimelineProgress(progress: (time: number) => void, timeline: readonly { duration: number }[], index: number, elapsed: number, scale: number, offset: number) {
  const completed = timeline.slice(0, index).reduce((sum, phase) => sum + phase.duration, 0);
  progress(offset + (completed + elapsed) * scale);
}

function locatePhase(timeline: readonly { duration: number }[], time: number) {
  let index = 0;
  let elapsed = Math.max(0, time);
  while (index < timeline.length - 1 && elapsed >= timeline[index].duration) elapsed -= timeline[index++].duration;
  return { index, elapsed: Math.min(elapsed, timeline[index].duration) };
}
const ease = (t: number) => t * t * (3 - 2 * t);

type PlaybackProps = {
  progress: (time: number) => void;
  clock: RefObject<number>;
  seekVersion: number;
  paused: boolean;
  onComplete: () => void;
  onFade: (fading: boolean) => void;
};

function CrossPlayback({ progress, clock, seekVersion, paused, onComplete, onFade }: PlaybackProps) {
  const player = useRef<AlgPlayerHandle>(null);
  const visible = usePlayerVisible(player, 'cross-overview');
  const [phaseIndex, setPhaseIndex] = useState(0);
  const phase = phases[phaseIndex];

  useEffect(() => {
    if (!visible) return;
    let frame = 0;
    let { index, elapsed } = locatePhase(phases, clock.current / timingScale);
    let previousTime: number | undefined;
    let tilt = 0;
    for (let i = 0; i <= index; i++) {
      const phase = phases[i];
      const fraction = i < index ? 1 : ease(elapsed / phase.duration);
      tilt += (phase.tilt ?? 0) * fraction;
    }
    player.current?.resetView?.();
    player.current?.orbitView?.(0, tilt);
    setPhaseIndex(index);
    onFade(Boolean(phases[index].fadeOut));

    const tick = (now: number) => {
      const phase = phases[index];
      const previousFraction = elapsed / phase.duration;
      const frameTime = Math.min(now - (previousTime ?? now), 50);
      elapsed = Math.min(phase.duration, elapsed + (paused ? 0 : frameTime / timingScale));
      previousTime = now;
      if (phase.tilt !== undefined) {
        player.current?.orbitView?.(0, phase.tilt * (ease(elapsed / phase.duration) - ease(previousFraction)));
      }
      if (!paused && elapsed === phase.duration && !player.current?.isUserMovePending?.()) {
        if (index === phases.length - 1) {
          updateTimelineProgress(progress, phases, index, elapsed, timingScale, 0);
          onComplete();
          return;
        }
        index += 1;
        elapsed = 0;
        const next = phases[index];
        if (next.fadeOut) onFade(true);
        setPhaseIndex(index);
      }
      updateTimelineProgress(progress, phases, index, elapsed, timingScale, 0);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, progress, clock, seekVersion, paused, onComplete, onFade]);

  return <div className="lbl-auto-player" data-visible={visible && !phase.fadeOut}>
    <AlgPlayer ref={player} puzzle="3x3" engine="sim" set={LESSON_STICKERING.cross}
      alg="" startSolved orientation="z2" sceneRot={LBL_INITIAL_VIEW}
      stickeringAtStep={crossStickering}
      highlightedStickers={phase.stickers ?? noStickers}
      controlMode="none" hideResetView interactionMode="none" fillPane />
  </div>;
}

const bottomView = { x: -Math.PI / 2, y: 0, z: 0 };
// The J permutation exchanges DF (green) and DL (red), leaving every white edge down.
const swappedCrossSetup = `z2 ${CORNER_POSITION} z2`;
const comparisonPhases: readonly {
  duration: number; orbit?: boolean; turn?: boolean; feedback?: boolean;
}[] = [
  { duration: 1300 },
  { duration: 1600, orbit: true },
  { duration: 700 },
  { duration: 1400, turn: true },
  { duration: 1400, turn: true },
  { duration: 1400, turn: true },
  { duration: 3000, feedback: true },
];
const overviewDuration = phases.reduce((sum, phase) => sum + phase.duration, 0) * timingScale;
const animationDuration = overviewDuration + comparisonPhases.reduce((sum, phase) => sum + phase.duration, 0);
const comparisonCaption = {
  zh: '特别注意：四条白棱侧面颜色也要和中心颜色相同',
  en: 'Pay attention: The side colors of all four white edges must also match their centers',
};

function CrossComparison({ reducedMotion, progress, clock, seekVersion, paused, onFade }: Omit<PlaybackProps, 'onComplete'> & { reducedMotion: boolean }) {
  const left = useRef<AlgPlayerHandle>(null);
  const right = useRef<AlgPlayerHandle>(null);
  const leftVisible = usePlayerVisible(left, 'cross-comparison-left');
  const rightVisible = usePlayerVisible(right, 'cross-comparison-right');
  const visible = leftVisible && rightVisible;
  const [phaseIndex, setPhaseIndex] = useState(0);
  const phase = comparisonPhases[phaseIndex];

  useEffect(() => {
    if (!visible) return;
    let frame = 0;
    let { index, elapsed } = locatePhase(comparisonPhases, reducedMotion ? 0 : clock.current - overviewDuration);
    let pitch = 0;
    let yaw = 0;
    for (let i = 0; i <= index; i++) {
      const phase = comparisonPhases[i];
      const time = i < index ? phase.duration : elapsed;
      if (phase.orbit) {
        const fraction = ease(time / phase.duration);
        pitch += (crossInitialView.x - bottomView.x) * fraction;
        yaw += crossInitialView.y * fraction;
      }
      if (phase.turn) yaw -= Math.PI / 2 * (1 - (1 - Math.min(time / 715, 1)) ** 2);
    }
    for (const player of [left, right]) {
      player.current?.resetView?.();
      player.current?.orbitView?.(0, pitch);
      player.current?.orbitView?.(yaw, 0);
    }
    setPhaseIndex(index);
    onFade(false);
    let previousTime: number | undefined;
    const tick = (now: number) => {
      const phase = comparisonPhases[index];
      const duration = reducedMotion && phase.orbit ? 1 : phase.duration;
      const previousElapsed = elapsed;
      const previousProgress = elapsed / duration;
      elapsed = Math.min(duration, elapsed + (paused ? 0 : Math.min(now - (previousTime ?? now), 50)));
      previousTime = now;
      if (phase.orbit) {
        const progress = elapsed / duration;
        const ease = (t: number) => t * t * (3 - 2 * t);
        const delta = ease(progress) - ease(previousProgress);
        for (const player of [left, right]) {
          player.current?.orbitView?.(0, (crossInitialView.x - bottomView.x) * delta);
          player.current?.orbitView?.(crossInitialView.y * delta, 0);
        }
      }
      if (phase.turn) {
        // One clock drives both views; separate move tweens start at different times.
        const turnDuration = reducedMotion ? 1 : 715;
        const easedTurn = (time: number) => 1 - (1 - Math.min(time / turnDuration, 1)) ** 2;
        const yaw = -Math.PI / 2 * (easedTurn(elapsed) - easedTurn(previousElapsed));
        for (const player of [left, right]) player.current?.orbitView?.(yaw, 0);
      }
      if (!paused && elapsed === duration && !left.current?.isUserMovePending?.() && !right.current?.isUserMovePending?.()) {
        if (reducedMotion && phase.feedback) return;
        if (index === comparisonPhases.length - 1) {
          updateTimelineProgress(progress, comparisonPhases, index, elapsed, 1, overviewDuration);
          return;
        }
        index += 1;
        elapsed = 0;
        setPhaseIndex(index);
      }
      if (!reducedMotion) updateTimelineProgress(progress, comparisonPhases, index, elapsed, 1, overviewDuration);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reducedMotion, progress, clock, seekVersion, paused, onFade]);

  return <>{[left, right].map((player, index) => <figure key={index}>
    <div className="lbl-cross-overview-cube" data-visible={visible}>
      <AlgPlayer ref={player} puzzle="3x3" engine="sim" set={LESSON_STICKERING.cross}
        alg="" setup={index === 0 ? swappedCrossSetup : undefined} startSolved={index === 1}
        orientation="z2" sceneRot={bottomView}
        stickeringAtStep={crossStickering}
        controlMode="none" hideResetView interactionMode="none" fillPane />
      {phase.feedback && <div className="lbl-cross-comparison-feedback">
        <TrainingFeedbackOverlay kind={index === 0 ? 'wrong' : 'correct'}
          correctLabel={tr({ zh: '棱块侧面与中心颜色相同', en: 'The edge side colors match their centers' })}
          wrongLabel={tr({ zh: '棱块侧面与中心颜色不同', en: 'The edge side colors do not match their centers' })} />
      </div>}
    </div>
  </figure>)}</>;
}

export default function CrossOverview() {
  const [open, setOpen] = useState(false);
  const label = tr({ zh: '观看底面十字演示', en: 'Watch the bottom cross demonstration' });
  const daisy = <StageImage stage="daisy" size={280} brightCenters />;
  const cross = <StageImage stage="cross" size={280} />;
  const trigger = <button type="button" className="lbl-term-link" aria-haspopup="dialog" onClick={() => setOpen(true)}>
    <Play size="0.8em" aria-hidden="true" />
    <T zh="中心对齐" en="matching their side centers" />
  </button>;
  return <ReadingFit>
    <div className="lbl-content lbl-content-reading" data-tutorial-layout="E">
      <section className="lbl-explanation"><ReadingFit pane>
        <div className="lbl-stage-overview">
          <figure>{daisy}</figure>
          <span className="lbl-stage-arrow" aria-hidden="true">⇒</span>
          <figure>{cross}</figure>
        </div>
        <p className="lbl-lead"><T
          zh={<>小花变成底面的白十字，四个白棱的侧面颜色也与{trigger}</>}
          en={<>The daisy becomes a white cross on the bottom, with all four white edges {trigger}</>}
        /></p>
        <p>{tr(LBL_LEARNING_FOCUS.cross)}</p>
      </ReadingFit></section>
    </div>
    {open && <SettingsDialog label={label} panelClassName="lbl-lesson-help-dialog lbl-cross-video-dialog" onClose={() => setOpen(false)}>
      <CrossOverviewAnimation />
    </SettingsDialog>}
  </ReadingFit>;
}

function CrossOverviewAnimation() {
  const [animate, setAnimate] = useState(false);
  const [continued, setContinued] = useState(false);
  const [fading, setFading] = useState(false);
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const [seekVersion, setSeekVersion] = useState(0);
  const [paused, setPaused] = useState(false);
  const progress = useCallback((value: number) => { clock.current = value; setTime(value); if (value >= animationDuration) setPaused(true); }, []);
  const showComparison = useCallback(() => { progress(overviewDuration); setContinued(true); setFading(false); }, [progress]);
  const restart = useCallback(() => {
    progress(0);
    setSeekVersion(version => version + 1);
    setContinued(false);
    setFading(false);
  }, [progress]);
  const seek = (value: number) => {
    progress(value);
    setContinued(value >= overviewDuration);
    setSeekVersion(version => version + 1);
    setFading(false);
  };
  const playback = { progress, clock, seekVersion, paused, onFade: setFading };
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { setAnimate(!motion.matches); restart(); };
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, [restart]);
  const showComparisonScene = continued || !animate;
  return <div className="lbl-cross-video-content">
    <section className="lbl-cross-video-stage">
      <div className={`lbl-cross-animation-scene${showComparisonScene ? '' : ' lbl-cross-single'}`}
        data-tutorial-mode="timeline" data-tutorial-layout={showComparisonScene ? 'E' : 'A'} data-fading={fading}>
        {showComparisonScene ? <>
          <div className="lbl-stage-overview lbl-cross-overview lbl-cross-comparison">
            <CrossComparison reducedMotion={!animate} {...playback} />
          </div>
          <p className="lbl-cross-video-caption">{tr(comparisonCaption)}</p>
        </> : <>
          <div className="lbl-cross-overview-cube">
            <CrossPlayback {...playback} onComplete={showComparison} />
          </div>
          <p className="lbl-cross-video-caption">{tr({
            zh: '调整视角，观察底面白色十字',
            en: 'Adjust the view to see the white cross on the bottom',
          })}</p>
        </>}
      </div>
    </section>
    {animate && <div className="lbl-cross-animation-progress">
      <VideoProgress time={time} duration={animationDuration} playing={!paused}
        onPlayingChange={playing => setPaused(!playing)} onSeek={seek} onReplay={restart} />
    </div>}
  </div>;
}
