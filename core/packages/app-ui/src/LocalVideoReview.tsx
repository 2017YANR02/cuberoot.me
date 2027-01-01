import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Replace, RotateCcw } from 'lucide-react';
import { TimerRoomDialog } from '@cuberoot/timer-ui';
import { Spinner } from '@cuberoot/timer-ui/Spinner';
import { ReviewCubeOrbit } from '@cuberoot/timer-ui/video/cube-orbit';
import { measuredCubeSampler } from '@cuberoot/timer-ui/video/captured-cube-replay';
import { identity } from '@cuberoot/timer-ui/video/cube-replay-motion';
import type { VideoCubeEngine } from '@cuberoot/timer-ui/video/timed-cubing-cube';
import { VideoShareButton, type VideoShareTransport } from '@cuberoot/timer-ui/video/share';
import { TimerMoviePlayer } from '@cuberoot/timer-ui/video/movie-player';
import { ReviewDiagnosticExport, ReviewFailurePanel, type ReviewFailureReport, ReviewExitConfirmation, ReviewResultPanels, ReviewSourceAction, ReviewSourceChooser, ReviewStartButton, SolveRange, useReviewScramblePreference,
  type NativeReviewProcessing, type ReviewMovie, type ReviewPreview, type ReviewResult } from '@cuberoot/timer-ui/video/review';
import { useReviewProgress } from '@cuberoot/timer-ui/video/review-progress';
import { INITIAL_VIDEO_TRANSFORM, isIdentityVideoTransform, mapSourceCropToTransformed, mapTransformedCropToSource, transformVideoDimensions, untransformWireframePolygons, VideoImageTools, videoImageTransformCss } from '@cuberoot/timer-ui/video/image-tools';
import { VideoCropSelection } from '@cuberoot/timer-ui/video/crop-selection';
import type { ReviewCrop } from '@cuberoot/timer-ui/video/review';
import { packWireframe, strokeWireframe } from '@cuberoot/timer-ui/video/wireframe';
import { cameraFormatLabels, recordingPresets } from '@cuberoot/timer-ui/video/recording-formats';
import { trimRange } from '@cuberoot/timer-ui/video/solve-range';

import { ReviewCubeResult, type ReviewCubeComparison } from '@cuberoot/timer-ui/video/review-cube';

function localFailureReason(code: string) {
  switch (code) {
    case 'review_memory_budget': return 'memory_limit';
    case 'review_search_limit': return 'timeout';
    case 'Invalid review range': return 'invalid_range';
    case 'Invalid crop': return 'invalid_crop';
    case 'Video contains no frames':
    case 'Video decoder':
    case 'Video track unavailable':
    case 'Decoder has no video image':
    case 'Video track':
    case 'Movie timestamps':
    case 'No decoder output': return 'video_decode';
    case 'Detector input':
    case 'Detector output':
    case 'Detector inference failed': return 'detector';
    case 'Missing captured pose': return 'cache_merge';
    case 'unverified': return 'verify_moves';
    case 'no_solved_end':
    case 'no_supported_opening':
    case 'state_limit':
    case 'exhausted': return code;
    default: return 'native';
  }
}

