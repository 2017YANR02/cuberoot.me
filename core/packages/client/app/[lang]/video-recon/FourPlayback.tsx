'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Settings } from 'lucide-react';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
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

function viewpoints(result: MultiResult) {
  // Both engines use the same right-handed cube coordinates. The camera
  // basis belongs in the rows of the cube-to-screen rotation matrix.
  const matrix = new Matrix4();
  const angle = new Euler();
  return (result.diagnostics?.track ?? []).flatMap(({ time, pose, fit }) => {
    if (fit < .32 || !pose.every(Number.isFinite)) return [];
    const [x, y, scale, yaw, pitch, roll, perspective] = pose;
    const {right: r, up: u, toward: f} = camera({ x, y, scale, yaw, pitch, roll, perspective });
    matrix.set(r[0],r[1],r[2],0, u[0],u[1],u[2],0, f[0],f[1],f[2],0, 0,0,0,1);
    angle.setFromRotationMatrix(matrix);
    return [{timestamp: time, x: angle.x, y: angle.y, z: angle.z}];
  });
}

// The source movie owns the clock. Seek the existing simulator, including
// partial layer turns, instead of running a second playback clock.
export default function FourPlayback({ result, label, position, playing, readTime, replayIndex, outside }: {
  result: MultiResult; label: string; position: number; playing: boolean;
  readTime: VideoWorkspace['readReviewPlaybackTime']; replayIndex?: number; outside: boolean;
}) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const views = useMemo(() => viewpoints(result), [result]);
  const [following, setFollowing] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const settingsLabel = t('视角设置', 'View settings');
  usePopoverDismiss(settingsOpen, reason => {
    setSettingsOpen(false);
    if (reason === 'escape') trigger.current?.focus();
  }, panel, trigger);
  useEffect(() => {
    if (outside) setSettingsOpen(false);
  }, [outside]);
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
      if (!trigger.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node)) setFollowing(false);
    }}>
      {/* /sim takes the exact size via puzzleOrder even beyond the notation presets. */}
      <AlgSimPlayer ref={player} puzzle={cube === '7x7' ? '6x6' : cube} puzzleOrder={Number(cube[0])} set="" setup={setup} alg={alg}
        controlMode="none" hideResetView fillPane onReady={() => setReady(true)} />
      <button type="button" ref={trigger} className="video-four-gear" aria-label={settingsLabel}
        aria-expanded={settingsOpen} onClick={() => setSettingsOpen(open => !open)}>
        <Settings size={18} aria-hidden />
      </button>
      {settingsOpen && <div ref={panel} className="video-four-settings" role="group" aria-label={settingsLabel}>
        <button className="video-four-reset" type="button" onClick={() => {
          setFollowing(false);
          player.current?.resetView?.();
          setSettingsOpen(false);
          trigger.current?.focus();
        }}>
          <RotateCcw size={16} aria-hidden />{t('重置视角', 'Reset view')}
        </button>
        {!!views.length && <BoolToggle label={t('跟随视角', 'Follow orientation')} value={following} onChange={value => {
          setFollowing(value);
          if (!value) player.current?.resetView?.(240);
        }} />}
      </div>}
    </div>
    <figcaption hidden={outside}>
      <strong dir="ltr">{moves[active]?.token ?? t('起手', 'Start')}</strong>
      {moves[active]?.uncertain && <span>{t('待核对', 'Uncertain')}</span>}
    </figcaption>
  </figure>;
}
