'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Replay } from './puzzleReplay';
import { VideoViewSettings } from './VideoViewSettings';
import { Euler, Matrix4 } from 'three';
import BoolToggle from '@/components/BoolToggle';
import AlgSimPlayer from '@/components/AlgPlayer/AlgSimPlayer';
import '@/components/AlgPlayer/alg-sim-player.css';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { useT } from '@/hooks/useT';
import { reviewCubeEvent, type MultiResult } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { reviewIndex } from '@/lib/video-recon/engine/frame-review';
import { camera } from '@/lib/video-recon/multi/camera-fit';

function viewpoints(track: Replay['views']) {
  // Both engines use the same right-handed cube coordinates. The camera
  // basis belongs in the rows of the cube-to-screen rotation matrix.
  const matrix = new Matrix4();
  const angle = new Euler();
  return track.map(view => {
    const {right: r, up: u, toward: f} = camera(view);
    matrix.set(r[0],r[1],r[2],0, u[0],u[1],u[2],0, f[0],f[1],f[2],0, 0,0,0,1);
    angle.setFromRotationMatrix(matrix);
    return { timestamp: view.timestamp, x: angle.x, y: angle.y, z: angle.z };
  });
}

// The source movie owns the clock. Seek the existing simulator, including
// partial layer turns, instead of running a second playback clock.
export default function FourPlayback({ result, track, label, position, playing, readTime, replayIndex, outside, settingsHost, sourceSettings }: {
  track: Replay['views'];
  settingsHost: HTMLDivElement | null;
  sourceSettings?: ReactNode;
  result: MultiResult; label: string; position: number; playing: boolean;
  readTime: VideoWorkspace['readReviewPlaybackTime']; replayIndex?: number; outside: boolean;
}) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const views = useMemo(() => viewpoints(track), [track]);
  const [following, setFollowing] = useState(true);
  const { moves } = result;
  const cube = reviewCubeEvent(result.event) ?? '4x4';
  const setup = [result.segment?.setup ?? result.scramble, result.initialGrip].filter(Boolean).join(' ');
  const alg = useMemo(() => moves.map(m => m.token).join(' '), [moves]);
  const paused = playing ? undefined : position;
  const pinned = replayIndex === undefined ? undefined : moves[replayIndex];
  const active = replayIndex ?? moves.findLastIndex(m => m.start <= position + 1e-6);

  useEffect(() => {
    if (!ready || outside) return;
    let lastIndex = -2, lastFraction = -1;
    const draw = (timestamp: number) => {
      const time = pinned ? Math.min(pinned.end, timestamp) : timestamp;
      if (following && views.length) player.current?.setSceneRotation?.(views[reviewIndex(views, time)]);
      const i = replayIndex ?? moves.findLastIndex(m => m.start <= time + 1e-6);
      const move = moves[i];
      const fraction = !move || time < move.start ? 0 : time + 1e-6 >= move.end ? 1 :
        (time - move.start) / (move.end - move.start);
      if (i === lastIndex && fraction === lastFraction) return;
      lastIndex = i;
      lastFraction = fraction;
      if (fraction > 0 && fraction < 1) player.current?.seekTurn?.(i, fraction);
      else player.current?.seekStep?.(Math.max(0, i + fraction));
    };
    if (paused !== undefined) {
      draw(paused);
      return;
    }
    let handle: number;
    const tick = (now: number) => {
      draw(readTime(now));
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [moves, outside, paused, pinned, readTime, ready, replayIndex, views, following]);

  return <figure className="video-puzzle-playback video-four-playback" aria-label={label}>
    {outside && <span className="video-recon-muted">{t('当前位置不在已识别片段内', 'Outside the reconstructed segment')}</span>}
    <div className="video-four-sim" hidden={outside} onPointerDownCapture={event => {
      if (!(event.target as Element).closest('.video-four-tools')) setFollowing(false);
    }}>
      {/* /sim takes the exact size via puzzleOrder even beyond the notation presets. */}
      <AlgSimPlayer ref={player} puzzle={cube === '7x7' ? '6x6' : cube} puzzleOrder={Number(cube[0])} set="" setup={setup} alg={alg}
        controlMode="none" hideResetView fillPane onReady={() => setReady(true)} />
      {!outside && <VideoViewSettings host={settingsHost} onReset={() => {
        setFollowing(false);
        player.current?.resetView?.();
      }} followSetting={
        !!views.length && <BoolToggle label={t('跟随视角', 'Follow orientation')} value={following} onChange={value => {
          setFollowing(value);
          if (!value) player.current?.resetView?.(240);
        }} />
      }>
        {sourceSettings}
      </VideoViewSettings>}
    </div>
    <figcaption hidden={outside}>
      <strong dir="ltr">{moves[active]?.token ?? t('起手', 'Start')}</strong>
      {moves[active]?.uncertain && <span>{t('待核对', 'Uncertain')}</span>}
    </figcaption>
  </figure>;
}
