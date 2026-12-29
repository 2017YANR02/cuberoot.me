'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { isVideoReviewSnapshot, type VideoReviewSnapshot } from '@cuberoot/shared/timer/video-share';
import { ReviewResultView } from '@cuberoot/timer-ui/video/result';
import { ReviewResultPanels } from '@cuberoot/timer-ui/video/review';
import { drawSharedWireframe } from '@cuberoot/timer-ui/video/wireframe';
import { TimerMoviePlayer } from '@cuberoot/timer-ui/video/movie-player';
import type { VideoCubeEngine } from '@cuberoot/timer-ui/video/timed-cubing-cube';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { reconInspectionOrientations, reconWasteBrackets } from '@/lib/recon-alg-utils';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import { apiUrl } from '@/lib/api-base';
import '../../video-recon/video-recon.css';
import '@cuberoot/timer-ui/video/review.css';
import '@cuberoot/timer-ui/recon/solution-view.css';

export default function SharedVideoReview({ id }: { id: string }) {
  const t = useT();
  const language = useLang();
  const player = useRef<HTMLVideoElement>(null);
  const [result, setResult] = useState<VideoReviewSnapshot>();
  const [error, setError] = useState(false);
  const [movieError, setMovieError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [engine, setEngine] = useState<VideoCubeEngine>('three');
  const url = apiUrl('/v1/timer/video-shares/' + encodeURIComponent(id));
  useEffect(() => {
    const controller = new AbortController();
    window.dispatchEvent(new Event('app-boot-stop'));
    void fetch(url + '?v=2', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!isVideoReviewSnapshot(data)) throw new Error();
      if (!controller.signal.aborted) { setTime(data.start); setResult(data); }
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [url]);
  const presentation = useMemo<ReviewResult | undefined>(() => result && ({
    ...result, inspectionColors: reconInspectionOrientations(result.text).map(row => [row.line, row.colors]),
    wasteBrackets: [...reconWasteBrackets(result.text, result.scramble)],
  }), [result]);
  return <main className="video-recon-page" data-review-results="">
    <h1>{t('视频复盘', 'Video review')}</h1>
    {result && presentation ? <ReviewResultPanels actions={movieError && <span role="alert">
      {t('无法播放这段录像，请尝试其他浏览器。', 'Could not play this recording. Try another browser.')}
    </span>} movie={<TimerMoviePlayer playerRef={player} label={t('复盘视频', 'Review video')}
      url={url + '/movie'} transform={result.transform} start={result.start} end={result.end} onPosition={setTime} onPlayingChange={setPlaying} onError={() => setMovieError(true)}
      drawWireframe={result.wireframes?.length ? (ctx, timestamp) => drawSharedWireframe(ctx, result.wireframes!, timestamp, result.transform) : undefined}
      completed controlsOnDemand={false} autoPlay={false} />}>
      <ReviewResultView result={presentation} origin={window.location.origin} language={language} engine={engine} onEngineChange={setEngine}
        movieTime={time} timeMs={(time - result.start) * 1000} playing={playing} readTime={() => player.current?.currentTime ?? time}
        onSeek={ms => { if (player.current) player.current.currentTime = result.start + ms / 1000; }} />
    </ReviewResultPanels> : <p role="status">{error ? t('无法打开这个分享链接。', 'Could not open this shared review.')
      : t('正在加载视频复盘…', 'Loading video review…')}</p>}
  </main>;
}
