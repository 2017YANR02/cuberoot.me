'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { VideoViewSettings } from './VideoViewSettings';
import { prepareReplay, replayGrid, turnAt, type Replay } from './puzzleReplay';
import { drawPuzzleFrame } from './drawPuzzleFrame';
import { useT } from '@/hooks/useT';
import { reviewIndex } from '@/lib/video-recon/engine/frame-review';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { usesCubeReplay, type MultiResult } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

const FourPlayback = dynamic(() => import('./FourPlayback'), { ssr: false });

const initialView = { yaw: 0, pitch: 0 };
const fallback = { yaw: .42, pitch: .53, roll: 0, perspective: .08 };
type Orbit = typeof initialView;

function draw(canvas: HTMLCanvasElement, replay: Replay, orbit: Orbit, time: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { puzzle, radius } = replay;
  const { frame, progress } = turnAt(replay, time);
  const view = replay.views[reviewIndex(replay.views, time)] ?? fallback;
  const pose = camera({
    x: canvas.width / 2, y: canvas.height / 2, scale: canvas.height * .465 / radius,
    perspective: Math.min(.3 / radius, Math.max(0, view.perspective)),
    yaw: view.yaw + orbit.yaw, pitch: view.pitch + orbit.pitch, roll: view.roll,
  });
  drawPuzzleFrame(ctx, puzzle, frame, pose, progress);
}

export default function PuzzlePlayback({ result, position, playing, readTime, replayIndex, settingsHost, sourceSettings, setGrid }: {
  setGrid: VideoWorkspace['setReplayGrid'];
  settingsHost: HTMLDivElement | null;
  sourceSettings?: ReactNode;
  result: MultiResult; position: number; playing: boolean; readTime: VideoWorkspace['readReviewPlaybackTime']; replayIndex?: number;
}) {
  const t = useT();
  const replay = useMemo(() => prepareReplay(result), [result]);
  useEffect(() => {
    const grid = replay && replayGrid(result, replay);
    if (grid) return setGrid(grid);
  }, [replay, result, setGrid]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; view: Orbit }>(undefined);
  const [orbit, setOrbit] = useState(initialView);
  // The first video frame at or after a turn's end may already show part
  // of the next turn. Hold the model at this turn's boundary during a replay.
  const pinned = replayIndex === undefined ? undefined : result.moves[replayIndex];
  const pausedAt = playing ? undefined : pinned ? Math.min(position, pinned.end) : position;
  const segment = result.status === 'partial' ? result.segment : undefined;
  const outside = !pinned && segment && (position < segment.start - .001 || position > segment.end + .001);
  useEffect(() => {
    const node = canvas.current;
    if (!node || !replay || outside) return;
    if (pausedAt !== undefined) {
      draw(node, replay, orbit, pausedAt);
      return;
    }
    let request: number;
    const tick = (now: number) => {
      const time = readTime(now);
      draw(node, replay, orbit, pinned ? Math.min(time, pinned.end) : time);
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [replay, orbit, pausedAt, readTime, outside, pinned]);
  if (!replay) return null;
  const label = segment ? t('片段回放', 'Segment replay') : t('候选解法回放', 'Proposed solution replay');
  if (usesCubeReplay(result)) return <FourPlayback result={result} track={replay.views} label={label} settingsHost={settingsHost} sourceSettings={sourceSettings}
    position={position} playing={playing} readTime={readTime} replayIndex={replayIndex} outside={!!outside} />;
  return <figure className="video-puzzle-playback">
    {outside && <span className="video-recon-muted">{t('当前位置不在已识别片段内', 'Outside the reconstructed segment')}</span>}
    <canvas hidden={outside} ref={canvas} width={640} height={480} aria-label={label}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, view: orbit };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (start?.id !== event.pointerId) return;
        setOrbit({
          yaw: start.view.yaw + (event.clientX - start.x) * .012,
          pitch: Math.max(-1.5, Math.min(1.5, start.view.pitch + (event.clientY - start.y) * .012)),
        });
      }}
      onLostPointerCapture={() => { drag.current = undefined; }} />
    <figcaption hidden={outside} className="video-recon-actions">
      <span className="video-recon-muted">{label}</span>
      {!outside && <VideoViewSettings host={settingsHost} onReset={() => setOrbit(initialView)}>
        {sourceSettings}
      </VideoViewSettings>}
    </figcaption>
  </figure>;
}
