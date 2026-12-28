import { useEffect, useRef, type RefObject } from 'react';
import { ReviewFailurePanel } from '@cuberoot/timer-ui/video/review';
import { useT } from '@/hooks/useT';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { reviewDiagnostic } from '@/lib/video-recon/engine/review-diagnostic';
import { RECONSTRUCTION_TIMEOUT_MS } from '@/lib/video-recon/engine/move-search-types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

type Playback = { movie: RefObject<HTMLVideoElement | null>; origin?: number }
  | { workspace: Pick<VideoWorkspace, 'requestReview' | 'togglePlayback' | 'getSnapshot'> };

export function ReviewFailure({ view, lastMoveTime, playback, position, playing }: {
  view: Parameters<typeof reviewDiagnostic>[0];
  lastMoveTime?: string;
  playback: Playback;
  position: number;
  playing: boolean;
}) {
  const request = useRef(0);
  const until = useRef<number | undefined>(undefined);
  const origin = 'movie' in playback ? playback.origin ?? 0 : 0;
  useEffect(() => () => { request.current++; }, []);
  useEffect(() => {
    if (!playing || until.current === undefined || position + origin < until.current) return;
    until.current = undefined;
    if ('movie' in playback) playback.movie.current?.pause();
    else if (playback.workspace.getSnapshot().running) void playback.workspace.togglePlayback();
  }, [position, playing, playback, origin]);

  async function seek(seconds: number, end?: number) {
    const token = ++request.current;
    until.current = undefined;
    if ('movie' in playback) {
      const video = playback.movie.current;
      if (!video) return;
      video.pause();
      video.currentTime = Math.max(0, seconds - origin);
      if (end !== undefined) {
        until.current = end;
        try { await video.play(); } catch { if (token === request.current) until.current = undefined; }
      }
    } else {
      await playback.workspace.requestReview(seconds);
      if (token === request.current && end !== undefined && !playback.workspace.getSnapshot().running) {
        until.current = end;
        await playback.workspace.togglePlayback();
      }
    }
  }

  return <ReviewFailurePanel report={{ ...reviewDiagnostic(view), partial: view.searchResult?.partial_review }} t={useT()} error={view.searchError}
    position={position + origin} onSeek={time => void seek(time)} onPlay={(start, end) => void seek(start, end)}
    onExport={async text => downloadBlob('video-recon-diagnostic.json', new Blob([text], { type: 'application/json' }))}
    lastMoveTime={lastMoveTime} timeoutMs={RECONSTRUCTION_TIMEOUT_MS} />;
}
