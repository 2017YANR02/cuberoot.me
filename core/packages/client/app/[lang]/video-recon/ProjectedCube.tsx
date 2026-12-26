import { ReviewCubeOrbit } from '@cuberoot/timer-ui/video/cube-orbit';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useCopy } from '@/hooks/useCopy';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { Copy } from '@app-foundation/icons/lucide';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { layerTransition, type CubePose, type Quaternion } from '@/lib/video-recon/engine/cube-motion';
import {
  CAMERA_ORIENTATION, displayMoveTokens, initialGripMoves, reorientedMoveTimeline,
} from '@/lib/video-recon/engine/cube-orientation';
import type { MoveStep } from '@/lib/video-recon/engine/move-search-types';
import { playbackTiming } from '@/lib/video-recon/engine/playback-timing';
import { projectedCubeAtFrame, type ProjectedCubeFrame } from '@/lib/video-recon/engine/projected-cube';
import { VIDEO_CUBE_ENGINES, type VideoCubeEngine } from '@/lib/video-recon/timed-cubing-cube';
import { LiveVideoNotation } from './LiveVideoNotation';
import type { VideoSolveAnalysisProps } from './VideoSolveAnalysis';

const VideoSolveAnalysis = dynamic(() => import('./VideoSolveAnalysis').then(module => module.VideoSolveAnalysis), {
  loading: () => <ContentSkeleton variant="text" />,
});

export function useVideoCubeEngine() {
  return useQueryState('renderer', parseAsStringEnum([...VIDEO_CUBE_ENGINES]).withDefault('three'));
}

interface Props {
  engine: VideoCubeEngine;
  solidFoundation?: boolean;
  onEngineChange: (engine: VideoCubeEngine) => void;
  pose?: CubePose;
  sourceTimestamp: number;
  reviewPlayback?: { playing: boolean; readTime: (now: number) => number };
  solved: boolean;
  steps: readonly MoveStep[];
  timeline: readonly ProjectedCubeFrame[];
  sourceFrame: number;
  sourceFps: number;
  clockFps?: number;
  playbackSpeed: number;
  live?: boolean;
  liveScramble?: string;
  solveStart?: number;
  children?: ReactNode;
  analysis?: Omit<VideoSolveAnalysisProps, 'onOpeningView'>;
}

export function ProjectedCube({ engine, onEngineChange, solidFoundation = false, pose, sourceTimestamp, reviewPlayback, solved, steps, timeline, sourceFrame, sourceFps, clockFps = sourceFps, playbackSpeed, live, liveScramble = '', solveStart = 0, analysis, children }: Props) {
  const t = useT();
  const [orientation, setOrientation] = useState(CAMERA_ORIENTATION);
  const openingView = useRef(CAMERA_ORIENTATION);
  const applyOpeningView = useCallback((next: Quaternion) => {
    openingView.current = next;
    setOrientation(next);
  }, []);
  const notationView = analysis ? CAMERA_ORIENTATION : orientation;
  const tokens = useMemo(() => displayMoveTokens(timeline.length
    ? reorientedMoveTimeline(timeline, steps, notationView, { fps: clockFps })
    : steps.map(step => ({ frame: step.frame_index, moves: step.state_moves, rotation: false }))),
  [timeline, steps, notationView, clockFps]);
  const setup = useMemo(() => initialGripMoves(timeline, notationView), [timeline, notationView]);
  const algorithm = [...setup, ...tokens.map(token => token.move)].join(' ');
  const { copy, feedback } = useCopy({ scope: algorithm, persist: 'all' });
  // During mobile analysis draw each measured pose once. Intermediate
  // animation frames compete with the next detector pass on the same GPU.
  const mobile = useIsMobile();
  const activeFrame = tokens.findLast(token => token.frame <= sourceFrame)?.frame;

  const sample = useCallback((frame: number) => projectedCubeAtFrame(timeline,frame), [timeline]);
  const timing = playbackTiming(sourceFps, playbackSpeed);
  const copyAlgorithm = () => copy(algorithm);

  const sourceNotation = (pose || steps.length > 0) && <div className="video-recon-notation">
    {!analysis && <strong>{solved ? t('完整复盘', 'Full reconstruction') : t('部分复盘', 'Partial reconstruction')}</strong>}
    {timeline.length > 0 && <span>
      {t('打乱后的起手转体', 'Cube rotations after scrambling')} <code>{setup.join(' ') || t('无需转体', 'No rotation')}</code>
    </span>}
    <div className="video-recon-moves" aria-label={t('动作序列', 'Move sequence')}>
      {tokens.map((token, index) => <code key={index} data-future={token.frame > sourceFrame}
        aria-current={token.frame === activeFrame ? 'step' : undefined}>{token.move}</code>)}
    </div>
    {algorithm && <div className="video-recon-actions">
      <button type="button" className="btn-secondary" onClick={() => void copyAlgorithm()}>
        <Copy size={15} aria-hidden />{t('复制复盘公式', 'Copy reconstruction')}
      </button>
      <span role="status">{feedback ? (feedback.copied ? t('已复制', 'Copied') : t('无法复制，请手动选择公式。', 'Clipboard unavailable. Select the moves to copy them.')) : ''}</span>
    </div>}
  </div>;

  return <div className="video-recon-cube">
    <ReviewCubeOrbit engine={engine} onEngineChange={onEngineChange} solidFoundation={solidFoundation} t={t}
      pose={pose} live={live} sourceTimestamp={sourceTimestamp} clockFps={clockFps} reviewPlayback={reviewPlayback}
      sample={timeline.length ? sample : undefined} transitionFor={live && mobile ? undefined : layerTransition} transitionMs={live ? timing.frameIntervalMs : timing.transitionMs}
      orientation={orientation} setOrientation={setOrientation} openingView={openingView.current} />
    {(live || analysis || sourceNotation || children) && <section className="video-recon-result-notation" aria-label={t('复盘结果', 'Reconstruction')}>
      {live ? <LiveVideoNotation key={JSON.stringify([liveScramble, solveStart])}
        scramble={liveScramble} steps={steps} frame={sourceFrame} fps={clockFps} start={solveStart} /> : analysis ?
        <VideoSolveAnalysis {...analysis} onOpeningView={applyOpeningView}
          sourceAlgorithm={algorithm} fallbackNotation={sourceNotation} /> : sourceNotation}
      {children}
    </section>}
  </div>;
}
