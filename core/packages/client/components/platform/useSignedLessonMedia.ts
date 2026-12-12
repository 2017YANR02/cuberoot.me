'use client';

import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { PlatformPermissionError } from '@/lib/platform-gateway';
import { useT } from '@/hooks/useT';

/** The caller keys the player by the lesson or uploaded file. Renew only
 * in memory, retaining the current frame, time and playback settings. */
export function useSignedLessonMedia<T extends { expiresAt: string }>(
  load: (signal: AbortSignal) => Promise<T>,
  onVideoElement?: (video: HTMLVideoElement | null) => void,
) {
  const t = useT();
  const [media, setMedia] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [reload, setReload] = useState(0);
  const [transitionFrame, setTransitionFrame] = useState<string>();
  const element = useRef<HTMLMediaElement | null>(null);
  const resume = useRef<{ time: number; playing: boolean; rate: number; volume: number; muted: boolean } | null>(null);
  const attachVideo = useCallback((video: HTMLVideoElement | null) => { element.current = video; onVideoElement?.(video); }, [onVideoElement]);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let pending = false;
    let expires = Infinity;
    const renew = async () => {
      if (pending || controller.signal.aborted) return;
      clearTimeout(timer);
      pending = true;
      try {
        const value = await load(controller.signal);
        if (controller.signal.aborted) return;
        const player = element.current;
        if (player) resume.current ??= {
          time: player.currentTime, playing: !player.paused && !player.ended,
          rate: player.playbackRate, volume: player.volume, muted: player.muted,
        };
        if (player instanceof HTMLVideoElement && player.videoWidth && player.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          try {
            const frame = document.createElement('canvas');
            frame.width = Math.min(player.videoWidth, 640);
            frame.height = Math.round(frame.width * player.videoHeight / player.videoWidth);
            frame.getContext('2d')?.drawImage(player, 0, 0, frame.width, frame.height);
            setTransitionFrame(frame.toDataURL('image/jpeg', 0.8));
          } catch { /* The browser may restrict reading frames from a cross-origin source. */ }
        }
        setMedia(value);
        setError(null);
        expires = Date.parse(value.expiresAt);
        const delay = expires - Date.now() - 60_000;
        if (delay > 0) timer = setTimeout(() => void renew(), Math.min(delay, 2_147_483_647));
      } catch (reason) {
        if (controller.signal.aborted) return;
        if (reason instanceof PlatformPermissionError || !element.current?.src || expires <= Date.now()) {
          setError(reason instanceof Error ? reason : new Error(String(reason)));
        } else {
          timer = setTimeout(() => void renew(), 15_000);
        }
      } finally { pending = false; }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && expires - Date.now() <= 60_000) void renew();
    };
    void renew();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load, reload]);
  const onError = (event: SyntheticEvent<HTMLMediaElement>) => {
    const player = event.currentTarget;
    if (media && Date.parse(media.expiresAt) <= Date.now()) {
      if (resume.current) return;
      resume.current = { time: player.currentTime, playing: !player.paused && !player.ended, rate: player.playbackRate, volume: player.volume, muted: player.muted };
      setReload(value => value + 1);
    } else {
      setError(new Error(t('播放失败，请重新加载后再试。', 'Playback failed. Reload and try again.')));
    }
  };
  const onLoadedMetadata = (event: SyntheticEvent<HTMLMediaElement>) => {
    const player = event.currentTarget;
    const previous = resume.current;
    resume.current = null;
    if (!previous) return;
    player.currentTime = Number.isFinite(player.duration) ? Math.min(previous.time, player.duration) : previous.time;
    player.playbackRate = previous.rate;
    player.volume = previous.volume;
    player.muted = previous.muted;
    if (previous.playing) void player.play().catch(() => {});
  };
  const retry = () => {
    resume.current = null;
    setTransitionFrame(undefined);
    setError(null);
    setMedia(null);
    setReload(value => value + 1);
  };
  return { media, error, retry, attachVideo, element, resume, transitionFrame, setTransitionFrame, onError, onLoadedMetadata };
}
