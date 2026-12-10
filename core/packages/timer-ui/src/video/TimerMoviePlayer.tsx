import { useEffect, useRef, useState, type RefObject } from 'react';

// A remote media route sends only the video track. Keep annotated playback
// on the mirrored page so its sibling canvas is included in the picture.
export const inlineReviewVideoProps = {
  disableRemotePlayback: true,
  'x-webkit-airplay': 'deny',
} as const;

interface MovieOverlay {
  subscribe(listener: () => void): () => void;
  drawTimerMovieWireframe(ctx: CanvasRenderingContext2D, file: File, timestamp: number): void;
}

export function TimerMoviePlayer({ playerRef, file, url, poster, workspace, onPosition, onPlayingChange, onError, start, end, label, drawWireframe, fittedThrough, autoPlay = true, completed = false, controlsOnDemand = completed }: {
  playerRef: RefObject<HTMLVideoElement | null>;
  file?: File;
  url?: string;
  poster?: string;
  label: string;
  autoPlay?: boolean;
  completed?: boolean;
  controlsOnDemand?: boolean;
  fittedThrough?: number;
  workspace?: MovieOverlay;
  drawWireframe?: (ctx: CanvasRenderingContext2D, time: number) => void;
  onError?: () => void;
  onPlayingChange?: (playing: boolean) => void;
  onPosition: (seconds: number) => void;
  start: number;
  end?: number;
}) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { setRevealed(false); }, [completed, controlsOnDemand, url, file]);
  const finished = useRef(completed);
  finished.current = completed;
  const showControls = !controlsOnDemand || revealed;
  const drawRef = useRef(drawWireframe);
  drawRef.current = drawWireframe;
  const hasOverlay = Boolean(workspace || drawWireframe);
  const overlay = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<() => void>(undefined);
  const limit = useRef(fittedThrough);
  limit.current = fittedThrough;
  const bufferedPreview = fittedThrough !== undefined;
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
      if (!video.paused && end !== undefined && video.currentTime >= end && finished.current) {
        video.pause();
        video.currentTime = end;
      } else if (!video.paused && end !== undefined && (video.currentTime >= end || video.currentTime + .01 < start)) {
        video.currentTime = start;
      }
      if (callback === undefined) sync();
    };
    redraw.current = () => draw(displayedTime);
    const unsubscribe = workspace?.subscribe(redraw.current);
    video.addEventListener('loadedmetadata', metadata);
    video.addEventListener('seeking', sync);
    video.addEventListener('seeked', sync);
    video.addEventListener('timeupdate', playback);
    if (hasOverlay && typeof video.requestVideoFrameCallback === 'function') callback = video.requestVideoFrameCallback(frame);
    const objectURL = file && URL.createObjectURL(file);
    video.src = objectURL ?? url!;
    return () => {
      redraw.current = undefined;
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
  useEffect(() => {
    const video = playerRef.current;
    if (!video || !bufferedPreview) return;
    let buffering = true;
    let animation: number;
    const pace = () => {
      const through = limit.current;
      if (through === undefined) return;
      const ahead = through - video.currentTime;
      const complete = end !== undefined && through >= end;
      // Follow the fitter's clock. A small lead absorbs uneven frame batches.
      if (buffering) {
        if (video.readyState >= 2 && (complete || ahead >= 0.15)) {
          buffering = false;
          void video.play().catch(() => {});
        }
      } else if (!video.paused && !complete && ahead < 0.025) {
        buffering = true;
        video.pause();
      }
      const rate = complete ? 1 : Math.min(1, Math.max(0.25, Math.round(ahead / 0.30 * 20) / 20));
      if (video.playbackRate !== rate) video.playbackRate = rate;
      animation = requestAnimationFrame(pace);
    };
    animation = requestAnimationFrame(pace);
    return () => {
      cancelAnimationFrame(animation);
      video.playbackRate = 1;
      if (buffering && autoPlay) void video.play().catch(() => {});
    };
  }, [bufferedPreview, playerRef, end, autoPlay]);
  useEffect(() => {
    if (playerRef.current?.paused) redraw.current?.();
  }, [fittedThrough, playerRef]);
  useEffect(() => {
    if (completed) playerRef.current?.pause();
  }, [completed, playerRef]);
  return <>
    <video ref={playerRef} {...(hasOverlay && inlineReviewVideoProps)} poster={poster} onError={onError} className="timer-recorded-video" controls={showControls} tabIndex={showControls ? undefined : 0}
      onClick={() => setRevealed(true)} onKeyDown={event => {
        if (!showControls && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setRevealed(true); }
      }} autoPlay={autoPlay && !bufferedPreview} muted loop={autoPlay} playsInline
      onPlay={event => {
        if (completed && end !== undefined && event.currentTarget.currentTime >= end) event.currentTarget.currentTime = start;
        onPlayingChange?.(true);
      }} onPause={() => onPlayingChange?.(false)}
      onTimeUpdate={event => onPosition(event.currentTarget.currentTime)}
      aria-label={label} />
    {hasOverlay && <canvas ref={overlay} className="timer-movie-wireframe" aria-hidden="true" />}
  </>;
}
