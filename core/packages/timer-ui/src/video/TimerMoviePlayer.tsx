import { useEffect, useRef, type RefObject } from 'react';
interface MovieOverlay {
  subscribe(listener: () => void): () => void;
  drawTimerMovieWireframe(ctx: CanvasRenderingContext2D, file: File, timestamp: number): void;
}

export function TimerMoviePlayer({ playerRef, file, url, workspace, onPosition, start, end, label, drawWireframe, autoPlay = true }: {
  playerRef: RefObject<HTMLVideoElement | null>;
  file?: File;
  url?: string;
  label: string;
  autoPlay?: boolean;
  workspace?: MovieOverlay;
  drawWireframe?: (ctx: CanvasRenderingContext2D, time: number) => void;
  onPosition: (seconds: number) => void;
  start: number;
  end?: number;
}) {
  const drawRef = useRef(drawWireframe);
  drawRef.current = drawWireframe;
  const hasOverlay = Boolean(workspace || drawWireframe);
  const overlay = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const video = playerRef.current;
    const canvas = overlay.current;
    const ctx = canvas?.getContext('2d');
    if (!video || (!file && !url)) return;
    let callback: number | undefined;
    let displayedTime = start;
    const draw = (time: number) => {
      if (!canvas || !ctx || !video.videoWidth || !video.videoHeight) return;
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.round(video.videoWidth * scale), height = Math.round(video.videoHeight * scale);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      if (video.seeking) return;
      if (workspace && file) workspace.drawTimerMovieWireframe(ctx, file, time);
      else drawRef.current?.(ctx, time);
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
    const unsubscribe = workspace?.subscribe(() => draw(displayedTime));
    video.addEventListener('loadedmetadata', metadata);
    video.addEventListener('seeking', sync);
    video.addEventListener('seeked', sync);
    video.addEventListener('timeupdate', playback);
    if (hasOverlay && typeof video.requestVideoFrameCallback === 'function') callback = video.requestVideoFrameCallback(frame);
    const objectURL = file && URL.createObjectURL(file);
    video.src = objectURL ?? url!;
    return () => {
      unsubscribe?.();
      if (callback !== undefined) video.cancelVideoFrameCallback(callback);
      video.removeEventListener('loadedmetadata', metadata);
      video.removeEventListener('seeking', sync);
      video.removeEventListener('seeked', sync);
      video.removeEventListener('timeupdate', playback);
      video.removeAttribute('src');
      video.load();
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [playerRef, file, url, workspace, hasOverlay, start, end]);
  return <>
    <video ref={playerRef} className="timer-recorded-video" controls autoPlay={autoPlay} muted loop={autoPlay} playsInline
      onTimeUpdate={event => onPosition(event.currentTarget.currentTime)}
      aria-label={label} />
    {hasOverlay && <canvas ref={overlay} className="timer-movie-wireframe" aria-hidden="true" />}
  </>;
}
