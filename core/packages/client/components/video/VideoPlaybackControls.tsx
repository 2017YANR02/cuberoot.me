'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Settings } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { VideoSeekBar } from './VideoSeekBar';
import './lesson-video-player.css';

export function formatPlaybackTime(time: number) {
  const seconds = Number.isFinite(time) ? Math.max(0, Math.floor(time)) : 0;
  const minutes = Math.floor(seconds / 60);
  return `${minutes >= 60 ? `${Math.floor(minutes / 60)}:` : ''}${minutes >= 60 ? String(minutes % 60).padStart(2, '0') : minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

export function useVideoControlsVisibility(playing: boolean | undefined) {
  const [visible, setVisible] = useState(true);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reveal = useCallback(() => {
    clearTimeout(idle.current);
    setVisible(true);
    idle.current = setTimeout(() => setVisible(false), 2600);
  }, []);
  useEffect(() => {
    if (playing !== undefined) reveal();
    return () => clearTimeout(idle.current);
  }, [playing, reveal]);
  return {
    visible, reveal,
    surfaceEvents: {
      onPointerEnter: reveal, onPointerLeave: reveal, onPointerMove: reveal,
      onPointerDown: reveal, onFocus: reveal,
    },
  };
}

export function VideoSettingsButton({ open, ...props }: ComponentProps<'button'> & { open: boolean }) {
  const t = useT();
  return <button {...props} type="button" className={`lesson-video-button lesson-video-icon lesson-video-settings${open ? ' is-open' : ''}`}
    aria-label={t('设置', 'Settings')} aria-haspopup="dialog" aria-expanded={open}><Settings aria-hidden /></button>;
}

interface Props {
  playing: boolean;
  replay?: boolean;
  label?: string;
  visibility: ReturnType<typeof useVideoControlsVisibility>;
  keepVisible?: boolean;
  position: number;
  total: number;
  buffered?: number;
  step: number;
  currentTime: string;
  durationTime: string;
  onSeek: (position: number) => void;
  onPlay: () => void;
  playDisabled?: boolean;
  afterPlay?: ReactNode;
  afterTime?: ReactNode;
  filmstrip?: ReactNode;
  seekMarkers?: ReactNode;
  trimHandles?: ReactNode;
  renderSeekPreview?: ComponentProps<typeof VideoSeekBar>['renderSeekPreview'];
  actions: ReactNode;
}

export function VideoPlaybackControls({ playing, replay = false, label, visibility, keepVisible, position, total, buffered = 0,
  step, currentTime, durationTime, onSeek, onPlay, playDisabled, afterPlay, afterTime, filmstrip, seekMarkers, trimHandles, renderSeekPreview, actions }: Props) {
  const t = useT();
  const [hovered, setHovered] = useState(false);
  const playLabel = playing ? t('暂停', 'Pause') : replay ? t('重播', 'Replay') : t('播放', 'Play');
  const time = currentTime && durationTime ? `${currentTime} / ${durationTime}` : currentTime;
  const playButton = <button type="button" className="lesson-video-button lesson-video-icon"
    aria-label={playLabel} onClick={onPlay} disabled={playDisabled}>
    {playing ? <Pause fill="currentColor" /> : replay ? <RotateCcw aria-hidden /> : <Play fill="currentColor" />}
  </button>;
  return <div className="video-player-bottom-overlay lesson-video-controls" role="group" aria-label={label ?? t('视频播放控件', 'Video playback controls')}
    data-visible={visibility.visible || hovered || !!keepVisible}
    onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(true); }}
    onPointerMove={event => event.stopPropagation()}
    onPointerLeave={() => { setHovered(false); visibility.reveal(); }}>
    <VideoSeekBar position={position} total={total} buffered={buffered} step={step} time={time} currentTime={currentTime} playButton={playButton}
      filmstrip={filmstrip} seekMarkers={seekMarkers} trimHandles={trimHandles} renderSeekPreview={renderSeekPreview} onSeek={onSeek}>
      <div className="lesson-video-toolbar">
        <div className="lesson-video-left">
          {playButton}
          {afterPlay}
          <span className="lesson-video-time">{time}</span>
          {afterTime}
        </div>
        <div className="lesson-video-right">{actions}</div>
      </div>
    </VideoSeekBar>
  </div>;
}
