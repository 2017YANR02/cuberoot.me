import { useEffect, useRef, type RefObject } from 'react';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { useT } from '@/hooks/useT';

export function TimerMoviePlayer({ playerRef, file, workspace, onPosition, start, end }: {
  playerRef: RefObject<HTMLVideoElement | null>;
  file: File;
  workspace?: VideoWorkspace;
  onPosition: (seconds: number) => void;
  start: number;
  end?: number;
}) {
  const t = useT();
  const overlay = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const video = playerRef.current;
    const canvas = overlay.current;
    const ctx = canvas?.getContext('2d');
    if (!video || !canvas || !ctx || !workspace) return;
    let callback: number | undefined;
    let displayedTime = start;
    const draw = (time: number) => {
      if (!video.videoWidth || !video.videoHeight) return;
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.round(video.videoWidth * scale), height = Math.round(video.videoHeight * scale);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      if (!video.seeking) workspace.drawTimerMovieWireframe(ctx, file, time);
    };
    const frame = (_now: number, info: VideoFrameCallbackMetadata) => {
      displayedTime = info.mediaTime;
      draw(displayedTime);
      callback = video.requestVideoFrameCallback(frame);
    };
    const sync = () => { displayedTime = video.currentTime; draw(displayedTime); };
    const metadata = () => { if (start > 0) video.currentTime = start; sync(); };
    const playback = () => {
      if (!video.paused && end !== undefined && (video.currentTime >= end || video.currentTime + .01 < start))
        video.currentTime = start;
      if (callback === undefined) sync();
    };
    const unsubscribe = workspace.subscribe(() => draw(displayedTime));
    video.addEventListener('loadedmetadata', metadata);
    video.addEventListener('seeking', sync);
    video.addEventListener('seeked', sync);
    video.addEventListener('timeupdate', playback);
    if (typeof video.requestVideoFrameCallback === 'function') callback = video.requestVideoFrameCallback(frame);
    const url = URL.createObjectURL(file);
    video.src = url;
    return () => {
      unsubscribe();
      if (callback !== undefined) video.cancelVideoFrameCallback(callback);
      video.removeEventListener('loadedmetadata', metadata);
      video.removeEventListener('seeking', sync);
      video.removeEventListener('seeked', sync);
      video.removeEventListener('timeupdate', playback);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    };
  }, [playerRef, file, workspace, start, end]);
  return <>
    <video ref={playerRef} className="timer-recorded-video" controls autoPlay muted loop playsInline
      onTimeUpdate={event => onPosition(event.currentTarget.currentTime)}
      aria-label={t('录像回放', 'Recording playback')} />
    <canvas ref={overlay} className="timer-movie-wireframe" aria-hidden="true" />
  </>;
}
