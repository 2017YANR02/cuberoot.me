'use client';

import { inlineReviewVideoProps } from '@cuberoot/timer-ui/video/movie-player';
import {
  INITIAL_VIDEO_TRANSFORM,
  isIdentityVideoTransform,
  mapSourceCropToTransformed,
  mapTransformedCropToSource,
  transformVideoDimensions,
  type VideoImageTransform,
} from '@cuberoot/timer-ui/video/image-tools';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { initialMovieLabels, MovieControls, MovieHandles } from './MovieControls';
import { movieLayout, type MovieTrack } from '@/lib/video-tools/movie-layout';
import { paintMovieLabels } from '@/lib/video-tools/movie-labels';
import BoolToggle from '@/components/BoolToggle';
import { VideoCropSelection } from '@/components/VideoCropSelection';
import { VideoImageTools } from '@/components/VideoImageTools';
import { HandSkeletonToggle } from './HandSkeletonToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { CompactSelect } from '@/components/CompactSelect';
import { usePopoverPosition } from '@cuberoot/timer-ui/popover-position';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import '@/components/training-settings.css';
import './video-review-captions.css';
import { createPortal } from 'react-dom';
import type { VideoReconHandoff, VideoReviewSurface } from './VideoReconClient';
import { cropPixels, type PixelCrop, type SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { VideoSourceFilmstrip } from '@/components/video/VideoSourceFilmstrip';
import { VideoFrameProgressRing } from './VideoReconProgress';
import { VideoStatsStage } from './VideoStatsStage';
import type { PlaybackSpeed } from '@/lib/video-recon/engine/playback-timing';
import { VideoTimingError } from '@/lib/video-tools/export-timing';
import type { CaptionCube } from '@/lib/video-tools/caption-cube';
import type { VerifiedVideoDraft } from './VideoSolveAnalysis';
import { useT } from '@/hooks/useT';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { bindTrackpadZoom } from '@/lib/cube-trackpad';
import { captionAss, captionCubeRect, initialCaptionStyle, paintCaption, prepareCaptions, solutionCues, supportsCaptionCube, validCaptionTiming, type CaptionCue } from '@/lib/video-tools/recon-captions';

import { CaptionTimingImport } from './CaptionTimingImport';
import { ReconExportEditor, type ReconExportSelection } from './ReconExportEditor';

const rounded = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const MIN_CAPTION_SIZE = 8;
const MAX_CAPTION_SIZE = 240;
const IMPORTED_FONT_PREFIX = 'ReconFont';

function bindOverlayZoom(handle: HTMLButtonElement | null, resize: (step: number, factor: number) => void) {
  if (!handle) return;
  return bindTrackpadZoom(handle, factor => resize(0, factor), event => {
    if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    event.stopPropagation();
    resize(-Math.sign(event.deltaY), 1);
  });
}

export default function ReconCaptionEditor({ file, review, selection, solution, recognition, scramble, event, onApply, onUse, movie }: {
  movie?: { track: MovieTrack; start: number; end: number; startMs: number; elapsedMs: number; fps: number; thumbnails?: string[]; crop?: SourceCrop; transform?: VideoImageTransform };
  review?: VideoReviewSurface;
  selection?: VideoReconHandoff;
  file: File; solution: string; recognition?: VerifiedVideoDraft; scramble: string; event?: string; onApply?: () => void; onUse?: (file: File) => void;
}) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cubeCanvas = useRef<HTMLCanvasElement>(null);
  const fontInput = useRef<HTMLInputElement>(null);
  const presentedTime = useRef<number | undefined>(undefined);
  const frameReader = useRef<ReturnType<typeof import('@/lib/video-recon/engine/frame-stream').openVideoFile> | undefined>(undefined);
  const [stepping, setStepping] = useState(false);
  const task = useRef<AbortController | null>(null);
  const customFace = useRef<FontFace | undefined>(undefined);
  const fontRequest = useRef(0);
  const [customFont, setCustomFont] = useState<{ family: string; name: string; installedFamily: string }>();
  const [fontReady, setFontReady] = useState('');
  const [loadingFont, setLoadingFont] = useState(false);
  const [videoSource, setSource] = useState({ width: 0, height: 0, duration: 0 });
  const workspace = review?.workspace;
  const paintWireframe = review?.view.showWireframe ? workspace?.drawExportWireframe : undefined;
  const handStatus = review?.view.handStatus;
  const paintHands = handStatus === 'ready' ? workspace?.drawExportHands : undefined;
  const cubeEngine = review?.cubeEngine ?? 'three';
  const solidFoundation = cubeEngine === 'cubing' && !!review?.solidFoundation;
  const activeTransform = review?.view.sourceTransform ?? movie?.transform ?? selection?.transform ?? INITIAL_VIDEO_TRANSFORM;
  const hasTransform = !isIdentityVideoTransform(activeTransform);
  const rawSource = review ? { width: review.view.videoSize?.width ?? 0, height: review.view.videoSize?.height ?? 0, duration: review.view.duration } : videoSource;
  const transformedDims = transformVideoDimensions(rawSource.width, rawSource.height, activeTransform);
  const source = { width: transformedDims.width, height: transformedDims.height, duration: rawSource.duration };
  const { duration } = source;
  const [framing, setFraming] = useState<{ file: File; crop?: PixelCrop }>();
  const [trimBars, setTrimBars] = useState(true);
  const detectedCrop = framing?.file === file ? framing.crop : undefined;
  const [movieSelection, setSelection] = useState<ReconExportSelection>();
  const solveRange = movieSelection?.range ?? (movie ? { start: movie.start, end: Math.min(duration, movie.end) } : review && review.view.solveEnd > review.view.solveStart
    ? { start: review.view.solveStart, end: review.view.solveEnd } : selection?.range ?? { start: 0, end: duration });
  const clipEnd = movie || selection ? solveRange.end : undefined;
  const [baseLabels, setLabels] = useState(() => initialMovieLabels(movie ?? { startMs: 0, elapsedMs: 0 }));
  const makingMovie = !!movie;
  useEffect(() => {
    if (!makingMovie) return;
    const logo = new Image();
    logo.src = '/icons/CubeRoot-mark-dark.svg?v=r21';
    let active = true;
    void logo.decode().then(() => {
      if (active) setLabels(prev => ({ ...prev, logo }));
    }, () => {
      if (active) setLabels(prev => ({ ...prev, logo: null }));
    });
    return () => { active = false; };
  }, [makingMovie]);
  const [boxes, setBoxes] = useState<ReturnType<typeof paintMovieLabels>>([]);
  const [subtitles, setSubtitles] = useState(true);
  // Replay-only events have no detector workspace. Use the same source-space
  // selection and feed it into the normal preview and export framing.
  const [localCrop, setLocalCrop] = useState<{ file: File; bounds: SourceCrop } | undefined>(() =>
    selection?.crop ? { file: selection.file, bounds: selection.crop } : undefined);
  const [selectingFile, setSelectingFile] = useState<File>();
  const selectingCrop = !movie && !review && selectingFile === file;
  const manualCrop = review ? review.view.sourceCrop : movie ? movie.crop : localCrop?.file === file ? localCrop.bounds : undefined;
  const transformedManualCrop = useMemo(() => manualCrop ? mapSourceCropToTransformed(manualCrop, activeTransform) : undefined,
    [manualCrop, activeTransform]);
  const crop = useMemo(() => selectingCrop ? undefined : movieSelection ? movieSelection.crop : transformedManualCrop && source.width && source.height
    ? cropPixels(transformedManualCrop, source.width, source.height) : trimBars ? detectedCrop : undefined,
  [selectingCrop, movieSelection, transformedManualCrop, source.width, source.height, trimBars, detectedCrop]);
  useEffect(() => {
    if (!workspace || framing?.file !== file || !source.width || !source.height) return;
    // A manually cropped source has already been cropped by the frame presenter.
    workspace.setPreviewFraming(crop && !manualCrop ? {
      x: crop.x / source.width, y: crop.y / source.height, width: crop.width / source.width, height: crop.height / source.height,
    } : null);
    return () => workspace.setPreviewFraming(undefined);
  }, [workspace, framing, file, source.width, source.height, crop, manualCrop]);
  const media = crop ?? source;
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const bothAxes = !!crop && crop.width < source.width && crop.height < source.height;
  const paintVideo = !workspace && (hasTransform || (bothAxes && !CSS.supports('object-view-box', 'inset(1%)')));
  const inset = crop && `inset(${100 * crop.y / source.height}% ${100 * (1 - (crop.x + crop.width) / source.width)}% ${100 * (1 - (crop.y + crop.height) / source.height)}% ${100 * crop.x / source.width}%)`;
  useEffect(() => {
    if (!(rawSource.width && rawSource.height && duration > 0 && Number.isFinite(duration))) return;
    const controller = new AbortController();
    void import('@/lib/video-tools/caption-crop').then(({ detectCaptionCrop }) =>
      detectCaptionCrop(file, rawSource.width, rawSource.height, duration, controller.signal)
    ).catch(() => undefined).then(result => {
      if (controller.signal.aborted) return;
      let mapped = result;
      if (result && hasTransform) {
        const normalized = mapSourceCropToTransformed({
          x: result.x / rawSource.width,
          y: result.y / rawSource.height,
          width: result.width / rawSource.width,
          height: result.height / rawSource.height,
        }, activeTransform);
        mapped = cropPixels(normalized, source.width, source.height);
      }
      setFraming({ file, crop: mapped });
    });
    return () => controller.abort();
  }, [file, duration, rawSource.width, rawSource.height, source.width, source.height, hasTransform, activeTransform]);
  const cubeGrip = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const cubeDragged = useRef(false);
  const cubeHandle = useRef<HTMLButtonElement>(null);
  const cubePanel = useRef<HTMLDivElement>(null);
  const cubePanelId = useId();
  const [cubeEditorOpen, setCubeEditorOpen] = useState(false);
  const [offset, setOffset] = useState(NaN);
  const [useCube, setUseCube] = useState(true);
  const [cubeRenderer, setCube] = useState<{ engine: typeof cubeEngine; renderer: CaptionCube }>();
  const [editedText, setText] = useState<string>();
  const sourceText = recognition?.cues?.length ? recognition.solution : solution;
  const text = review ? sourceText : editedText ?? sourceText;
  const [videoPosition, setPosition] = useState(0);
  const position = review ? (review.view.trimming ? review.view.position : review.view.presentedTimestamp) : videoPosition;
  const [baseStyle, setStyle] = useState(movie ? { ...initialCaptionStyle, y: .76, size: 48 } : initialCaptionStyle);
  const [sizeInput, setSizeInput] = useState<string>();
  const captionHandle = useRef<HTMLButtonElement>(null);
  const stylePanel = useRef<HTMLDivElement>(null);
  const stylePanelId = useId();
  const [styleEditorOpen, setStyleEditorOpen] = useState(false);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState('');
  const [cachedOutput, setOutput] = useState<{ file: File; hands: boolean }>();
  // A scan completing mid-export must not cancel or alter the export already in flight.
  const output = cachedOutput?.hands === !!paintHands ? cachedOutput.file : undefined;
  const recognized = useMemo(() => {
    const timed = recognition?.cues;
    if (!timed?.length || !recognition) return;
    if (text === recognition.solution) return timed;
    // Stage annotations can change without changing any observed move or timestamp.
    const rows = solutionCues(text, 0);
    const moves = (line: string) => line.split('//')[0].trim().replace(/\s+/g, ' ');
    const inspection = (solution: string) => solution.split('\n')
      .filter(line => /\/\/\s*(?:insp(?:ection)?|观察)\s*$/i.test(line)).map(moves).join(' ');
    if (rows.length !== timed.length || inspection(text) !== inspection(recognition.solution)) return;
    if (rows.some((row, i) => moves(row.text) !== moves(timed[i].text))) return;
    return timed.map((cue, i) => ({ ...cue, text: rows[i].text }));
  }, [recognition, text]);
  const rows = useMemo(() => solutionCues(text, offset), [text, offset]);
  const [imported, setImported] = useState<{ file: File; cues: CaptionCue[] }>();
  const timing = useMemo(() => {
    if (imported?.file !== file || imported.cues.length !== rows.length || recognized) return;
    return imported.cues.map((cue, i) => ({ ...cue, text: rows[i].text }));
  }, [file, imported, rows, recognized]);
  const cues = recognized ?? timing ?? rows;
  const prepared = useMemo(() => prepareCaptions(cues), [cues]);
  const valid = validCaptionTiming(cues, duration);
  // A hand-entered split has no measured moves. Interpolate only for the preview/export
  // renderer, leaving subtitle cues, partial detections and the submitted draft intact.
  const estimateTurns = !movie && ((!review && !recognition) || !!timing) && valid;
  const animationCues = useMemo(() => !estimateTurns ? prepared : prepared.map(cue => ({
    ...cue, turns: cue.turns.map((turn, i, turns) => {
      const step = (cue.end - cue.start) / turns.length;
      return { ...turn, from: cue.start + step * i, to: cue.start + step * (i + 1) };
    }),
  })), [estimateTurns, prepared]);
  const timedTurns = animationCues.flatMap(c => c.turns);
  const allTimed = timedTurns.length > 0 && timedTurns.every(m => Number.isFinite(m.from) && Number.isFinite(m.to));
  const supported = supportsCaptionCube(event);
  const canAnimate = supported && !!scramble.trim() && allTimed && valid;
  const enableCube = useCube && canAnimate;
  const cube = enableCube && cubeRenderer?.engine === cubeEngine ? cubeRenderer.renderer : undefined;
  const [captionMoved, setCaptionMoved] = useState(false);
  const track = movie?.track;
  const { style, labels } = useMemo(() => {
    if (!track || !source.width || !source.height || fontReady !== baseStyle.font) return { style: baseStyle, labels: baseLabels };
    return movieLayout(track, { width: source.width, height: source.height }, crop, solveRange.start, solveRange.end,
      baseStyle, baseLabels, subtitles ? prepared : [], enableCube, captionMoved, activeTransform);
  }, [track, source.width, source.height, crop, solveRange.start, solveRange.end, baseStyle, baseLabels, subtitles, prepared, enableCube, captionMoved, fontReady, activeTransform]);
  const cubeRect = captionCubeRect(media.width, media.height, style.cubePosition, style.cubeScale);
  const bindCaptionHandle = useCallback((handle: HTMLButtonElement | null) => {
    captionHandle.current = handle;
    if (!handle) return;
    const unbind = bindOverlayZoom(handle, (step, factor) => {
      setSizeInput(undefined);
      setStyle(previous => {
        const size = Math.max(MIN_CAPTION_SIZE, Math.min(MAX_CAPTION_SIZE, rounded(previous.size * factor + step)));
        return size === previous.size ? previous : { ...previous, size };
      });
    });
    return () => { unbind?.(); captionHandle.current = null; };
  }, []);
  const bindCubeHandle = useCallback((handle: HTMLButtonElement | null) => {
    cubeHandle.current = handle;
    if (!handle) return;
    const unbind = bindOverlayZoom(handle, (step, factor) => {
      const { width, height } = media;
      setStyle(previous => {
        const scale = previous.cubeScale ?? 1;
        const cubeScale = Math.max(.4, Math.min(2.2, rounded(scale * factor + step * .05)));
        if (cubeScale === scale) return previous;
        const { left, top, edge } = captionCubeRect(width, height, previous.cubePosition ?? style.cubePosition, scale);
        const newEdge = captionCubeRect(width, height, undefined, cubeScale).edge;
        if (newEdge === edge) return { ...previous, cubeScale };
        const shift = (edge - newEdge) / 2;
        const position = { x: (left + shift) / width, y: (top + shift) / height };
        const next = captionCubeRect(width, height, position, cubeScale);
        return { ...previous, cubeScale, cubePosition: { x: next.left / width, y: next.top / height } };
      });
    });
    return () => { unbind?.(); cubeHandle.current = null; };
  }, [media.width, media.height, style.cubePosition]);
  const captionGrip = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const captionDragged = useRef(false);
  const [captionRect, setCaptionRect] = useState<ReturnType<typeof paintCaption>>();
  useEffect(() => {
    const abort = new AbortController();
    let renderer: CaptionCube | undefined;
    setCube(undefined);
    if (enableCube) void import('@/lib/video-tools/caption-cube').then(async ({ createCaptionCube }) => {
      if (abort.signal.aborted) return;
      const next = await createCaptionCube(scramble, text, animationCues, cubeEngine, abort.signal);
      if (abort.signal.aborted) { next.dispose(); return; }
      renderer = next;
      setCube({ engine: cubeEngine, renderer });
    }).catch(() => {
      if (!abort.signal.aborted) {
        setUseCube(false);
        setError(t('无法绘制小魔方，请检查浏览器的 WebGL 支持。', 'The cube could not render. Check WebGL support.'));
      }
    });
    return () => { abort.abort(); renderer?.dispose(); };
  }, [enableCube, scramble, text, animationCues, cubeEngine, t]);
  const busy = progress !== undefined && progress < 100;
  useEffect(() => {
    if (progress !== 100) return;
    const timer = window.setTimeout(() => setProgress(undefined), 500);
    return () => window.clearTimeout(timer);
  }, [progress]);
  const canEditCaption = !!captionRect && !busy && media.width > 0 && media.height > 0 && (!review || !!review.overlay);
  const styleEditorVisible = styleEditorOpen && canEditCaption;
  const showCubeHandle = !!cube?.visibleAt(position) && !busy && media.width > 0 && media.height > 0;
  const canEditCube = showCubeHandle && !!review?.overlay && cubeEngine === 'cubing';
  const cubeEditorVisible = cubeEditorOpen && canEditCube;
  const cubePanelStyle = usePopoverPosition({
    open: cubeEditorVisible, triggerRef: cubeHandle, panelRef: cubePanel,
    contentKey: `${media.width}:${media.height}:${cubeRect.left}:${cubeRect.top}:${cubeRect.edge}`,
  });
  const closeCubeEditor = useCallback(() => setCubeEditorOpen(false), []);
  usePopoverDismiss(cubeEditorVisible, closeCubeEditor, cubePanel, cubeHandle);
  useEffect(() => { if (!canEditCube) closeCubeEditor(); }, [canEditCube, closeCubeEditor]);
  useEffect(() => { if (cubeEditorVisible) cubePanel.current?.focus({ preventScroll: true }); }, [cubeEditorVisible]);
  useEffect(closeCubeEditor, [file, closeCubeEditor]);
  const stylePanelStyle = usePopoverPosition({
    open: styleEditorVisible, triggerRef: captionHandle, panelRef: stylePanel,
    contentKey: `${media.width}:${media.height}:${captionRect?.x}:${captionRect?.y}:${captionRect?.height}:${captionRect?.width}`,
  });
  const closeStyleEditor = useCallback(() => {
    setStyleEditorOpen(false);
    setFontMenuOpen(false);
    setSizeInput(undefined);
  }, []);
  usePopoverDismiss(styleEditorVisible && !fontMenuOpen, closeStyleEditor, stylePanel, captionHandle);
  useEffect(() => { if (!canEditCaption) closeStyleEditor(); }, [canEditCaption, closeStyleEditor]);
  useEffect(() => { if (styleEditorVisible) stylePanel.current?.focus({ preventScroll: true }); }, [styleEditorVisible]);
  useEffect(closeStyleEditor, [file, closeStyleEditor]);
  const ready = !selectingCrop && (!movie || !labels.watermark || labels.logo !== undefined) && (!review || !!review.overlay) && framing?.file === file && fontReady === style.font && !loadingFont && (!enableCube || !!cube);
  useEffect(() => {
    const url = workspace ? undefined : URL.createObjectURL(file);
    if (video.current && url) video.current.src = url;
    return () => {
      task.current?.abort();
      if (url) URL.revokeObjectURL(url);
      void frameReader.current?.then(reader => reader.close()).catch(() => {});
      frameReader.current = undefined;
    };
  }, [file, workspace]);
  useLayoutEffect(() => {
    setCustomFont(undefined);
    setLoadingFont(false);
    setStyle(previous => previous.font.startsWith(IMPORTED_FONT_PREFIX)
      ? { ...previous, font: initialCaptionStyle.font } : previous);
    return () => {
      fontRequest.current++;
      if (customFace.current) document.fonts.delete(customFace.current);
      customFace.current = undefined;
    };
  }, [file]);
  useEffect(() => {
    let active = true;
    document.fonts.load('700 64px ' + style.font, 'R U D').then(() => {
      if (active) setFontReady(style.font);
    }).catch(() => { if (active) setError(t('字体加载失败，请选择其他字体。', 'Font could not load. Choose another font.')); });
    return () => { active = false; };
  }, [style.font, t]);
  useEffect(() => {
    setOutput(undefined);
    setProgress(undefined);
    return () => { task.current?.abort(); };
  }, [file, style, prepared, cube, useCube, crop, solidFoundation, paintWireframe, labels, subtitles, movieSelection, activeTransform, solveRange.start, solveRange.end]);
  const paint = useCallback((time: number) => {
    const layer = canvas.current, player = video.current;
    const ctx = layer?.getContext('2d');
    if (!layer || !ctx || !media.width || !media.height) return;
    if (layer.width !== media.width) layer.width = media.width;
    if (layer.height !== media.height) layer.height = media.height;
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (paintVideo && player && player.readyState >= 2) {
      if (hasTransform) {
        const rawW = player.videoWidth || rawSource.width;
        const rawH = player.videoHeight || rawSource.height;
        let sx = 0, sy = 0, sw = rawW, sh = rawH;
        if (crop && source.width && source.height) {
          const mapped = mapTransformedCropToSource({
            left: crop.x / source.width, top: crop.y / source.height,
            right: (crop.x + crop.width) / source.width, bottom: (crop.y + crop.height) / source.height,
          }, activeTransform);
          sx = Math.max(0, Math.min(rawW - 1, Math.round(mapped.x * rawW)));
          sy = Math.max(0, Math.min(rawH - 1, Math.round(mapped.y * rawH)));
          sw = Math.max(1, Math.min(rawW - sx, Math.round(mapped.width * rawW)));
          sh = Math.max(1, Math.min(rawH - sy, Math.round(mapped.height * rawH)));
        }
        const quarter = activeTransform.rotation % 180 !== 0;
        const drawW = quarter ? layer.height : layer.width;
        const drawH = quarter ? layer.width : layer.height;
        ctx.save();
        ctx.translate(layer.width / 2, layer.height / 2);
        if (activeTransform.rotation) ctx.rotate(activeTransform.rotation * Math.PI / 180);
        if (activeTransform.flipH || activeTransform.flipV) ctx.scale(activeTransform.flipH ? -1 : 1, activeTransform.flipV ? -1 : 1);
        ctx.drawImage(player, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      } else if (crop) {
        ctx.drawImage(player, crop.x, crop.y, crop.width, crop.height, 0, 0, layer.width, layer.height);
      }
    }
    if (!workspace) {
      cube?.setSolidFoundation?.(solidFoundation);
      cube?.draw(ctx, time, layer.width, layer.height, style.cubePosition, style.cubeScale);
    }
    const rect = subtitles ? paintCaption(ctx, prepared, time, layer.width, layer.height, style) : undefined;
    if (movie) {
      const next = paintMovieLabels(ctx, labels, time, layer.width, layer.height);
      setBoxes(prev => prev.length === next.length && next.every((box, i) => box.key === prev[i].key
        && box.x === prev[i].x && box.y === prev[i].y && box.width === prev[i].width && box.height === prev[i].height) ? prev : next);
    }
    setCaptionRect(previous => previous && rect && previous.x === rect.x && previous.y === rect.y
      && previous.width === rect.width && previous.height === rect.height ? previous : rect);
  }, [media.width, media.height, paintVideo, hasTransform, activeTransform, rawSource.width, rawSource.height, source.width, source.height, crop, prepared, cube, style, solidFoundation, workspace, movie, labels, subtitles]);
  const paintReviewCube = useCallback((time: number) => {
    const layer = cubeCanvas.current;
    const ctx = layer?.getContext('2d');
    if (!ctx || !cube) return;
    const edge = cubeRect.edge;
    cube.setSolidFoundation?.(solidFoundation);
    const image = cube.capture(time, edge);
    ctx.clearRect(0, 0, edge, edge);
    if (image) ctx.drawImage(image, 0, 0, edge, edge);
  }, [cube, cubeRect.edge, solidFoundation]);
  const overlay = review?.overlay;
  const readPlaybackTime = review?.view.running && !review.view.trimming ? workspace?.readReviewPlaybackTime : undefined;
  useLayoutEffect(() => {
    if (overlay && !readPlaybackTime) paintReviewCube(position);
  }, [overlay, readPlaybackTime, position, paintReviewCube]);
  useEffect(() => {
    if (!overlay || !cube || !readPlaybackTime) return;
    let lastTime: number | undefined;
    let frame = requestAnimationFrame(function tick(now) {
      const time = readPlaybackTime!(now);
      if (time !== lastTime) {
        lastTime = time;
        paintReviewCube(time);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [overlay, cube, readPlaybackTime, paintReviewCube]);
  useLayoutEffect(() => {
    if (overlay) paint(position);
  }, [overlay, position, paint, fontReady]);
  useEffect(() => {
    const player = video.current;
    if (!player || !duration || workspace) return;
    const seek = () => paint(presentedTime.current ?? player.currentTime);
    let frame: number;
    function next(_: number, meta: VideoFrameCallbackMetadata) {
      if (clipEnd !== undefined && meta.mediaTime >= clipEnd && !player!.paused) {
        player!.pause();
        player!.currentTime = clipEnd;
      }
      presentedTime.current = meta.mediaTime;
      paint(meta.mediaTime);
      frame = player!.requestVideoFrameCallback(next);
    }
    seek();
    if (player.requestVideoFrameCallback) frame = player.requestVideoFrameCallback(next);
    else player.addEventListener('timeupdate', seek);
    player.addEventListener('seeked', seek);
    return () => {
      if (frame !== undefined) player.cancelVideoFrameCallback(frame);
      player.removeEventListener('timeupdate', seek); player.removeEventListener('seeked', seek);
    };
  }, [paint, duration, workspace, fontReady, clipEnd]);
  function locate(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    if (review) {
      if (review.view.trimming) review.workspace.previewSelection(seconds);
      else void review.workspace.requestReview(seconds);
      return;
    }
    if (!video.current) return;
    video.current.pause();
    video.current.currentTime = Math.min(solveRange.end, Math.max(solveRange.start, seconds));
  }
  async function stepFrame(delta: number) {
    const player = video.current;
    if (!player || stepping) return;
    player.pause(); setStepping(true);
    const stepError = t('无法读取相邻帧，可用画面时间定位。', 'Adjacent frames are unavailable. Use the time field to seek.');
    const pending = frameReader.current ??= import('@/lib/video-recon/engine/frame-stream').then(({ openVideoFile }) => openVideoFile(file));
    try {
      const reader = await pending;
      if (pending !== frameReader.current || player !== video.current) return;
      setError(previous => previous === stepError ? '' : previous);
      // Get the displayed sample first, even if the playhead is between two timestamps.
      const current = await reader.preview(player.currentTime);
      if (!current) return;
      current.bitmap.close();
      const direction = delta < 0 ? -1 : 1;
      let timestamp = current.timestamp;
      for (let i = 0; i < Math.abs(delta); i++) {
        const next = await reader.previewAdjacent(timestamp, direction);
        if (!next) break;
        next.bitmap.close();
        timestamp = next.timestamp;
      }
      if (timestamp !== current.timestamp && pending === frameReader.current && player === video.current) {
        presentedTime.current = timestamp;
        locate(timestamp + .000001);
      }
    } catch {
      if (pending !== frameReader.current) return;
      frameReader.current = undefined;
      void pending.then(reader => reader.close()).catch(() => {});
      setError(stepError);
    } finally { setStepping(false); }
  }
  async function loadFont(picked: File) {
    const request = ++fontRequest.current;
    setLoadingFont(true);
    try {
      const family = IMPORTED_FONT_PREFIX + crypto.randomUUID().replaceAll('-', '');
      const face = await new FontFace(family, await picked.arrayBuffer(), { weight: '700' }).load();
      if (request !== fontRequest.current || !fontInput.current) return;
      document.fonts.add(face);
      if (customFace.current) document.fonts.delete(customFace.current);
      customFace.current = face;
      setCustomFont({ family, name: picked.name, installedFamily: picked.name.replace(/\.[^.]+$/, '') });
      setStyle(s => ({ ...s, font: family })); setError('');
    } catch { if (request === fontRequest.current) setError(t('无法读取字体，请选择 TTF、OTF 或 WOFF 字体。', 'Choose a valid TTF, OTF or WOFF font.')); }
    finally { if (request === fontRequest.current) setLoadingFont(false); }
  }
  function moveCaption(x: number, y: number) {
    setCaptionMoved(true);
    setStyle(s => ({ ...s, x: clamp(x), y: clamp(y) }));
  }
  function captionPointer(e: PointerEvent<HTMLElement>) {
    const frame = canvas.current?.getBoundingClientRect();
    if (!frame?.width || !frame.height) return;
    return { x: (e.clientX - frame.left) / frame.width, y: (e.clientY - frame.top) / frame.height };
  }
  function moveCube(x: number, y: number) {
    const { left, top } = captionCubeRect(media.width, media.height, { x, y }, style.cubeScale);
    setStyle(s => ({ ...s, cubePosition: { x: left / media.width, y: top / media.height } }));
  }
  function dragCube(e: PointerEvent<HTMLButtonElement>) {
    const grip = cubeGrip.current, frame = canvas.current?.getBoundingClientRect();
    if (!grip || !frame?.width || !frame.height || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    if (!cubeDragged.current) {
      if (Math.hypot(e.clientX - grip.startX, e.clientY - grip.startY) < 4) return;
      cubeDragged.current = true;
      closeCubeEditor();
    }
    moveCube((e.clientX - frame.left) / frame.width - grip.x, (e.clientY - frame.top) / frame.height - grip.y);
  }
  function downloadAss() {
    const families: Record<string, string> = {
      CaptionPixter: 'Pixter-Granular Bold', 'system-ui': 'Arial', monospace: 'Courier New', serif: 'Georgia',
    };
    const family = customFont && style.font === customFont.family ? customFont.installedFamily : families[style.font] ?? 'Arial';
    const content = captionAss(prepared, style, family, media.width, media.height);
    downloadBlob(file.name.replace(/\.[^.]+$/, '') + '.ass', new Blob(['\uFEFF', content], { type: 'text/plain;charset=utf-8' }));
  }
  const [customExport, setCustomExport] = useState<File>();
  const solveSelection = { range: solveRange, crop };
  async function render(useOutput: boolean, selection: ReconExportSelection) {
    if (task.current || !valid || !ready) return;
    const matchesPreview = selection.captions !== false && selection.crop === crop
      && selection.range.start === solveRange.start && selection.range.end === solveRange.end;
    if (output && matchesPreview) {
      if (useOutput) onUse?.(output);
      else downloadBlob(output.name, output);
      return;
    }
    const controller = new AbortController();
    task.current = controller; setProgress(0); setError('');
    try {
      controller.signal.throwIfAborted();
      cube?.setSolidFoundation?.(solidFoundation);
      const overlays = selection.captions !== false;
      const paintOverlay = !overlays ? undefined : paintHands ? (ctx: CanvasRenderingContext2D, time: number, exportCrop?: PixelCrop) => {
        paintWireframe?.(ctx, time, exportCrop);
        paintHands(ctx, time, exportCrop);
      } : paintWireframe;
      const result = hasTransform
        ? await (await import('@/lib/video-recon/export-transformed')).renderTransformedReconVideo(
            file, activeTransform, overlays && subtitles ? prepared : [], style, percent => {
              if (!controller.signal.aborted) setProgress(Math.min(percent, 99));
            }, controller.signal, overlays ? cube : undefined, selection.crop, selection.range, paintOverlay, movie ? labels : undefined)
        : await (await import('@/lib/video-tools/export')).renderReconVideo(
            file, overlays && subtitles ? prepared : [], style, percent => {
              if (!controller.signal.aborted) setProgress(Math.min(percent, 99));
            }, controller.signal, overlays ? cube : undefined, selection.crop, selection.range, paintOverlay, movie ? labels : undefined);
      if (controller.signal.aborted) return;
      if (matchesPreview) setOutput({ file: result, hands: !!paintHands });
      setProgress(100);
      if (useOutput) onUse?.(result);
      else downloadBlob(result.name, result);
    } catch (error) {
      setProgress(undefined);
      if (!controller.signal.aborted) setError(error instanceof VideoTimingError ? error.message
        : t('此浏览器无法将这个视频编码为 MP4，请尝试桌面浏览器或更换视频。', 'This browser could not encode this video as MP4. Try a desktop browser or a different video.'));
    } finally {
      if (task.current === controller) {
        task.current = null;
        if (controller.signal.aborted) setProgress(undefined);
      }
    }
  }
  const fontItems = [
    { value: 'CaptionPixter', label: 'Pixter Granular Bold' },
    { value: 'system-ui', label: t('系统字体', 'System sans') },
    { value: 'monospace', label: t('等宽', 'Monospace') },
    { value: 'serif', label: t('衬线', 'Serif') },
    ...(customFont ? [{ value: customFont.family, label: customFont.name }] : []),
  ];
  const styleLabel = t('字幕样式', 'Caption style');
  const cubeStyleLabel = t('魔方外观', 'Cube appearance');
  const cubeLayout = media.width > 0 && media.height > 0 ? {
    left: `${100 * cubeRect.left / media.width}%`, top: `${100 * cubeRect.top / media.height}%`,
    width: `${100 * cubeRect.edge / media.width}%`, height: `${100 * cubeRect.edge / media.height}%`,
  } : undefined;
  const overlayControls = <>
    {review && cube && cubeLayout && <canvas className="recon-caption-cube-layer" ref={cubeCanvas}
      width={cubeRect.edge} height={cubeRect.edge} style={cubeLayout} aria-hidden />}
    <canvas className="recon-caption-layer" ref={canvas} aria-hidden />
    {movie && !busy && <MovieHandles boxes={boxes} update={setLabels} />}
    {showCubeHandle && <button type="button" ref={bindCubeHandle}
      className="recon-caption-cube-handle"
      aria-label={canEditCube ? t('设置魔方外观，方向键可微调位置', 'Set cube appearance, or use arrow keys to move the cube')
        : t('移动魔方，方向键可微调', 'Move cube, or use arrow keys to adjust')}
      aria-haspopup={canEditCube ? 'dialog' : undefined} aria-expanded={canEditCube ? cubeEditorVisible : undefined}
      aria-controls={cubeEditorVisible ? cubePanelId : undefined}
      style={cubeLayout}
      onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        const frame = canvas.current!.getBoundingClientRect();
        const box = e.currentTarget.getBoundingClientRect();
        if (!frame.width || !frame.height) return;
        cubeDragged.current = false;
        cubeGrip.current = { x: (e.clientX - box.left) / frame.width, y: (e.clientY - box.top) / frame.height,
          startX: e.clientX, startY: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={dragCube} onPointerUp={dragCube} onLostPointerCapture={() => { cubeGrip.current = null; }}
      onClick={e => {
        e.stopPropagation();
        if (!canEditCube || (e.detail && cubeDragged.current)) return;
        closeStyleEditor();
        setCubeEditorOpen(open => !open);
      }}
      onKeyDown={e => {
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (!dx && !dy) return;
        e.preventDefault(); e.stopPropagation();
        moveCube((cubeRect.left + dx) / media.width, (cubeRect.top + dy) / media.height);
      }} />}
    {cubeEditorVisible && review && <div id={cubePanelId} ref={cubePanel} role="dialog" aria-label={cubeStyleLabel}
      tabIndex={-1} popover="manual" className="settings-popover-layer recon-caption-editor" style={cubePanelStyle}>
      <div className="settings-popover-panel" data-site-surface="popover">
        <strong>{cubeStyleLabel}</strong>
        <LiquidGlassChips items={['transparent', 'black']} value={solidFoundation ? 'black' : 'transparent'}
          ariaLabel={cubeStyleLabel} onChange={value => review.setSolidFoundation(value === 'black')}
          getLabel={value => value === 'black' ? t('黑色', 'Black') : t('透明', 'Transparent')} />
      </div>
    </div>}
    {captionRect && canEditCaption && <button type="button" ref={bindCaptionHandle}
      className="recon-caption-text-handle" aria-label={t('编辑字幕样式，方向键可微调位置', 'Edit caption style, or use arrow keys to move captions')}
      aria-haspopup="dialog" aria-expanded={styleEditorVisible} aria-controls={styleEditorVisible ? stylePanelId : undefined}
      style={{ left: `${100 * captionRect.x / media.width}%`, top: `${100 * captionRect.y / media.height}%`,
        width: `${100 * captionRect.width / media.width}%`, height: `${100 * captionRect.height / media.height}%` }}
      onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        captionDragged.current = false;
        const point = captionPointer(e);
        if (!point) return;
        captionGrip.current = { x: point.x - captionRect.x / media.width, y: point.y - captionRect.y / media.height,
          startX: e.clientX, startY: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => {
        const grip = captionGrip.current;
        if (!grip || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        if (!captionDragged.current) {
          if (Math.hypot(e.clientX - grip.startX, e.clientY - grip.startY) < 4) return;
          captionDragged.current = true;
          if (styleEditorVisible) closeStyleEditor();
        }
        const point = captionPointer(e);
        if (point) moveCaption(point.x - grip.x, point.y - grip.y);
      }}
      onLostPointerCapture={() => { captionGrip.current = null; }}
      onClick={e => {
        e.stopPropagation();
        if (e.detail && captionDragged.current) return;
        closeCubeEditor();
        if (styleEditorVisible) closeStyleEditor();
        else setStyleEditorOpen(true);
      }}
      onKeyDown={e => {
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (!dx && !dy) return;
        e.preventDefault(); e.stopPropagation();
        moveCaption((captionRect.x + dx) / media.width, (captionRect.y + dy) / media.height);
      }} />}
    {styleEditorVisible && <div id={stylePanelId} ref={stylePanel} role="dialog" aria-label={styleLabel} tabIndex={-1}
      popover="manual" className="settings-popover-layer recon-caption-editor recon-caption-style-panel" style={stylePanelStyle}>
      <div className="settings-popover-panel" data-site-surface="popover">
        <strong>{styleLabel}</strong>
        <div className="recon-caption-actions"><span>{t('字体', 'Font')}</span>
          <CompactSelect popupClassName="recon-caption-font-menu" ariaLabel={t('字体', 'Font')} value={style.font} disabled={loadingFont} onOpenChange={setFontMenuOpen}
            items={[...fontItems, { value: 'import-font', label: t('导入字体', 'Import font') }]}
            label={fontItems.find(item => item.value === style.font)?.label} keyboardListNavigation showArrow
            onChange={font => {
              if (font === 'import-font') fontInput.current?.click();
              else setStyle(previous => ({ ...previous, font }));
            }} />
        </div>
        {customFont && style.font === customFont.family && <label>
          {t('ASS 使用的字体名称', 'Installed font name for ASS')}
          <input value={customFont.installedFamily} onChange={e => setCustomFont({ ...customFont, installedFamily: e.currentTarget.value })} />
        </label>}
        <div className="recon-caption-actions">
          <label>{t('字号', 'Size')} <input type="number" min={MIN_CAPTION_SIZE} max={MAX_CAPTION_SIZE}
            value={sizeInput ?? Math.round(style.size)} onChange={e => {
              const input = e.currentTarget;
              setSizeInput(input.value);
              const size = input.valueAsNumber;
              if (input.validity.valid && Number.isFinite(size)) setStyle(previous => ({ ...previous, size }));
            }} onBlur={() => setSizeInput(undefined)} /> px</label>
          <label>{t('描边', 'Outline')} <input type="number" min={1} max={25} defaultValue={style.stroke} onChange={e => {
            const stroke = e.currentTarget.valueAsNumber;
            if (e.currentTarget.validity.valid && Number.isFinite(stroke)) setStyle(previous => ({ ...previous, stroke }));
          }} onBlur={e => { e.currentTarget.value = String(style.stroke); }} /> px</label>
        </div>
        <BoolToggle value={style.comments} onChange={comments => setStyle(prev => ({ ...prev, comments }))} disabled={busy}
          label={t('阶段注释', 'Stage comments')} />
      </div>
    </div>}
    <input ref={fontInput} type="file" hidden accept=".ttf,.otf,.woff,.woff2" onChange={e => {
      const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadFont(f);
    }} />
  </>;
  const useLabel = t('使用视频复盘', 'Use video reconstruction');
  const useOptions = [
    ...(onApply ? [{ value: 'solution', label: t('仅复盘', 'Reconstruction only') }] : []),
    ...(onUse ? [{ value: 'both', label: t('复盘和视频', 'Reconstruction and video'), disabled: !valid || !ready }] : []),
  ];
  const actions = movie ? <>
    <div className="recon-caption-actions">
      {busy ? <button type="button" className="btn-secondary" onClick={() => task.current?.abort()}>
        {t('取消导出', 'Cancel export')} {progress}%</button> : <>
        <button type="button" className="btn-primary" disabled={!valid || !ready}
          onClick={() => { video.current?.pause(); void render(false, solveSelection); }}>
          {output ? t('保存 MP4', 'Save MP4') : t('导出 MP4', 'Export MP4')}</button>
        {output && navigator.canShare?.({ files: [output] }) && <button type="button" className="btn-primary"
          onClick={async () => {
            try { await navigator.share({ files: [output] }); }
            catch (reason) {
              if (!(reason instanceof DOMException && reason.name === 'AbortError'))
                setError(t('无法分享，请保存视频后分享。', 'Could not share. Save the video and share it from your device.'));
            }
          }}>{t('分享视频', 'Share video')}</button>}
        <button type="button" className="btn-secondary" disabled={!duration || framing?.file !== file}
          onClick={() => { video.current?.pause(); setCustomExport(file); }}>{t('截取片段与裁切画面', 'Trim and crop')}</button>
      </>}
    </div>
    {labels.watermark && labels.logo === null && <small role="alert">
      {t('水印加载失败，将导出无水印视频。', 'The watermark failed to load. The video will export without it.')}
    </small>}
    {output && <small role="status">{t('视频已生成', 'Video ready')}</small>}
    {customExport === file && <ReconExportEditor editing file={file} duration={duration} initial={{ range: solveRange, crop }}
      transform={activeTransform} fps={movie.fps} thumbnails={movie.thumbnails} onClose={() => setCustomExport(undefined)}
      onExport={next => { setCustomExport(undefined); setSelection(next); if (video.current) video.current.currentTime = next.range.start; }} />}
    {duration > 0 && !valid && <p role="alert">{t('分段时间超出视频范围，请返回复盘核对。', 'Check the stage times against the source video.')}</p>}
    {error && <p role="alert">{error}</p>}
  </> : <>
    {typeof handStatus === 'number' && !busy && <small className="video-recon-muted" role="status">
      {t(`手指识别中 ${handStatus}%，现在导出的视频不含手指骨架。`, `Tracking hands ${handStatus}%. Export now without the hand skeleton.`)}
    </small>}
    {!review && <div className="recon-caption-actions">
      <VideoImageTools showCropLabels transform={activeTransform} cropping={selectingCrop}
        cropDisabled={!duration || busy || stepping} onCrop={() => {
          video.current?.pause();
          setSelectingFile(selectingCrop ? undefined : file);
        }} onResetCrop={manualCrop ? () => { setSelectingFile(undefined); setLocalCrop(undefined); } : undefined} />
      {([-1, 1] as const).map(d => <button type="button" className="submit-reuse-btn" key={d} disabled={!duration || stepping || selectingCrop} onClick={() => void stepFrame(d)}>
        {d < 0 ? t('上一帧', 'Previous frame') : t('下一帧', 'Next frame')}</button>)}
    </div>}
    <div className="recon-caption-actions">
      {!review && recognition?.cues?.length && !recognized ? <button type="button" className="submit-reuse-btn" disabled={busy} onClick={() => {
        setText(undefined); setError('');
      }}>{t('使用识别出的解法', 'Use recognized solution')}</button> : null}
      {(onApply || valid && ready && onUse) && <CompactSelect label={t('使用', 'Use')} ariaLabel={useLabel}
        items={useOptions} disabled={busy} triggerClassName="btn-primary" unstyledTrigger showArrow keyboardListNavigation
        onChange={value => {
          if (value === 'solution') onApply?.();
          else void render(true, solveSelection);
        }} />}
      {busy ? <button type="button" className="btn-secondary" onClick={() => task.current?.abort()}>
        {t('取消导出', 'Cancel export')}
      </button> : <CompactSelect label={t('导出', 'Export')} ariaLabel={t('导出', 'Export')}
        triggerClassName="btn-secondary" unstyledTrigger keyboardListNavigation showArrow
        items={[
          { value: 'solve', label: t('复盘区间（含字幕）', 'Solve clip with captions'), disabled: !valid || !ready },
          { value: 'full', label: t('完整原片（含字幕）', 'Full frame and duration with captions'), disabled: !valid || !ready },
          { value: 'custom', label: t('截取片段与裁切画面', 'Trim and crop'), disabled: !valid || !ready },
          { value: 'source', label: t('下载原文件', 'Download original file') },
        ]} onChange={value => {
          if (value === 'source') downloadBlob(file.name, file);
          else if (value === 'custom') setCustomExport(file);
          else void render(false, value === 'solve' ? solveSelection : { range: { start: 0, end: duration } });
        }} />}
      <button type="button" className="btn-secondary" onClick={downloadAss}
        disabled={!valid || framing?.file !== file || !media.width || !media.height || busy}>{t('下载 ASS 字幕', 'Download ASS subtitles')}</button>
      {customExport === file && <ReconExportEditor file={file} duration={duration} initial={{ range: solveRange, crop }}
        transform={activeTransform} fps={review?.view.sourceFps || 30} thumbnails={review?.view.thumbnails} onClose={() => setCustomExport(undefined)}
        onExport={selection => { setCustomExport(undefined); void render(false, selection); }} />}
    </div>
    {!recognized && duration > 0 && rows.length > 0 && <CaptionTimingImport disabled={busy} file={file} rows={rows} duration={duration}
      applied={!!timing} onChange={next => { setImported(next && { file, cues: next }); setError(''); }} />}
    {!review && !recognized && !timing && duration > 0 && <button type="button" className="submit-reuse-btn" disabled={busy}
      onClick={() => setOffset(video.current?.currentTime ?? 0)}>{t('以当前画面作为还原起点', 'Use current frame as solve start')}</button>}
    {estimateTurns && enableCube && <p className="submit-hint">
      {t('动画按各阶段用时估算每步节奏。', 'Move timing in the animation is estimated from each stage duration.')}
    </p>}
    {!review && !valid && duration > 0 && <p className="submit-hint">
      {t('请导入字幕时间，或注明各阶段用时并定位到还原起点。', 'Import caption timing, or include each stage duration and select the solve start.')}
    </p>}
    {error && <p className="submit-hint submit-hint-warn" role="alert">{error}</p>}
  </>;
  const playerSettings = <>
    {workspace?.setShowWireframe && <BoolToggle value={!!review?.view.showWireframe}
      onChange={workspace.setShowWireframe} disabled={busy} label={t('魔方追踪线框', 'Cube tracking wireframe')} />}
    {workspace?.setShowHands && handStatus !== undefined && <HandSkeletonToggle status={handStatus}
      onChange={enabled => workspace.setShowHands?.(file, enabled)} disabled={busy} />}
    {supported && <BoolToggle value={enableCube} onChange={setUseCube} disabled={busy || !canAnimate}
      label={t('动画', 'Animation')} />}
    {detectedCrop && !manualCrop && <BoolToggle value={trimBars} onChange={setTrimBars} disabled={busy}
      label={t('裁去原片黑边', 'Crop source black bars')} />}
  </>;
  const exportRing = progress !== undefined && <VideoFrameProgressRing progress={progress} label={t('导出', 'Export')} />;
  const playerFrame = overlay?.closest('.video-recon-player-frame');
  if (review) return <>
    {overlay && createPortal(overlayControls, overlay)}
    {playerFrame && exportRing && createPortal(exportRing, playerFrame)}
    {review.playerMenu && createPortal(playerSettings, review.playerMenu)}
    {review.settings && createPortal(<div className="recon-caption-editor">
      {actions}
    </div>, review.settings)}
  </>;
  const frame = media.width && media.height ? media : { width: 300, height: 150 };
  return <div className="video-recon-columns recon-caption-editor">
    <div className="recon-caption-monitor">
      <div className="video-recon-source-panel" inert={!!movie && busy}>
        <VideoStatsStage frameDecoration={exportRing} settingsAvailable={!movie} settingsItems={movie ? undefined : playerSettings} fileName={file.name} className="video-recon-stage recon-caption-preview" playback={paintVideo || movie || selection ? {
          filmstrip: movie ? undefined : <VideoSourceFilmstrip source={file} />,
          playing, speed, end: solveRange.end, origin: solveRange.start, position,
          index: Math.max(0, Math.round((position - solveRange.start) * 1000)), length: Math.round((solveRange.end - solveRange.start) * 1000) + 1,
          onPlay: () => { const v = video.current; if (v?.paused) {
            if (v.currentTime >= solveRange.end - .001 || v.currentTime < solveRange.start) v.currentTime = solveRange.start;
            void v.play();
          } else v?.pause(); },
          onSpeed: rate => { setSpeed(rate); if (video.current) video.current.playbackRate = rate; },
          onSeekIndex: ms => locate(solveRange.start + ms / 1000), onStep: direction => void stepFrame(direction),
        } : undefined}>
          <div className="recon-caption-viewport" style={{
            width: `min(100%, ${frame.width}px, calc(var(--video-recon-preview-height) * ${frame.width / frame.height}))`,
            aspectRatio: `${frame.width} / ${frame.height}`,
          }}>
            <div className="recon-caption-picture" style={media.width && media.height ? {
              width: `min(100cqw, calc(100cqh * ${media.width / media.height}))`,
              aspectRatio: `${media.width} / ${media.height}`,
            } : undefined}>
              <video ref={video} {...inlineReviewVideoProps} controls={!paintVideo && !movie && !selection && !selectingCrop} playsInline preload="auto"
                style={source.width ? { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: crop ? 'cover' : 'contain',
                  ...(paintVideo ? { visibility: 'hidden' } : {}),
                  ...(bothAxes && inset && !hasTransform ? { objectViewBox: inset } : {}),
                  objectPosition: crop && !hasTransform ? `${100 * crop.x / (source.width - crop.width || 1)}% ${100 * crop.y / (source.height - crop.height || 1)}%` : undefined,
                } : undefined}
                onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
                onLoadedMetadata={({ currentTarget: v }) => {
                  setSource({ width: v.videoWidth, height: v.videoHeight, duration: v.duration });
                  if (movie || selection) v.currentTime = solveRange.start;
                }}
                onSeeking={() => { presentedTime.current = undefined; }}
                onTimeUpdate={({ currentTarget: v }) => {
                  if (clipEnd !== undefined && !v.paused && v.currentTime >= clipEnd) { v.pause(); v.currentTime = clipEnd; }
                  setPosition(v.currentTime);
                }} onSeeked={e => setPosition(e.currentTarget.currentTime)}
                onError={() => setError(t('无法预览这个视频。', 'This video cannot be previewed.'))} />
              {selectingCrop ? <VideoCropSelection onCancel={() => setSelectingFile(undefined)} onSelect={bounds => {
                setLocalCrop({ file, bounds: mapTransformedCropToSource(bounds, activeTransform) });
                setSelectingFile(undefined);
              }} /> : overlayControls}
            </div>
          </div>
        </VideoStatsStage>
      </div>
      {actions}
    </div>
    <fieldset className="recon-caption-fields" disabled={busy}>
      {movie ? <div className="recon-movie-controls">
        <MovieControls labels={labels} update={setLabels} cube={enableCube} setCube={setUseCube} canAnimate={canAnimate} timed={allTimed}
          subtitles={subtitles} setSubtitles={setSubtitles} scale={style.cubeScale ?? 1}
          setScale={cubeScale => setStyle(prev => ({ ...prev, cubeScale }))} />
      </div> : <section><label><strong>{t('复盘文本', 'Reconstruction text')}</strong>
        <textarea className="recon-caption-text" rows={4} value={text} onChange={e => setText(e.target.value)} /></label></section>}
    </fieldset>
  </div>;
}