export function LocalVideoReview({ cubeComparison, language, scramble, origin, processing, shareTransport, onSave, onClose, onDismissChange, onDialogVisibilityChange }: {
  language: 'en' | 'zh'; scramble: string; origin: string; processing: NativeReviewProcessing;
  shareTransport?: VideoShareTransport;
  cubeComparison?: ReviewCubeComparison;
  onSave?(review: ReviewResult, id: string, start: number): Promise<void>;
  onClose(): void; onDismissChange(dismiss: (() => boolean) | null): void;
  onDialogVisibilityChange?(visible: boolean): void;
}) {
  const t = useCallback((zh: string, en: string) => language === 'zh' ? zh : en, [language]);
  const [session] = useState(() => crypto.randomUUID());
  const [clip, setClip] = useState<ReviewMovie & { source: 'library' | 'camera' }>();
  const [enabled, setEnabled] = useReviewScramblePreference();
  const [range, setRange] = useState({ start: 0, end: 0 });
  const [crop, setCrop] = useState<ReviewCrop>();
  const [cropping, setCropping] = useState(false);
  const [transform, setTransform] = useState(INITIAL_VIDEO_TRANSFORM);
  const [selectedScramble, setSelectedScramble] = useState('');
  const [useSelectedScramble, setUseSelectedScramble] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [position, setPosition] = useState(0);
  const [phase, setPhase] = useState<'trim' | 'processing' | 'result'>('trim');
  const [picking, setPicking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState<ReviewFailureReport>();
  const failurePanel = useRef<HTMLDivElement>(null);
  const playUntil = useRef<number | undefined>(undefined);
  const dialogVisible = Boolean(clip || error || importing);
  useLayoutEffect(() => {
    if (!dialogVisible || !onDialogVisibilityChange) return;
    onDialogVisibilityChange(true);
    return () => onDialogVisibilityChange(false);
  }, [dialogVisible, onDialogVisibilityChange]);
  const frameFraction = useRef(0);
  const previewRows = useRef<ReviewPreview['frames']>([]);
  const liveCube = useRef<ReturnType<typeof measuredCubeSampler> | null>(null);
  const [cubeEngine, setCubeEngine] = useState<VideoCubeEngine>('three');
  const [cubeView, setCubeView] = useState(identity);
  const [fittedThrough, setFittedThrough] = useState<number>();
  const [result, setResult] = useState<ReviewResult>();
  const [viewer, setViewer] = useState<typeof import('@cuberoot/timer-ui/video/result') | null>();
  const opening = result?.notation?.inferred && result.notation.analysis.solved ? result.scramble : undefined;
  const [compact, setCompact] = useState<{opening: string; scramble: string}>();
  useEffect(() => {
    if (!opening) return;
    let active = true;
    void import('@cuberoot/timer-ui/video/solve-notation').then(m => m.compactVideoScramble(opening)).then(scramble => {
      if (active) setCompact({opening, scramble});
    }).catch(() => {});
    return () => { active = false; };
  }, [opening]);
  const inferredScramble = compact && compact.opening === opening ? compact.scramble : opening;
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    playUntil.current = undefined;
    const video = player.current;
    if (!failure || !video) return;
    failurePanel.current?.scrollIntoView?.({ block: 'nearest' });
    // Returning from processing mounts a fresh player. Seek once metadata is ready.
    const show = () => {
      video.pause();
      video.currentTime = failure.partial ? failure.partial.from_ms / 1000 : range.start;
      setPosition(video.currentTime);
    };
    if (video.readyState >= 1) show();
    else video.addEventListener('loadedmetadata', show, { once: true });
    return () => video.removeEventListener('loadedmetadata', show);
  }, [failure, range.start]);
  const readMovieTime = useCallback(() => player.current?.currentTime ?? 0, []);
  const [playing, setPlaying] = useState(false);
  const selected = useRef<string | undefined>(undefined);
  const alive = useRef(false);
  const pending = useRef<'pick' | 'review' | null>(null);
  useEffect(() => {
    alive.current = true;
    void processing.prepare?.(session).catch(() => {});
    return () => {
      alive.current = false;
      void processing.release(session).catch(() => {});
    };
  }, [session, processing]);
  const confirmExitRef = useRef(confirmExit);
  confirmExitRef.current = confirmExit;
  const canClose = useCallback(() => {
    // The system picker owns Back while the workspace is hidden.
    if (pending.current === 'pick' && !dialogVisible) return false;
    if (pending.current !== 'pick' && phase !== 'processing') return true;
    // A second Back dismisses the open confirmation.
    const next = !confirmExitRef.current;
    confirmExitRef.current = next;
    setConfirmExit(next);
    return false;
  }, [dialogVisible, phase]);
  useEffect(() => {
    onDismissChange(() => { if (canClose()) onClose(); return true; });
    return () => onDismissChange(null);
  }, [onClose, canClose, onDismissChange]);

  function clearResult() {
    setResult(undefined);
    setCompact(undefined);
  }

  function clearFailure() {
    setError('');
    setFailure(undefined);
  }

  // Keep the native picker on the original user gesture. Loading the viewer
  // may overlap detection, but must never delay completion, saving or exit.
  function loadViewer() {
    setViewer(undefined);
    void import('@cuberoot/timer-ui/video/result').then(setViewer, () => setViewer(null));
  }

  async function pick(source: 'library' | 'camera') {
    if (pending.current) return;
    pending.current = 'pick';
    setPicking(true);
    clearFailure();
    try {
      const movie = await processing.pick(session, source, source === 'camera' ? recordingPresets(t) : undefined, cameraFormatLabels(t),
        { available: !!scramble.trim(), enabled, remember: setEnabled, onImporting: value => { if (alive.current) setImporting(value); } });
      if (!alive.current) return;
      setImporting(false);
      if (!movie) { if (!selected.current && source === 'camera') onClose(); return; }
      const previous = selected.current;
      selected.current = movie.id;
      const fps = Number.isFinite(movie.fps) && movie.fps > 0 ? movie.fps : 30;
      setClip({ ...movie, fps, source: movie.source ?? source });
      setImages([]);
      setCrop(undefined);
      setCropping(false);
      setTransform(INITIAL_VIDEO_TRANSFORM);
      setSelectedScramble(scramble.trim());
      setUseSelectedScramble(movie.useScramble ?? enabled);
      clearResult();
      setRange({ start: 0, end: movie.duration });
      setPosition(0);
      setPhase('trim');
      if (previous) void processing.release(session, previous).catch(() => {});
      void processing.thumbnails(session, movie.id).then(frames => {
        if (alive.current && selected.current === movie.id) setImages(frames);
      }).catch(() => {});
    } catch {
      if (alive.current) setError(source === 'camera'
        ? t('无法使用摄像头。请检查相机权限，或选择已有视频。', 'Camera unavailable. Check camera permission or choose an existing video.')
        : t('无法打开视频，请重新选择。', 'Could not open the video. Choose it again.'));
    } finally {
      pending.current = null;
      if (alive.current) {
        setPicking(false);
        setImporting(false);
        setConfirmExit(false);
      } else {
        // A late native copy can recreate files after unmount. The picker may
        // withhold the cancelled movie ID, so sweep the entire session again.
        void processing.release(session).catch(() => {});
      }
    }
  }
  const openCamera = useRef(() => {});
  useEffect(() => { openCamera.current = () => void pick('camera'); });
  useEffect(() => {
    const launch = window.setTimeout(() => openCamera.current(), 0);
    return () => window.clearTimeout(launch);
  }, []);

  function seek(time: number) {
    if (!clip || !Number.isFinite(time)) return;
    playUntil.current = undefined;
    const next = Math.min(clip.duration, Math.max(0, time));
    if (player.current) player.current.currentTime = next;
    setPosition(next);
  }
  async function saveReview(review: ReviewResult) {
    if (!clip || !onSave) return;
    try {
      await onSave(review, `video-${clip.id}-${Math.round(range.start * 1000)}-${Math.round(range.end * 1000)}`, range.start);
    } catch {
      if (alive.current) setError(t('复盘已完成，成绩保存失败。', 'Reconstruction complete. Could not save the solve.'));
    }
  }
  async function reconstruct() {
    if (!clip || pending.current) return;
    pending.current = 'review';
    setConfirmExit(false);
    frameFraction.current = 0;
    clearFailure();
    clearResult();
    previewRows.current = [];
    liveCube.current = measuredCubeSampler(useSelectedScramble ? selectedScramble : '');
    setCubeView(identity);
    setFittedThrough(range.start);
    setPhase('processing');
    setPosition(range.start);
    if (!viewer) loadViewer();
    try {
      const review = await processing.reconstruct({ session, id: clip.id, ...range, crop, ...(isIdentityVideoTransform(transform) ? {} : { transform }), language, scramble: useSelectedScramble ? selectedScramble : '' },
        fraction => {
          // iOS and Android assign the first 60% to frame analysis.
          if (alive.current && Number.isFinite(fraction))
            frameFraction.current = Math.max(frameFraction.current, Math.min(1, fraction / 0.6));
        },
        batch => {
          if (!alive.current) return;
          if (!batch) { setFittedThrough(undefined); return; }
          for (const frame of batch.frames) {
            previewRows.current.push(frame);
            if (frame.pose) liveCube.current?.append(frame.timestamp, frame.pose);
          }
          const last = batch.frames.at(-1);
          if (batch.complete) setFittedThrough(range.end);
          else if (last) setFittedThrough(last.timestamp);
        });
      if (alive.current) {
        setResult(review);
        setPhase('result');
        await saveReview(review);
      }
    } catch (cause) {
      if (alive.current) {
        setPhase('trim');
        const code = cause instanceof Error ? cause.message : '';
        const data = (cause as { data?: ReviewFailureReport } | null)?.data;
        setFailure(data && typeof data.outcome === 'string' && Number.isFinite(data.sourceFps)
          ? data : { outcome: localFailureReason(code), sourceFps: clip.fps, replayAvailable: data?.replayAvailable });
        if (clip.source === 'library' && useSelectedScramble && selectedScramble && (code === 'review_memory_budget' || code === 'review_search_limit')) {
          setError(t('已停止搜索。视频里的打乱可能与计时器不同，请关闭“使用计时器当前打乱”后重试。',
            'Search stopped. The video may use a different scramble. Turn off “Use current timer scramble” and try again.'));
        }
      }
    } finally { pending.current = null; previewRows.current = []; liveCube.current = null; }
  }

  const split = phase !== 'trim';
  const frameProgress = useReviewProgress({
    running: phase === 'processing', complete: phase === 'result',
    label: t('生成复盘...', 'Generating reconstruction...'),
    runnerSrc: new URL('../../client/public/deskpet/rootbeast-3d/motion/review-stride.webp', import.meta.url).href,
    readFrameFraction: () => frameFraction.current, duration: range.end - range.start,
  });
  const title = t('视频复盘', 'Video review');
  const transformedCrop = crop ? mapSourceCropToTransformed(crop, transform) : undefined;
  const displaySize = clip ? transformVideoDimensions(clip.width, clip.height, transform) : { width: 1, height: 1 };
  const movie = clip && <TimerMoviePlayer key={clip.id} controlsOnDemand completed={phase === 'result'} url={clip.url} poster={split ? undefined : clip.poster} label={t('复盘视频', 'Review video')} playerRef={player}
    transform={split ? transform : undefined} videoAspect={clip.width / clip.height}
    drawWireframe={split ? (ctx, timestamp) => {
      const rows = phase === 'processing' ? previewRows.current : result?.wireframes;
      if (!rows?.length) return;
      let lo = 0, hi = rows.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (rows[mid].timestamp < timestamp) lo = mid + 1; else hi = mid;
      }
      const a = rows[Math.max(0, lo - 1)], b = rows[Math.min(lo, rows.length - 1)];
      const row = Math.abs(a.timestamp - timestamp) <= Math.abs(b.timestamp - timestamp) ? a : b;
      if (Math.abs(row.timestamp - timestamp) > 1 / 30 + .001) return;
      const dimensions = phase === 'processing' ? previewRows.current[0] : result;
      if (!dimensions?.width || !dimensions.height) return;
      const { width, height } = ctx.canvas;
      ctx.save();
      ctx.translate((transformedCrop?.x ?? 0) * width, (transformedCrop?.y ?? 0) * height);
      strokeWireframe(ctx, row.polygons, width * (transformedCrop?.width ?? 1) / dimensions.width, height * (transformedCrop?.height ?? 1) / dimensions.height, width);
      ctx.restore();
    } : undefined}
    fittedThrough={phase === 'processing' ? fittedThrough : undefined}
    start={split ? range.start : 0} end={split ? range.end : undefined} autoPlay={phase === 'processing'} onPlayingChange={setPlaying} onPosition={time => {
      if (playUntil.current != null && time >= playUntil.current) {
        player.current?.pause();
        seek(playUntil.current);
      } else setPosition(time);
    }} />;
  const region = !cropping && crop || { x: 0, y: 0, width: 1, height: 1 };
  const ratio = clip ? (clip.width / clip.height) * region.width / region.height : 1;
  const turned = transform.rotation % 180 !== 0;
  const frameAspect = turned ? 1 / ratio : ratio;
  const sourceActions = <><ReviewSourceAction kind="record" busy={picking} onClick={() => void pick('camera')} t={t} />
    <ReviewSourceAction kind="library" busy={picking} onClick={() => void pick('library')} t={t} /></>;
  const replaceVideo = <button type="button" className="btn-secondary timer-video-source-action" disabled={picking}
    onClick={() => void pick('library')}><Replace size={18} aria-hidden /><span>{t('更换', 'Replace')}</span></button>;
  const exportReplay = clip && processing.exportReplay ? () => processing.exportReplay!(session, clip.id) : undefined;
  const stopY = clip?.source === 'camera' && phase === 'trim' ? clip.stopAnchor?.y : undefined;
  const aligned = stopY !== undefined && stopY > 0 && stopY < 1;
  const stopStyle = aligned ? { '--review-stop-y': stopY } as CSSProperties : undefined;
  if (!dialogVisible) return null;
  return <TimerRoomDialog glassOptics="frosted" title={title} language={language} onClose={onClose} canClose={canClose}
    overlayClassName={clip ? 'review-workspace-overlay' : undefined}
    className={`installed-video-review timer-video-dialog timer-video-glass af-glass-surface${clip ? ' is-workspace' : ''}${split ? ' is-review-result' : clip ? ' is-trimming' : ''}`}>
    {confirmExit && (phase === 'processing' || picking) && <ReviewExitConfirmation t={t} onContinue={() => setConfirmExit(false)} onDiscard={onClose} />}
    <div className="timer-video-review" style={stopStyle} data-source={clip ? 'detector' : undefined}>
      {cubeComparison && !clip && !importing && <p role="status">{t('同步记录智能魔方', 'Recording turns from')} <bdi>{cubeComparison.capture.device.name}</bdi></p>}
      {!clip ? (importing
        ? <p className="video-recon-muted" role="status" aria-busy="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '20px 12px' }}>
            <Spinner size={18} /><span>{t('正在导入视频…', 'Importing video…')}</span>
          </p>
        : <ReviewSourceChooser scramble={scramble} enabled={enabled} onChange={setEnabled} t={t}>{sourceActions}</ReviewSourceChooser>)
        : <section className="video-recon-page" data-review-results={split ? '' : undefined}>
          {importing && <p className="video-recon-muted" role="status" aria-busy="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Spinner size={16} /><span>{t('正在导入视频…', 'Importing video…')}</span>
          </p>}
          {split && cubeComparison && clip.recordingStartedAt !== undefined && <h3>{t('视频复盘结果', 'Video reconstruction')}</h3>}
          {split ? <ReviewResultPanels movie={movie} frameProgress={frameProgress}
            movieAspect={displaySize.width / displaySize.height}>
            {result && !viewer ? <section className="video-recon-result-notation" aria-busy={viewer === undefined}>
              <pre>{result.text}</pre>
              {viewer === null && <button type="button" className="btn-secondary" onClick={loadViewer}>
                {t('重新加载复盘工具', 'Reload review tools')}
              </button>}
            </section> : result && viewer ? <viewer.ReviewResultView onEdited={saveReview} copyText={shareTransport?.copy} shareAction={shareTransport && processing.uploadMovie && ((snapshot, identity) => <VideoShareButton
              key={JSON.stringify([clip.id, range.start, range.end, identity, transform])} language={language} transport={shareTransport}
              snapshot={() => ({ ...snapshot(), ...range, ...(isIdentityVideoTransform(transform) ? {} : { transform }), wireframes: result.width && result.height
                ? result.wireframes?.map(row => {
                    const mapped = untransformWireframePolygons(row.polygons, result.width!, result.height!, transform);
                    return packWireframe({ timestamp: row.timestamp, polygons: mapped.polygons }, mapped.width, mapped.height, crop);
                  }) : undefined })} upload={(url, token) => processing.uploadMovie!(session, clip.id, url, token)} />)}
              inferredScramble={inferredScramble} actions={<>{replaceVideo}
              <button type="button" className="btn-secondary timer-video-source-action" onClick={() => {
                clearResult();
                clearFailure();
                setPhase('trim');
                seek(range.start);
              }}>
                <RotateCcw size={18} aria-hidden /><span>{t('重试', 'Retry')}</span>
              </button>
              {result.diagnostic && processing.exportDiagnostic && <ReviewDiagnosticExport report={result.diagnostic} t={t} onExport={processing.exportDiagnostic} onReplay={exportReplay} />}
              </>} engine={cubeEngine} onEngineChange={setCubeEngine} movieTime={position} playing={playing} readTime={readMovieTime} result={result} language={language} origin={origin} timeMs={(position - range.start) * 1000}
              onSeek={ms => seek(range.start + ms / 1000)} /> : <ReviewCubeOrbit live engine={cubeEngine} onEngineChange={setCubeEngine} t={t}
                clockFps={1000} sourceTimestamp={position} pose={liveCube.current?.sample(position * 1000)}
                reviewPlayback={{ playing, readTime: readMovieTime }} sample={liveCube.current?.sample}
                orientation={cubeView} setOrientation={setCubeView} openingView={identity} />}
          </ReviewResultPanels>
          : <section className="video-recon-source-panel" data-timer-trimming="">
              <div className="video-recon-player-frame local-review-frame" style={{ '--frame-aspect': frameAspect } as CSSProperties}>
                <div className="local-review-image" style={{ width: turned ? `${ratio * 100}%` : '100%', height: turned ? `${100 / ratio}%` : '100%',
                  transform: `translate(-50%, -50%) ${videoImageTransformCss(transform)}` }}>
                  <div className="local-review-source" style={{ left: `${-100 * region.x / region.width}%`, top: `${-100 * region.y / region.height}%`,
                    width: `${100 / region.width}%`, height: `${100 / region.height}%` }}>{movie}</div>
                </div>
                {cropping && <VideoCropSelection hint={t('拖动选择裁切区域', 'Drag to select crop area')} onCancel={() => setCropping(false)}
                  onSelect={bounds => { clearFailure(); setCrop(mapTransformedCropToSource(bounds, transform)); setCropping(false); }} />}
              </div>
              <div className="video-recon-actions">
                <VideoImageTools transform={transform} onTransform={setTransform} cropping={cropping}
                  onCrop={() => { player.current?.pause(); setCropping(!cropping); }}
                  onResetCrop={cropping && crop ? () => { clearFailure(); setCrop(undefined); setCropping(false); } : undefined}
                  labels={{ flipV: t('垂直翻转', 'Flip Vertical'), flipH: t('水平翻转', 'Flip Horizontal'),
                    rotate: t(`旋转 90° (当前 ${transform.rotation}°)`, `Rotate 90° (${transform.rotation}°)`),
                    crop: cropping ? t('退出裁切', 'Exit Crop') : t('裁切', 'Crop'), reset: t('重置裁切', 'Reset crop') }} />
                {replaceVideo}
              </div>
              <SolveRange t={t} onBegin={aligned ? undefined : () => void reconstruct()} startButtonClassName="primary-action" view={{ solveStart: range.start, solveEnd: range.end, position, duration: clip.duration, sourceFps: clip.fps,
                thumbnails: images, cropPreview: cropping, initialScramble: useSelectedScramble ? selectedScramble : '', status: picking ? 'loading' : 'ready' }}
                showScramble={false} timerScramble={clip.source === 'library' ? selectedScramble : undefined}
                workspace={{ previewSelection: seek, changeTrim(edge, value) {
                  const next = trimRange(range, edge, value, clip.duration, clip.fps);
                  clearFailure();
                  setRange(next); seek(next[edge]);
                }, stepPreview: step => seek(position + step / clip.fps), setScramble: value => {
                  clearFailure(); setUseSelectedScramble(!!value);
                } }} />
            </section>}
        </section>}
      {cubeComparison && clip?.source === 'camera' && clip.recordingStartedAt !== undefined && (split || error || failure) &&
        <ReviewCubeResult comparison={cubeComparison} start={clip.recordingStartedAt + range.start * 1000}
          end={clip.recordingStartedAt + range.end * 1000} scramble={selectedScramble} inferredScramble={inferredScramble} t={t} />}
      {cubeComparison && clip?.source === 'camera' && clip.recordingStartedAt === undefined &&
        <p role="status">{t('相机未提供录像起点，无法对齐蓝牙动作。', 'This camera did not provide a recording start time to align Bluetooth turns.')}</p>}
      {failure ? <div ref={failurePanel}><ReviewFailurePanel t={t} report={failure} hint={error}
        position={position} onExport={processing.exportDiagnostic} onReplay={exportReplay} onPlay={(from, to) => {
          const video = player.current;
          if (!video) return;
          seek(from);
          playUntil.current = to;
          video.scrollIntoView?.({ block: 'nearest' });
          void video.play().catch(() => { playUntil.current = undefined; });
        }} onSeek={time => {
        player.current?.pause();
        seek(time);
        player.current?.scrollIntoView?.({ block: 'nearest' });
      }} /></div> : error && <p className="video-recon-error" role="alert">{error}</p>}
    </div>
    {aligned && <div className="review-stop-slot" style={stopStyle}>
      <ReviewStartButton onBegin={() => void reconstruct()} disabled={picking || cropping} t={t} className="primary-action" />
    </div>}
  </TimerRoomDialog>;
}
