'use client';

/**
 * @module FrameCountPage
 * 数帧、截取片段与提交复盘共用视频工作区。
 * 加载本地视频，逐帧控制，标记帧，计算精确时间差。
 */
import { CutPanel, CutStrip } from './CutPanel';
import { allowsVideoShortcut, frameShortcutKey, FRAME_STEPS, PLAY_PAUSE_KEYS, shortcutKey } from './frame-shortcuts';
import { editCuts, segmentsFor, uncut } from './cut-project';
import { canPickVideoFolder, droppedVideo, findOriginal, hasVideoHandle, locateVideo, pickVideo, pickVideoFolder } from './cut-files';
import ReviewCapture, { encodeReviewImage, useReviewTarget, visibleFrameCrop } from './ReviewCapture';
import { inlineReviewVideoProps } from '@cuberoot/timer-ui/video/movie-player';
import { userErrorMessage } from '@/lib/user-error';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { copyClipboardText } from '@/lib/clipboard';
import {
  ChevronDown, ChevronsUp, Film, Keyboard as IconKeyboard, Upload as IconUpload,
  Download as IconExport,
  ArrowLeft, ArrowRight, CirclePlus, Volume1, Volume2, VolumeX, X,
} from '@app-foundation/icons/lucide';
import { memo, useReducer, useState, useRef, useEffect, useEffectEvent, useLayoutEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useSuggestedCrop } from './useSuggestedCrop';
import { locateReview } from '@/lib/video-tools/round/locate';
import { scanFilm } from '@/lib/video-tools/round/scan-film';
import { VideoCropSelection } from '@/components/VideoCropSelection';
import { ExclusionOverlay, ExclusionTools } from './ReviewExclusions';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { isIdentityVideoTransform } from '@cuberoot/timer-ui/video/image-tools';
import { INITIAL_VIDEO_TRANSFORM, VideoImageTools, videoImageTransformCss } from '@/components/VideoImageTools';
import { VideoSourceFilmstrip } from '@/components/video/VideoSourceFilmstrip';
import { VideoTrimTimeline } from '@/components/VideoTrimTimeline';
import { timecode } from '@cuberoot/timer-ui/video/solve-range';
import { formatPlaybackTime, VideoPlaybackControls, useVideoControlsVisibility } from '@/components/video/VideoPlaybackControls';
import { VideoFrameStepButtons } from '@/components/video/VideoFrameStepButtons';
import { PlaybackSpeedSelect } from '@cuberoot/timer-ui/PlaybackBar';
import { useVideoViewport } from '@/hooks/useVideoViewport';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { useTranslation } from 'react-i18next';
import type mediaInfoFactoryT from 'mediainfo.js';

// mediainfo.js default browser entry is `dist/esm-bundle/index.js` which contains
// `new URL('MediaInfoModule.wasm', import.meta.url)` that Turbopack tries to statically
// resolve at compile time and fails. The package's `exports` field blocks subpath imports
// to the unbundled esm/index.js. Workaround: lazy load at runtime via Function('return import...')
// to bypass static analysis. The locateFile callback we pass below intercepts the wasm fetch.
let mediaInfoFactory: typeof mediaInfoFactoryT | null = null;
async function loadMediaInfo() {
  if (mediaInfoFactory) return mediaInfoFactory;
  const dyn = new Function('p', 'return import(p)') as (p: string) => Promise<{ default: typeof mediaInfoFactoryT }>;
  const mod = await dyn('mediainfo.js');
  mediaInfoFactory = mod.default;
  return mediaInfoFactory;
}
import { readVideoTimeline, type VideoTimeline } from '@/lib/video-tools/video-timeline';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { encodeVideoFrame, exportVideoClip, exportVideoFrame } from '@/lib/video-tools/export';
import { encodeCrop } from './encode-crop';
import { finishFrameHold, requestPausedPreview } from './seek-preview';
import { useFrameBuffer, IS_MOBILE } from './useFrameBuffer';
import { VideoInfoButton, DecodeErrorCard, LoadingProgressOverlay } from './VideoInfoPanels';
import { FrameCountDiag } from './FrameCountDiag';
import { consumePendingVideo } from '@/lib/pending-video';
import { isVideoFileName, matchesVideoFile, parseSplits, serializeSplits, type Solve, type StartFrameMethod } from './splits-file';

import './frame-count.css';
import { tr } from '@/i18n/tr';
import type { VideoReconHandoff } from '../video-recon/VideoReconClient';

// ── 类型定义 ──────────────────────────────────────────────────────────────

/** 旋转角度循环: 0 → 90 → 180 → 270 → 0 */

/** WCA 单次截断到厘秒。先取整到毫秒消掉浮点误差(裸 5.02*100 = 501.9999… 会被
 *  floor 成 501 → 5.01,4.10 → 4.09),再截断——否则算错帧数 / 显示。 */
function truncateCs(seconds: number): number {
  return Math.floor(Math.round(seconds * 1000) / 10) / 100;
}

/** 从文件名提取还原时间;后缀 + / ++ 表示该成绩已含 +2 / +4 罚时,扣除后返回计时器显示时间。 */
function parseVideoFileTime(fileName: string): { time: string; plusCount: number } | null {
  const nameNoExt = fileName.replace(/\.[^.]+$/, '');
  const last = [...nameNoExt.matchAll(/(\d+\.\d+)(\+*)(?![.\d])/g)].at(-1);
  if (!last) return null;
  const raw = parseFloat(last[1]);
  if (!Number.isFinite(raw)) return null;
  const plusCount = last[2].length;
  const rawMs = Math.round(raw * 1000);
  const adjustedMs = plusCount > 0 ? rawMs - plusCount * 2000 : rawMs;
  if (adjustedMs <= 0) return null;
  const truncated = truncateCs(adjustedMs / 1000);
  return {
    time: truncated.toFixed(2).replace(/\.?0+$/, '') || String(truncated),
    plusCount,
  };
}

/** WCA 时间→帧数公式 */
function timeToFrames(time: number, fps: number): number {
  const truncated = truncateCs(time);
  return Math.ceil((truncated + 0.009) * fps);
}

// ── IndexedDB:持久化 FileSystemDirectoryHandle 列表(MRU,最多 N 个) ──
// 让用户在多个不同目录之间切换时,无需每次重新选 Folder
const FS_DB_NAME = 'frame-count-fs';
const FS_STORE = 'handles';
const FS_KEY = 'rememberedDirs';
const MAX_REMEMBERED_DIRS = 20;

function fsOpenDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FS_DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(FS_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function fsSaveDirs(dirs: FileSystemDirectoryHandle[]): Promise<void> {
  const db = await fsOpenDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(FS_STORE, 'readwrite');
    tx.objectStore(FS_STORE).put(dirs, FS_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function fsLoadDirs(): Promise<FileSystemDirectoryHandle[]> {
  try {
    const db = await fsOpenDB();
    const result = await new Promise<FileSystemDirectoryHandle[]>((resolve, reject) => {
      const tx = db.transaction(FS_STORE, 'readonly');
      const req = tx.objectStore(FS_STORE).get(FS_KEY);
      req.onsuccess = () => {
        const v = req.result;
        if (Array.isArray(v)) resolve(v as FileSystemDirectoryHandle[]);
        else if (v) resolve([v as FileSystemDirectoryHandle]); // 兼容旧版单个 handle
        else resolve([]);
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return [];
  }
}

/** 把 newDir 提到列表头去重,保留最近 N 个 */
async function fsPromoteDir(
  list: FileSystemDirectoryHandle[],
  newDir: FileSystemDirectoryHandle,
): Promise<FileSystemDirectoryHandle[]> {
  const filtered: FileSystemDirectoryHandle[] = [];
  for (const d of list) {
    try {
      if (!(await newDir.isSameEntry(d))) filtered.push(d);
    } catch {
      filtered.push(d); // isSameEntry 失败保留(罕见)
    }
  }
  return [newDir, ...filtered].slice(0, MAX_REMEMBERED_DIRS);
}

/** 检查/请求目录的读写权限。返回是否最终拿到权限。 */
async function fsEnsurePermission(handle: FileSystemDirectoryHandle, prompt: boolean): Promise<boolean> {
  const h = handle as unknown as {
    queryPermission(opts: { mode: 'readwrite' }): Promise<PermissionState>;
    requestPermission(opts: { mode: 'readwrite' }): Promise<PermissionState>;
  };
  let perm = await h.queryPermission({ mode: 'readwrite' });
  if (perm === 'granted') return true;
  if (!prompt) return false;
  perm = await h.requestPermission({ mode: 'readwrite' });
  return perm === 'granted';
}

// ── 时间格式化 ────────────────────────────────────────────────────────────

/** 格式化秒数为 mm:ss.mmm */
function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return '00:00:000';
  const negative = seconds < 0;
  const abs = Math.round(Math.abs(seconds) * 1000);
  const m = Math.floor(abs / 60000).toString().padStart(2, '0');
  const s = Math.floor(abs / 1000 % 60).toString().padStart(2, '0');
  const ms = (abs % 1000).toString().padStart(3, '0');
  const formatted = `${m}:${s}:${ms}`;
  return negative ? `-${formatted}` : formatted;
}

// 整把共用一个整数偏移量，边界只截一次，不能逐个截断标记。
function solveShiftBounds(solve: Solve, lastFrame: number) {
  let min = -lastFrame;
  let max = lastFrame;
  for (const { frame } of solve.marks) {
    min = Math.max(min, -frame);
    max = Math.min(max, lastFrame - frame);
  }
  return { min, max };
}

// 播放条以最后一帧为右端点。标记与滑块使用同一坐标，独立于展开后的裁剪时间轴。
const SolveSeekMarkers = memo(function SolveSeekMarkers({ solves, active, selected, lastFrame, onJump, onShift, shiftOffset }: {
  solves: Solve[];
  active: number;
  selected: number | null;
  lastFrame: number;
  onJump: (solve: number, mark: number) => void;
  onShift: (index: number, frames: number, preview: boolean, mark?: number) => void;
  shiftOffset: number | null;
}) {
  const { t } = useTranslation();
  const rail = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = rail.current;
    if (!node || solves.length < 2) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [solves.length]);

  const drag = useRef<{
    id: number; index: number; mark?: number; x: number; framesPerPixel: number; delta: number | null;
  } | null>(null);
  function startDrag(event: React.PointerEvent, index: number, mark?: number) {
    const track = rail.current;
    if (!track || !event.isPrimary || event.button !== 0 || drag.current) return;
    event.preventDefault();
    const framesPerPixel = lastFrame / track.getBoundingClientRect().width;
    // 区间越过另一把时会重新排序，在固定的轨道上捕获指针。
    track.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, index, mark, x: event.clientX, framesPerPixel, delta: mark === undefined ? 0 : null };
    if (mark === undefined) onShift(index, 0, true);
  }

  function trackDrag(event: React.PointerEvent) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const distance = event.clientX - start.x;
    const delta = Math.round(distance * start.framesPerPixel);
    const commit = event.type === 'pointerup';
    // 很短的区间可能全被标记点覆盖。轻点仍然定位，拖动则以该点为预览帧。
    if (start.mark !== undefined && start.delta === null && (Math.abs(distance) < 3 || delta === 0)) {
      if (commit) {
        drag.current = null;
        onJump(start.index, start.mark);
      }
      return;
    }
    if (!commit && delta === start.delta) return;
    start.delta = delta;
    if (commit) drag.current = null;
    onShift(start.index, delta, !commit, start.mark);
  }

  function cancelDrag() {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    if (start.delta !== null) onShift(start.index, 0, false, start.mark);
  }

  useEffect(() => {
    if (shiftOffset === null) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && allowsVideoShortcut(event)) cancelDrag();
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [shiftOffset, onShift]);

  function jump(event: React.MouseEvent<HTMLButtonElement>, solve: number, mark: number) {
    // 鼠标定位后把空格键交还给播放器，键盘激活时保留焦点。
    if (event.detail > 0) event.currentTarget.blur();
    onJump(solve, mark);
  }

  const numbered = solves.length > 1;
  const bands = solves.flatMap((solve, index) => {
    const points = solve.marks.flatMap(({ frame }, mark) =>
      frame >= 0 && frame <= lastFrame ? [{ frame, mark, x: frame / Math.max(1, lastFrame) }] : []
    ).sort((a, b) => a.frame - b.frame);
    if (!points.length) return [];
    return [{ solve, index, points, start: points[0].x, end: points[points.length - 1].x }];
  }).sort((a, b) => a.start - b.start);

  // 还原区间相交或编号太近时错行，始终保持时间点的横坐标不变。
  const ends: number[] = [];
  return <div className="fc-seek-marks" ref={rail} onPointerMove={trackDrag} onPointerUp={trackDrag}
    onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
    {bands.map(({ solve, index, points, start, end }) => {
      const center = (start + end) / 2;
      const gap = width ? 24 / width : 0;
      let row = 0;
      while (ends[row] > start - gap) row++;
      ends[row] = end;
      const shifting = index === active && shiftOffset !== null;
      const tip = t('frameCount.solves.bandTip', { name: solve.name, count: points.length });
      return <div key={index} className="fc-seek-solve" data-active={active === index}
        style={{ bottom: row * 40 }}>
        {end > start && <span className="fc-seek-interval"
          title={tr({ zh: '拖动平移整把，Shift + ← / → 微调一帧', en: 'Drag to move the solve. Shift + ← / → moves one frame.' })}
          style={{ left: `${start * 100}%`, width: `${(end - start) * 100}%` }}
          onPointerDown={event => startDrag(event, index)} />}
        {shifting && <span className="fc-seek-offset" style={{ left: `clamp(28px, ${center * 100}%, 100% - 28px)` }}>
          {shiftOffset > 0 ? '+' : ''}{shiftOffset} {tr({ zh: '帧', en: 'f' })}
        </span>}
        {numbered && !shifting && <button type="button" className="fc-seek-number" title={tip} aria-label={tip}
          aria-pressed={active === index} style={{ left: `clamp(2px, ${center * 100}%, 100% - 2px)` }}
          onClick={event => jump(event, index, points[0].mark)}>{index + 1}</button>}
        {points.map(({ frame, mark, x }, i) => {
          // 相邻点很近时平分点击区域，避免后一个按钮挡住前一个。
          const spacing = Math.min(x - (points[i - 1]?.x ?? -1), (points[i + 1]?.x ?? 2) - x);
          const label = `${solve.name} ${t('frameCount.marks.triTip', { i: mark, frame })}`;
          return <button key={mark} type="button" className="fc-seek-point"
            title={label} aria-label={label} aria-current={active === index && selected === mark}
            style={{ left: `${x * 100}%`, maxWidth: `${spacing * 100}%` }}
            onPointerDown={event => { if (end > start) startDrag(event, index, mark); }}
            onClick={event => { if (event.detail === 0 || end === start) jump(event, index, mark); }} />;
        })}
      </div>;
    })}
  </div>;
});

function FrameSeekPreview({ src, seconds, label, videoStyle, thumbnail, exact }: {
  src: string; seconds: number; label: string; videoStyle: React.CSSProperties;
  thumbnail: ImageBitmap | null; exact: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const decoder = useRef<HTMLVideoElement | null>(null);

  // 移动中只画缓存，重复命中同一关键帧时不重绘。
  useLayoutEffect(() => {
    if (!thumbnail?.width) return;
    const c = canvas.current!;
    c.getContext('2d')?.drawImage(thumbnail, 0, 0, c.width, c.height);
  }, [thumbnail]);

  // 停稳后才按需解码，复用独立游标，不抢主播放器的预取队列。
  useEffect(() => {
    if (exact) return;
    const timer = window.setTimeout(() => {
      const video = decoder.current ??= document.createElement('video');
      const seek = () => { video.currentTime = Math.min(seconds, video.duration); };
      video.onseeked = () => {
        const c = canvas.current;
        if (c && !video.seeking && video.videoWidth) {
          c.getContext('2d')?.drawImage(video, 0, 0, c.width, c.height);
        }
      };
      if (!video.src) {
        video.muted = true;
        video.playsInline = true;
        video.disableRemotePlayback = true;
        video.onloadedmetadata = seek;
        video.src = src;
      } else if (!video.readyState) {
        video.onloadedmetadata = seek;
      } else {
        seek();
      }
    }, 100);
    return () => {
      clearTimeout(timer);
      if (decoder.current) decoder.current.onloadedmetadata = decoder.current.onseeked = null;
    };
  }, [src, seconds, exact]);

  useEffect(() => () => {
    const video = decoder.current;
    if (!video) return;
    video.removeAttribute('src');
    video.load();
    decoder.current = null;
  }, []);

  return <div className="fc-seek-preview" aria-hidden="true">
    <div className="fc-seek-hint"><ChevronsUp size={15} />
      {tr({ zh: '向上拉以精确地调整播放进度', en: 'Pull up for precise seeking' })}
    </div>
    <div className="fc-seek-image">
      <canvas ref={canvas} width={560} height={360} style={videoStyle} />
    </div>
    <span>{label}</span>
  </div>;
}

// ── MediaInfo FPS 检测 ──────────────────────────────────────────────────

async function detectFpsFromFile(file: File): Promise<number | null> {
  try {
    const factory = await loadMediaInfo();
    const mi = await factory({
      locateFile: () => '/MediaInfoModule.wasm',
    });
    const getSize = () => file.size;
    const readChunk = async (chunkSize: number, offset: number) => {
      const buf = await file.slice(offset, offset + chunkSize).arrayBuffer();
      return new Uint8Array(buf);
    };
    let result;
    try {
      result = await mi.analyzeData(getSize, readChunk);
    } finally {
      mi.close();
    }
    if (!result || typeof result === 'string') return null;
    const videoTrack = result.media?.track?.find(
      (t: { '@type': string }) => t['@type'] === 'Video'
    ) as { FrameRate?: number; FrameRate_Num?: number; FrameRate_Den?: number } | undefined;
    if (!videoTrack) return null;
    if (videoTrack.FrameRate_Num && videoTrack.FrameRate_Den) {
      return Math.round((videoTrack.FrameRate_Num / videoTrack.FrameRate_Den) * 100) / 100;
    }
    if (videoTrack.FrameRate && videoTrack.FrameRate > 0) {
      return Math.round(videoTrack.FrameRate * 100) / 100;
    }
    return null;
  } catch (err) {
    // 预期的 fallback: MediaInfo 失败后由 mp4box 兜底, 不是真错误, 用 info 不污染警告列表
    console.info('[FrameCount] MediaInfo detection failed, falling back to mp4box:', err);
    return null;
  }
}

// ── 快捷键数据 ────────────────────────────────────────────────────────────

const PLAYBACK_RATES = ['frame', 0.25, 0.5, 1, 1.5, 2] as const;
type PlaybackRate = typeof PLAYBACK_RATES[number];

// action/section 字段是 i18n key 后缀, 在 'frameCount.shortcutsModal.section.*' / 'action.*' 下
const SHORTCUTS = [
  { section: 'marking' },
  { action: 'addSplitMark', keys: ['M'] },
  { action: 'addSolve', keys: ['+'] },
  { action: 'prevMarkCross', keys: ['↑'] },
  { action: 'nextMarkCross', keys: ['↓'] },
  { section: 'navigation' },
  { action: 'prevSolve', keys: ['←'] },
  { action: 'nextSolve', keys: ['→'] },
  { action: 'shiftSolveLeft', keys: ['Shift', '←'] },
  { action: 'shiftSolveRight', keys: ['Shift', '→'] },
] as const;

const PLAYBACK_SHORTCUTS = [
  { section: 'playback' },
  { action: 'playPause', keys: PLAY_PAUSE_KEYS, alternatives: true },
  { action: 'forward1', keys: ['D', '.'], alternatives: true },
  { action: 'back1', keys: ['A', ','], alternatives: true },
  { action: 'forward10', keys: ['E'] },
  { action: 'back10', keys: ['Q'] },
  { action: 'scrollFrame', keys: ['Shift', 'Scroll'] },
  { action: 'forward1Sec', keys: ['L'] },
  { action: 'copyFrame', keys: ['C'] },
] as const;

// ── Timeline 缩略图 canvas 小组件 ──
// 把 ImageBitmap 画到 canvas, flex:1 让其自适应 filmstrip 宽度
function ThumbnailCanvas({ bitmap }: { bitmap: ImageBitmap }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !bitmap.width || !bitmap.height) return;
    if (c.width !== bitmap.width) c.width = bitmap.width;
    if (c.height !== bitmap.height) c.height = bitmap.height;
    const ctx = c.getContext('2d');
    if (ctx) ctx.drawImage(bitmap, 0, 0);
  }, [bitmap]);
  return <canvas ref={ref} className="video-timeline-thumb" />;
}

// ── 组件 ──────────────────────────────────────────────────────────────────

function ShortcutsDialog({ onClose, playbackOnly }: { onClose: () => void; playbackOnly: boolean }) {
  const { t } = useTranslation();
  const backdropProps = useModalDismiss(onClose);
  return (
    <div className="fc-modal-overlay" {...backdropProps}>
      <div className="fc-modal" data-af-glass-optics="frosted" data-site-surface="popover" role="dialog" aria-modal="true" aria-labelledby="fc-shortcuts-title">
        <button className="fc-modal-close" onClick={onClose} aria-label={tr({ zh: '关闭', en: 'Close' })} autoFocus><X size={18} /></button>
        <h2 id="fc-shortcuts-title">{t('frameCount.shortcutsModal.title')}</h2>
        {(playbackOnly ? PLAYBACK_SHORTCUTS : [...SHORTCUTS, ...PLAYBACK_SHORTCUTS]).map((item, i) =>
          'section' in item ? (
            <div key={i} className="fc-shortcut-section">{t(`frameCount.shortcutsModal.section.${item.section}`)}</div>
          ) : (
            <div key={i} className="fc-shortcut-row">
              <span className="fc-shortcut-action">{t(`frameCount.shortcutsModal.action.${item.action}`)}</span>
              <span className="fc-shortcut-keys">
                {item.keys.map((k, j) => (
                  <span key={j}>
                    {j > 0 && <span style={{ color: 'var(--muted-foreground)', margin: '0 2px' }}>
                      {'alternatives' in item ? tr({ zh: '或', en: 'or' }) : '+'}
                    </span>}
                    <kbd className="fc-kbd">{k === ' ' ? tr({ zh: '空格', en: 'Space' }) : k}</kbd>
                  </span>
                ))}
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}

interface FrameReviewControls {
  resetRange: () => void;
  trimmed: boolean;
  disabled: boolean;
  onBegin: () => void;
}

interface FrameReviewSource {
  cubeOrder: number;
  scramble: string;
  autoRange: boolean;
  solveSeconds?: number;
  inlineTimeline?: boolean;
  file: File;
  manual?: boolean;
  initial?: VideoReconHandoff;
  onReplace: (file: File) => void;
  sidebar: (controls: FrameReviewControls) => React.ReactNode;
}

export default function FrameVideoWorkspace({ active, cutting, onReconstruct, reviewBarSlot, review, initialFile }: {
  active: boolean;
  onReconstruct: (handoff: VideoReconHandoff) => void;
  initialFile?: File;
} & (
  | { review: FrameReviewSource; cutting: false; reviewBarSlot?: never }
  | { review?: never; cutting: boolean; reviewBarSlot?: HTMLElement | null }
)) {
  const { t } = useTranslation();

  const videoRef = useRef<HTMLVideoElement>(null);
  const captureTarget = useReviewTarget();
  const reviewTarget = review ? null : captureTarget;
  const reviewFile = review?.file;
  const initial = review?.initial;
  const onReplace = review?.onReplace;
  const [capturing, setCapturing] = useState(false);
  const firstFramePlay = useRef<Promise<void> | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 设备端诊断浮层开关 — URL 带 ?fcdiag=1 时显示 (真机 iOS 调试用,正常用户不可见)
  const [fcDiag, setFcDiag] = useState(false);
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setFcDiag(sp.get('fcdiag') === '1' || window.location.hash.includes('fcdiag'));
  }, []);

  // 视频状态
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [{ file: videoFile, timeline }, setSource] = useState<{ file: File | null; timeline: VideoTimeline | null }>({ file: null, timeline: null });

  const [videoName, setVideoName] = useState('');
  const [videoAspect, setVideoAspect] = useState<number>();
  const [isPlaying, setIsPlaying] = useState(false);
  const [framePlaying, setFramePlaying] = useState(false);
  const playing = isPlaying || framePlaying;
  const playbackVisibility = useVideoControlsVisibility(active && videoSrc ? playing : undefined);
  const [dragging, setDragging] = useState(false);
  const [totalFrames, setTotalFrames] = useState(0);

  // WebCodecs 帧缓冲 canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const videoPress = useRef<{ x: number; y: number } | null>(null);
  const [useCanvasDisplay, setUseCanvasDisplay] = useState(false);
  // 诊断: useCanvasDisplay 每次变化时,打印状态和 canvas 尺寸
  useEffect(() => {
    const c = canvasRef.current;
    console.log('[FCLog] useCanvasDisplay →', useCanvasDisplay, {
      canvasW: c?.width, canvasH: c?.height,
      blackRisk: useCanvasDisplay && (!c || c.width === 0 || c.height === 0),
    });
  }, [useCanvasDisplay]);



  // 帧计数状态
  const [videoFps, setVideoFps] = useState(60);

  const [currentFrame, setCurrentFrame] = useState(0);

  // 起表帧计算方法: 'fps' = WCA 公式 (time × fps); 'timestamp' = 用 sample timestamps 精确定位。
  // Add 钮 auto-seek 时选择哪一种;两种的预测结果始终并排显示以便对比。
  const [startFrameMethod, setStartFrameMethod] = useState<'fps' | 'timestamp'>('fps');

  // 播放速率
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);
  const speedOpenedByPointer = useRef(false);
  const frameMode = playbackRate === 'frame';
  // 倍速默认静音，手动选择后沿用用户设置。逐帧预览仍独立静音。
  const [muteOverride, setMuteOverride] = useState<boolean | null>(null);
  const playbackMuted = frameMode || (muteOverride ?? (playbackRate !== 1));
  const [volume, setVolume] = useState(1);
  const audibleVolume = playbackMuted ? 0 : volume;
  const volumeLabel = tr({ zh: '音量', en: 'Volume' });

  // 多 Solve 管理
  const [solves, setSolves] = useState<Solve[]>([{ name: 'Solve 1', marks: [], time: '' }]);
  const [activeSolveIdx, setActiveSolveIdx] = useState(0);
  const [selectedMarkIdx, setSelectedMarkIdx] = useState<number | null>(null);

  // The target belongs to an exact loaded File, never to whichever video happens to render later.
  const [saveTarget, setSaveTarget] = useState<{ dir: FileSystemDirectoryHandle; file: File } | null>(null);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [readyFile, setReadyFile] = useState<File | null>(null);
  const [saveStatus, setSaveStatus] = useState<'permission' | 'saving' | 'saved' | 'error'>('permission');
  const loadSequenceRef = useRef(0);
  const loadedSolvesRef = useRef<Solve[] | null>(null);
  const loadedMethodRef = useRef<StartFrameMethod>('fps');
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const currentProjectRef = useRef({ file: videoFile, solves, fps: videoFps, method: startFrameMethod, readyFile });
  useEffect(() => {
    currentProjectRef.current = { file: videoFile, solves, fps: videoFps, method: startFrameMethod, readyFile };
  }, [videoFile, solves, videoFps, startFrameMethod, readyFile]);
  // 持久化记忆的目录句柄列表(IndexedDB,MRU 顺序)。拖放/选文件时遍历查找同名视频。
  const restoringDirsRef = useRef<Promise<void> | null>(null);
  const rememberedDirsRef = useRef<FileSystemDirectoryHandle[]>([]);

  // UI 状态
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [toast, setToast] = useState<string | null>(null);


  // 图像变换（独立状态）
  const [imageTransform, setImageTransform] = useState(INITIAL_VIDEO_TRANSFORM);
  const [selectionTool, setSelectionTool] = useState<'crop' | 'exclude' | null>(null);
  const cropMode = selectionTool === 'crop';
  const [exclusions, setExclusions] = useState<SourceCrop[]>([]);
  // undefined follows the suggestion, null explicitly keeps the full frame.
  const [manualCrop, setManualCrop] = useState<SourceCrop | null>();
  const [wheelCrop, setWheelCrop] = useState<SourceCrop>();
  const viewport = useVideoViewport(wrapperRef, !!videoSrc && active, !!selectionTool);
  const resetViewport = viewport.reset;

  // Timeline trimmer
  const [showReviewStrip, setShowReviewStrip] = useState(true);
  const [countStart, setTrimStart] = useState(0);
  const [countEnd, setTrimEnd] = useState(0);
  const [rangeSet, setRangeSet] = useState<false | 'auto' | 'manual'>(false);
  const trimStart = cutting ? 0 : countStart;
  const trimEnd = cutting ? 0 : countEnd;
  const [cuts, edit] = useReducer(editCuts, uncut);
  const [cutBusy, setCutBusy] = useState(false);
  const segments = useMemo(() => segmentsFor(cuts.preview ?? cuts.present, totalFrames), [cuts, totalFrames]);
  const currentCut = segments.findIndex(s => s.start <= currentFrame && currentFrame < s.end);
  const [cutFolder, setCutFolder] = useState<FileSystemDirectoryHandle | null>(null);
  useEffect(() => {
    if (!cutting) return;
    setSelectionTool(null);
    setShowShortcuts(false);
    setShowExportMenu(false);
  }, [cutting]);
  const trimTrackRef = useRef<HTMLDivElement>(null);
  const trimDragRef = useRef<{ side: 'left' | 'right' | 'seek'; startX: number; startVal: number } | null>(null);
  const pendingDragPlayback = useRef<AbortController>(undefined);
  // 拖动 playhead 时绕过 React, 直接操作 DOM 避免 setCurrentFrame 触发整个组件重渲染
  const playheadRef = useRef<HTMLDivElement>(null);
  const playheadTooltipRef = useRef<HTMLSpanElement>(null);

  const clipExport = useRef<AbortController>(undefined);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // iOS Safari 全局禁缩放: 拦截 gesture* 事件 (双指 pinch 和双击 zoom)
  useEffect(() => {
    if (!active) return;
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', prevent);
    document.addEventListener('gesturechange', prevent);
    document.addEventListener('gestureend', prevent);
    return () => {
      document.removeEventListener('gesturestart', prevent);
      document.removeEventListener('gesturechange', prevent);
      document.removeEventListener('gestureend', prevent);
    };
  }, [active]);
  // solveTime 派生自当前 active solve 的 time 字段 (每个 solve 自己的 time)
  useEffect(() => {
    if (reviewTarget) setSolves([{ name: 'Solve 1', marks: [], time: reviewTarget.time }]);
  }, [reviewTarget]);
  const solveTime = solves[activeSolveIdx]?.time ?? '';
  const setSolveTime = useCallback((v: string) => {
    setSolves(prev => prev.map((s, i) => i === activeSolveIdx ? { ...s, time: v } : s));
  }, [activeSolveIdx]);

  // ── WebCodecs 帧缓冲 ──
  // iOS Safari (尤其首次上传) 同时让 <video> 元素和 mp4box 读同一个 blob 会出现并发读 race,
  // 表现为主画面和缩略图全黑、第二次重传同文件才正常. Gate: 等 <video> 元素 loadeddata 后再
  // 把 file 交给 WebCodecs, 避免抢读. videoFirstFrameReady 在下面声明, 但 React hooks 顺序无所谓
  // (useState 一次性返回, 不在乎彼此声明位置).
  const [videoFirstFrameReady, setVideoFirstFrameReady] = useState(false);
  const { getFrame, prefetch, getKeyFrameThumb, keyFrameThumbs, isReady: frameBufferReady, decoderDead, loadProgress, parseFailed, audioInfo, vfrInfo, sampleCount: fbSampleCount, decoderConfig: fbDecoderConfig } = useFrameBuffer(active && videoFirstFrameReady ? videoFile : null, videoFps, timeline);

  // 帧号始终指向可见画面。只有缺少逐帧数据时才按平均帧率估算。
  const frameTime = (frame: number) => timeline?.timeAt(frame) ?? frame / videoFps;

  // Timeline 缩略图个数 — 按设备/方向自适应
  // 移动端竖屏 5 / 移动端横屏 7 / 桌面 10
  const [timelineThumbCount, setTimelineThumbCount] = useState(10);
  useEffect(() => {
    const computeCount = () => {
      const h = window.innerHeight;
      const isMobilePortrait = window.matchMedia('(max-width: 768px) and (orientation: portrait)').matches;
      const isMobileLandscape = window.matchMedia('(max-width: 1024px) and (orientation: landscape)').matches && h <= 600;
      if (isMobilePortrait) return 5;
      if (isMobileLandscape) return 7;
      return 10;
    };
    const update = () => setTimelineThumbCount(computeCount());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  // Timeline thumbnails —— 一次计算后锁定,避免 phase2 解码中抽样位置抖动
  const [timelineThumbs, setTimelineThumbs] = useState<typeof keyFrameThumbs>([]);
  // 视频切换/count 改变/fps 改变 (frameIdx 坐标重映射) 时重置
  useEffect(() => {
    setTimelineThumbs([]);
  }, [active, videoFile, timelineThumbCount, videoFps]);
  // 有 thumbs 时按目标帧位置挑最近的一张填充
  useEffect(() => {
    if (!active || timelineThumbs.length >= timelineThumbCount) return;
    if (!videoFirstFrameReady || !keyFrameThumbs[0]?.bitmap.width || totalFrames <= 0) return;
    const out: typeof keyFrameThumbs = [];
    for (let i = 0; i < timelineThumbCount; i++) {
      const targetPIdx = Math.round(
        (i / Math.max(1, timelineThumbCount - 1)) * (totalFrames - 1)
      );
      // 二分找最接近 targetPIdx 的缓存帧
      let best = keyFrameThumbs[0];
      let bestDist = Math.abs(best.frameIdx - targetPIdx);
      for (const t of keyFrameThumbs) {
        const d = Math.abs(t.frameIdx - targetPIdx);
        if (d < bestDist) { bestDist = d; best = t; }
      }
      out.push(best);
    }
    setTimelineThumbs(out);
  }, [active, videoFirstFrameReady, keyFrameThumbs, totalFrames, timelineThumbCount, timelineThumbs.length]);

  // ── 计算值 ──

  // 拖动只改变预览，松手后再交给原有的标记文件保存逻辑。
  const [shiftPreview, setShiftPreview] = useState<{ index: number; solve: Solve; offset: number } | null>(null);
  const visibleSolves = useMemo(() => shiftPreview
    ? solves.map((solve, i) => i === shiftPreview.index ? shiftPreview.solve : solve)
    : solves, [solves, shiftPreview]);
  const activeSolve = visibleSolves[activeSolveIdx] || visibleSolves[0];
  const solveTimeNum = parseFloat(solveTime) || 0;
  // wcaFrames unused — superseded by startFramePreview.framesBack
  // const wcaFrames = solveTimeNum > 0 && videoFps > 0 ? timeToFrames(solveTimeNum, videoFps) : 0;

  // 起表帧预测: 两种方法并排给出预测, end frame 取"最新一个 mark"或当前 currentFrame
  // 用于 UI 展示对比,实际 auto-seek 时再基于 startFrameMethod 选一个
  // timestamp 方法使用和 FPS 公式相同的 (⌊time⌋₂ + 0.009) 调整时间, 保证两种方法查询同一个"目标时间点"
  const startFramePreview = useMemo(() => {
    if (solveTimeNum <= 0 || videoFps <= 0) return null;
    const endFrame = activeSolve && activeSolve.marks.length > 0
      ? activeSolve.marks[activeSolve.marks.length - 1].frame
      : currentFrame;
    if (endFrame <= 0) return null;
    const truncatedTime = truncateCs(solveTimeNum); // ⌊time⌋₂
    const adjustedTime = truncatedTime + 0.009;                 // 和 WCA 公式一致的目标时差
    const framesBack = timeToFrames(solveTimeNum, videoFps);
    const byFps = Math.max(0, endFrame - framesBack);
    const endSampleTs = timeline?.pts[endFrame] ?? null;
    const targetTs = endSampleTs !== null ? endSampleTs - adjustedTime : null;
    const byTs = timeline && targetTs !== null ? timeline.frameAt(targetTs) : null;
    const byTsSampleTs = byTs !== null && timeline ? timeline.pts[byTs] : null;
    return { endFrame, framesBack, byFps, byTs, truncatedTime, endSampleTs, targetTs, byTsSampleTs };
  }, [solveTimeNum, videoFps, activeSolve, currentFrame, timeline]);

  const endFrame = trimEnd || totalFrames;
  const selectedRange = useCallback(() => {
    const duration = timeline?.duration ?? videoRef.current?.duration;
    const estimatedEnd = endFrame / videoFps;
    const start = trimStart === 0 ? 0 : (timeline?.timeAt(trimStart) ?? trimStart / videoFps);
    const end = endFrame === totalFrames && duration && Number.isFinite(duration)
      ? duration : (timeline?.timeAt(endFrame) ?? estimatedEnd);
    return end > start ? { start, end } : { start: trimStart / videoFps, end: estimatedEnd };
  }, [timeline, trimStart, endFrame, totalFrames, videoFps]);
  const trimmed = trimStart > 0 || endFrame < totalFrames;
  const canReconstruct = videoFile && readyFile === videoFile && videoFps > 0 && endFrame > trimStart;
  const range = review && canReconstruct ? selectedRange() : undefined;
  const order = review?.cubeOrder ?? 0;
  const solveSeconds = review?.solveSeconds && review.solveSeconds > 0 ? review.solveSeconds : solveTimeNum;
  const scanDuration = active && review?.autoRange && readyFile === reviewFile && !initial &&
    !rangeSet && !mediaFailed && range && Number.isFinite(range.end) ? range.end : 0;
  const { suggested, preview, pick, locating, trimming, setTrimming } = useSuggestedCrop(videoSrc,
    active && !scanDuration && !!reviewFile && reviewFile === readyFile && videoFirstFrameReady && !mediaFailed &&
    manualCrop === undefined && !selectionTool && !exclusions.length && !initial?.crop,
    order, review?.scramble ?? '', range, trimmed);
  const preparationLabel = scanDuration
    ? tr({ zh: '正在自动截取片段', en: 'Auto-trimming the clip' })
    : locating && !trimming ? tr({ zh: '正在自动裁切画面', en: 'Auto-cropping the frame' }) : null;
  const sourceCrop = manualCrop === undefined ? suggested : manualCrop ?? undefined;
  const previewCrop = manualCrop === undefined ? preview : sourceCrop;
  // 图像 transform CSS（应用到 video 元素）
  const getVideoStyle = useCallback((): React.CSSProperties => {
    if (cropMode || cutting) return {};
    const transforms: string[] = [];
    const orientation = videoImageTransformCss(imageTransform);
    if (orientation) transforms.push(orientation);
    let clipPath: string | undefined;
    if (previewCrop && previewCrop.width > 0 && previewCrop.height > 0) {
      const { x, y, width, height } = previewCrop;
      const scale = 1 / Math.max(width, height);
      transforms.push(`scale(${scale}) translate(${(0.5 - x - width / 2) * 100}%, ${(0.5 - y - height / 2) * 100}%)`);
      clipPath = `inset(${y * 100}% ${(1 - x - width) * 100}% ${(1 - y - height) * 100}% ${x * 100}%)`;
    }
    return { transform: transforms.join(' ') || 'none', clipPath };
  }, [imageTransform, previewCrop, cropMode, cutting]);

  // ── Toast ──

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1500);
  }, []);

  const copyToClipboard = useCallback((text: string, label: string) => {
    void copyClipboardText(text).then(ok => { if (ok) showToast(t('frameCount.toast.copied', { label })); });
  }, [showToast, t]);

  // ── 视频控制 ──

  const currentFrameRef = useRef(0);
  const holdDirection = useRef<-1 | 1 | null>(null);
  const cancelPreview = useRef<() => void>(undefined);
  const reverseRaf = useRef(0);
  const ownedVideoUrl = useRef<string>(undefined);

  useEffect(() => () => {
    loadSequenceRef.current++;
    pendingDragPlayback.current?.abort();
    if (ownedVideoUrl.current) URL.revokeObjectURL(ownedVideoUrl.current);
  }, []);
  useEffect(() => () => {
    clipExport.current?.abort();
    cancelPreview.current?.();
    cancelAnimationFrame(reverseRaf.current);
    holdDirection.current = null;
  }, [active, cutting, videoSrc]);
  useEffect(() => {
    if (!decoderDead) return;
    cancelPreview.current?.();
    cancelAnimationFrame(reverseRaf.current);
    if (holdDirection.current && videoRef.current?.paused) {
      const f = currentFrameRef.current;
      videoRef.current.currentTime = timeline?.midpoint(f) ?? (f + 0.5) / videoFps;
      holdDirection.current = null;
    }
    setUseCanvasDisplay(false);
  }, [decoderDead, timeline, videoFps]);
  const isDraggingRef = useRef(false);
  const thumbMissLoggedRef = useRef(false);
  const dragPrefetchCenterRef = useRef<number | null>(null);

  // 拖动专用的"丝滑 scrub"路径 — PR/剪映式架构
  // 核心纪律:
  //   - canvas 在整个拖动过程中常亮,绝不切换 display (避免 layout thrashing)
  //   - 完全不碰 video.currentTime (避免 decoder 争抢)
  //   - canvas 尺寸锁死在 beginDragOverlay 里设定的 video 原生分辨率,
  //     所有 drawImage 拉伸填满 → 精确帧/缩略图混用也不会闪
  //   - 优先精确帧,缩略图只作 cache miss 垫底 (I 帧间隔 ~60 帧, 单靠它颗粒度太粗)
  //   - 节流 prefetch 把 ±60 帧解码进缓存,大部分 mousemove 都能命中
  // domOnly=true: 拖动 scrub 模式, 跳过 setCurrentFrame (调用方负责用 ref 更新 playhead/tooltip DOM)
  const seekToFrameRough = useCallback((frame: number, domOnly = false) => {
    if (videoFps <= 0) return;
    const maxFrame = totalFrames > 0 ? totalFrames - 1 : frame;
    const f = Math.max(0, Math.min(maxFrame, frame));
    currentFrameRef.current = f;
    if (!domOnly) setCurrentFrame(f);
    // 优先精确帧,未命中用 I 帧缩略图垫底 (保证 playhead 跟随时画面也持续推进)
    const bmp = getFrame(f) ?? getKeyFrameThumb(f);
    if (!bmp) {
      if (!thumbMissLoggedRef.current) {
        console.warn('[FCLog] seekToFrameRough MISS — scrub frozen on last frame', { f });
        thumbMissLoggedRef.current = true;
      }
    } else {
      thumbMissLoggedRef.current = false;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && canvas && canvas.width !== 0) {
        ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      }
    }
    // 节流 prefetch: 偏离上次中心超过半个范围才重派,
    // 避免每次 mousemove rAF 都堆积 decode queue.
    // prefetch 内部命中 cache 会立即 return, 且不 bump seq, 多次调用安全.
    const lastCenter = dragPrefetchCenterRef.current;
    if (lastCenter === null || Math.abs(f - lastCenter) > 30) {
      prefetch(f, 60);
      dragPrefetchCenterRef.current = f;
    }
  }, [videoFps, totalFrames, getFrame, getKeyFrameThumb, prefetch]);

  // 拖动开始前的准备:把当前 video 元素上显示的帧抓拍到 canvas,并把 canvas 尺寸
  // 锁定在 video 原生分辨率,整个拖动过程中 canvas 尺寸/显示状态都不再变化
  const beginDragOverlay = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // 固定 canvas 为 video 原生分辨率 — 整个拖动过程不变
    const w = video.videoWidth || 1920;
    const h = video.videoHeight || 1080;
    canvas.width = w;
    canvas.height = h;
    // 初始绘制: 优先精确帧,次选缩略图,再次 video 元素快照
    const exact = getFrame(currentFrameRef.current);
    const thumb = getKeyFrameThumb(currentFrameRef.current);
    let painted = false;
    if (exact) {
      ctx.drawImage(exact, 0, 0, w, h);
      painted = true;
    } else if (thumb) {
      ctx.drawImage(thumb, 0, 0, w, h);
      painted = true;
    } else if (video.videoWidth > 0) {
      ctx.drawImage(video, 0, 0, w, h);
      painted = true;
    }
    // 没画成任何东西就不要切到 canvas 覆盖 <video> —— 否则黑屏
    if (painted) {
      setUseCanvasDisplay(true);
    } else {
      console.warn('[FCLog] beginDragOverlay FAILED to paint — keeping <video> visible');
    }
  }, [getFrame, getKeyFrameThumb]);

  const seekToFrame = useCallback((frame: number) => {
    const video = videoRef.current;
    if (!video || videoFps <= 0) return;
    // 上界必须夹到 totalFrames-1: 否则 mark 在旧 fps 下记录(如 1478 帧 @60fps)
    // 切到新 fps 后 currentTime 会超过 video.duration, 浏览器渲染黑屏
    const maxFrame = totalFrames > 0 ? totalFrames - 1 : frame;
    const f = Math.max(0, Math.min(maxFrame, frame));
    // 立即更新 UI
    currentFrameRef.current = f;
    setCurrentFrame(f);

    cancelPreview.current?.();

    // Native seeks supersede each other. Always position the fallback first,
    // including when the exact bitmap is unavailable or decoding later fails.
    video.currentTime = timeline?.midpoint(f) ?? (f + 0.5) / videoFps;
    if (!frameBufferReady || !video.paused) {
      setUseCanvasDisplay(false);
      return;
    }
    let requested = false;
    cancelPreview.current = requestPausedPreview(video, () => currentFrameRef.current === f, () => {
      const bmp = getFrame(f);
      if (!bmp) {
        if (!requested) prefetch(f, 10);
        requested = true;
        return false;
      }
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && canvas) {
        canvas.width = bmp.width;
        canvas.height = bmp.height;
        ctx.drawImage(bmp, 0, 0);
      }
      setUseCanvasDisplay(!!ctx);
      return true;
    }, () => setUseCanvasDisplay(false));
  }, [timeline, videoFps, totalFrames, frameBufferReady, getFrame, prefetch]);



  // 同步 ref（播放、拖动等路径更新帧号时）
  useEffect(() => { currentFrameRef.current = currentFrame; }, [currentFrame]);

  // 最后一帧的中点仍早于媒体结尾。自然播完和手动定位到底都应一次重播。
  const sourceEnd = totalFrames - 1;
  // 复盘与导出使用 [start, end)，预览停在保留的最后一帧。
  const reviewTrimmed = !!review && trimmed && totalFrames > 0;
  const lastFrame = reviewTrimmed ? endFrame - 1 : Math.min(endFrame, sourceEnd);
  const replay = !playing && totalFrames > 0 && currentFrame >= (frameMode || reviewTrimmed ? lastFrame : sourceEnd);
  const playbackTimeFrame = replay && currentFrame >= sourceEnd ? totalFrames : currentFrame;

  const stepFrames = useCallback((n: number) => {
    const video = videoRef.current;
    if (!video || videoFps <= 0 || lastFrame < 0) return;

    pendingDragPlayback.current?.abort();
    setFramePlaying(false);
    // 统一用 seek — play+pause 方式在高帧率视频下不精确
    video.pause();
    setIsPlaying(false);
    seekToFrame(Math.max(trimStart, Math.min(lastFrame, currentFrameRef.current + n)));
  }, [videoFps, trimStart, lastFrame, seekToFrame]);

  const stepSeconds = useCallback((s: number) => {
    const video = videoRef.current;
    if (!video || videoFps <= 0) return;
    const newTime = Math.max(0, Math.min(video.duration, video.currentTime + s));
    const target = timeline?.frameAt(newTime) ?? Math.floor(newTime * videoFps);
    if (reviewTrimmed && (target < trimStart || target >= lastFrame)) {
      video.pause();
      setFramePlaying(false);
      seekToFrame(target < trimStart ? trimStart : lastFrame);
      return;
    }
    if (video.paused) {
      setFramePlaying(false);
      seekToFrame(target);
      return;
    }
    video.currentTime = newTime;
    setCurrentFrame(Math.min(sourceEnd, target));
    setUseCanvasDisplay(false);
  }, [timeline, videoFps, sourceEnd, seekToFrame, reviewTrimmed, trimStart, lastFrame]);

  function changeVolume(level: number) {
    const video = videoRef.current;
    // 静音时保留上一次的非零音量，点击喇叭即可恢复。
    if (level > 0) {
      setVolume(level);
      if (video) video.volume = level;
    }
    setMuteOverride(level === 0);
    if (video && !video.paused && !holdDirection.current) video.muted = level === 0;
  }

  // 逐帧时保持媒体暂停，按源帧索引定位，变帧率视频也不会跳帧。
  useEffect(() => {
    if (!active || !framePlaying || !frameMode || videoFps <= 0 || totalFrames <= 0) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(currentFrameRef.current + 1, lastFrame);
      seekToFrame(next);
      if (next >= lastFrame) setFramePlaying(false);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [active, framePlaying, frameMode, videoFps, totalFrames, currentFrame, lastFrame, seekToFrame]);

  const startPlayback = useCallback((video: HTMLVideoElement) => {
    cancelPreview.current?.();
    setUseCanvasDisplay(false);
    setIsPlaying(true);
    void video.play().catch(() => setIsPlaying(false));
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || selectionTool || mediaFailed || holdDirection.current) return;
    pendingDragPlayback.current?.abort();
    if (frameMode) {
      if (replay || (!framePlaying && currentFrameRef.current < trimStart)) seekToFrame(trimStart);
      setFramePlaying(!framePlaying);
    } else if (video.paused || video.ended || firstFramePlay.current) {
      if (replay || video.ended || (reviewTrimmed && currentFrameRef.current < trimStart)) {
        const start = reviewTrimmed ? trimStart : 0;
        currentFrameRef.current = start;
        setCurrentFrame(start);
        video.currentTime = start === 0 ? 0 : timeline?.timeAt(start) ?? start / videoFps;
      }
      // 用户接管首帧预加载，避免预加载完成后又暂停。
      firstFramePlay.current = null;
      video.muted = playbackMuted;
      startPlayback(video);
    } else {
      video.pause();
    }
  }, [selectionTool, mediaFailed, frameMode, framePlaying, replay, reviewTrimmed, trimStart, timeline, videoFps, seekToFrame, playbackMuted, startPlayback]);

  function changeRate(rate: PlaybackRate) {
    const video = videoRef.current;
    if (!video) return;
    setPlaybackRate(rate);
    if (rate === 'frame') {
      pendingDragPlayback.current?.abort();
      setFramePlaying(!video.paused && !firstFramePlay.current);
      video.pause();
      video.muted = true;
      seekToFrame(currentFrameRef.current);
    } else {
      video.playbackRate = rate;
      video.muted = muteOverride ?? (rate !== 1);
      if (framePlaying) startPlayback(video);
      setFramePlaying(false);
    }
  }

  useLayoutEffect(() => {
    if (active) return;
    setShiftPreview(null);
    firstFramePlay.current = null;
    setFramePlaying(false);
    holdDirection.current = null;
    trimDragRef.current = null;
    isDraggingRef.current = false;
    dragPrefetchCenterRef.current = null;
    pendingDragPlayback.current?.abort();
    videoRef.current?.pause();
    setUseCanvasDisplay(false);
    if (canvasRef.current) canvasRef.current.width = canvasRef.current.height = 0;
    setSelectionTool(null);
    setShowShortcuts(false);
    setShowExportMenu(false);
  }, [active]);
  // ── Solve 管理 ──

  const renumberSolves = (list: Solve[]) => list.map((s, i) => ({ ...s, name: `Solve ${i + 1}` }));

  const addSolve = useCallback(() => {
    if (reviewTarget) return;
    setSolves(prev => {
      const next = renumberSolves([...prev, { name: '', marks: [], time: '' }]);
      setActiveSolveIdx(next.length - 1);
      return next;
    });
    setSelectedMarkIdx(null);
    showToast(t('frameCount.toast.solveAdded'));
  }, [reviewTarget, showToast, t]);

  const removeSolve = useCallback(() => {
    if (solves.length <= 1) {
      setSolves(prev => [{ ...prev[0], name: 'Solve 1', marks: [], time: prev[0]?.time ?? '' }]);
      setSelectedMarkIdx(null);
      showToast(t('frameCount.toast.marksCleared'));
      return;
    }
    setSolves(prev => {
      const filtered = prev.filter((_, i) => i !== activeSolveIdx);
      const next = renumberSolves(filtered);
      setActiveSolveIdx(Math.min(activeSolveIdx, next.length - 1));
      return next;
    });
    setSelectedMarkIdx(null);
    showToast(t('frameCount.toast.solveRemoved'));
  }, [solves.length, activeSolveIdx, showToast, t]);

  const addMark = useCallback(() => {
    // 防止重复标记同一帧
    const previous = solves[activeSolveIdx].marks;
    if (previous.some(m => m.frame === currentFrame)) return;
    const marks = [...previous, { frame: currentFrame }].sort((a, b) => a.frame - b.frame);
    setSolves(prev => prev.map((solve, i) => i === activeSolveIdx ? { ...solve, marks } : solve));
    if (selectedMarkIdx !== null) setSelectedMarkIdx(marks.indexOf(previous[selectedMarkIdx]));
    showToast(t('frameCount.toast.markAdded', { frame: currentFrame }));
    // WCA 自动跳转：填写了 Time 且当前 solve 尚无 mark 时，标记 End Frame 后自动跳转到 Start Frame 并自动 Add
    if (solveTimeNum > 0 && videoFps > 0 && solves[activeSolveIdx]?.marks.length === 0) {
      let startFrame: number;
      if (startFrameMethod === 'timestamp') {
        // 和 WCA 公式 (⌊time⌋₂+.009) 对齐,两种方法查询同一个目标时间点
        const truncated = truncateCs(solveTimeNum);
        const tsFrame = timeline?.frameAt(timeline.timeAt(currentFrame) - (truncated + 0.009));
        // samples 未就绪时 fallback 到 fps 公式, 不让用户等
        startFrame = tsFrame ?? Math.max(0, currentFrame - timeToFrames(solveTimeNum, videoFps));
      } else {
        startFrame = Math.max(0, currentFrame - timeToFrames(solveTimeNum, videoFps));
      }
      startFrame = Math.max(0, startFrame);
      seekToFrame(startFrame);
      // 自动添加 startFrame 的 mark（如果不重复）
      setSolves(prev => {
        const next = [...prev];
        const solve = { ...next[activeSolveIdx] };
        if (!solve.marks.some(m => m.frame === startFrame)) {
          solve.marks = [...solve.marks, { frame: startFrame }].sort((a, b) => a.frame - b.frame);
          next[activeSolveIdx] = solve;
        }
        return next;
      });
    }
  }, [activeSolveIdx, selectedMarkIdx, currentFrame, solves, showToast, solveTimeNum, videoFps, seekToFrame, startFrameMethod, timeline, t]);

  const removeMark = useCallback((idx: number) => {
    setSolves(prev => {
      const next = [...prev];
      const solve = { ...next[activeSolveIdx] };
      solve.marks = solve.marks.filter((_, i) => i !== idx);
      next[activeSolveIdx] = solve;
      const remaining = solve.marks.length;
      if (remaining > 0) {
        // 当前 solve 还有 mark，停在同位置（或往前一格）
        setSelectedMarkIdx(Math.min(idx, remaining - 1));
      } else {
        // 当前 solve 已空，跨 solve 找最近的 mark
        // 优先往前（帧号更小）的 solve，再往后
        let found = false;
        for (let si = activeSolveIdx - 1; si >= 0; si--) {
          if (next[si].marks.length > 0) {
            setActiveSolveIdx(si);
            setSelectedMarkIdx(next[si].marks.length - 1);
            found = true;
            break;
          }
        }
        if (!found) {
          for (let si = activeSolveIdx + 1; si < next.length; si++) {
            if (next[si].marks.length > 0) {
              setActiveSolveIdx(si);
              setSelectedMarkIdx(0);
              found = true;
              break;
            }
          }
        }
        if (!found) setSelectedMarkIdx(null);
      }
      return next;
    });
  }, [activeSolveIdx]);

  const frameMarked = activeSolve.marks.some(m => m.frame === currentFrame);
  function updateMark() {
    if (selectedMarkIdx === null || frameMarked) return;
    const moved = { frame: currentFrame };
    const marks = activeSolve.marks.map((m, i) => i === selectedMarkIdx ? moved : m).sort((a, b) => a.frame - b.frame);
    const nextIndex = marks.indexOf(moved);
    setSolves(prev => prev.map((solve, i) => i === activeSolveIdx ? { ...solve, marks } : solve));
    setSelectedMarkIdx(nextIndex);
    showToast(t('frameCount.toast.markUpdated', { i: nextIndex, frame: currentFrame }));
  }

  const jumpToMark = useCallback((solve: number, mark: number) => {
    setActiveSolveIdx(solve);
    setSelectedMarkIdx(mark);
    seekToFrame(solves[solve].marks[mark].frame);
  }, [solves, seekToFrame]);

  const shiftSolve = useCallback((index: number, frames: number, preview = false, markIndex?: number) => {
    const solve = solves[index];
    if (!solve || solve.marks.length < 2 || sourceEnd < 0 || capturing) return;
    const { min, max } = solveShiftBounds(solve, sourceEnd);
    if (min > 0 || max < 0) return;
    const offset = Math.max(min, Math.min(max, Math.round(frames)));
    const shifted = { ...solve, marks: solve.marks.map(({ frame }) => ({ frame: frame + offset })) };
    const anchor = markIndex ?? (index === activeSolveIdx && selectedMarkIdx !== null ? selectedMarkIdx
      : solve.marks.reduce((best, mark, i) => Math.abs(mark.frame - currentFrameRef.current)
        < Math.abs(solve.marks[best].frame - currentFrameRef.current) ? i : best, 0));

    pendingDragPlayback.current?.abort();
    videoRef.current?.pause();
    setFramePlaying(false);
    setActiveSolveIdx(index);
    setSelectedMarkIdx(anchor);
    setShiftPreview(preview ? { index, solve: shifted, offset } : null);
    if (!preview && offset !== 0) {
      setSolves(prev => prev.map((item, i) => i === index && item === solve ? shifted : item));
    }
    seekToFrame(shifted.marks[anchor].frame);
  }, [solves, sourceEnd, capturing, activeSolveIdx, selectedMarkIdx, seekToFrame]);

  const shiftBounds = solveShiftBounds(activeSolve, sourceEnd);

  // 上/下键跨 Solve 切换 mark
  const navigateMarkGlobal = useCallback((dir: 1 | -1) => {
    // 构建全局 mark 列表（按帧升序）
    const allMarks: { solveIdx: number; markIdx: number; frame: number }[] = [];
    for (let si = 0; si < solves.length; si++) {
      solves[si].marks.forEach((m, mi) => {
        allMarks.push({ solveIdx: si, markIdx: mi, frame: m.frame });
      });
    }
    allMarks.sort((a, b) => a.frame - b.frame);
    if (allMarks.length === 0) return;

    // 找当前选中 mark 在全局列表的位置
    let curGlobalIdx = -1;
    if (selectedMarkIdx !== null) {
      curGlobalIdx = allMarks.findIndex(
        (x) => x.solveIdx === activeSolveIdx && x.markIdx === selectedMarkIdx,
      );
    }

    const nextGlobalIdx = curGlobalIdx === -1
      ? (dir === 1 ? 0 : allMarks.length - 1)
      : Math.max(0, Math.min(allMarks.length - 1, curGlobalIdx + dir));

    const target = allMarks[nextGlobalIdx];
    jumpToMark(target.solveIdx, target.markIdx);
  }, [solves, activeSolveIdx, selectedMarkIdx, jumpToMark]);

  // ── 视频帧同步 ──

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    const syncFrame = (frame: number) => {
      if (reviewTrimmed && lastFrame < sourceEnd && frame >= lastFrame) {
        video.pause();
        seekToFrame(lastFrame);
      } else {
        setCurrentFrame(frame);
      }
    };
    const hasRVFC = typeof video.requestVideoFrameCallback === 'function';
    if (hasRVFC) {
      let handle: number;
      const onFrame: VideoFrameRequestCallback = (_, metadata) => {
        // 只在播放时由 video 驱动 currentFrame；手动 step 时 video 被 pause，RVFC 不会干扰
        if (videoFps > 0 && !video.paused) {
          syncFrame(timeline?.frameAt(metadata.mediaTime + 0.000001) ?? Math.floor(video.currentTime * videoFps));
        }
        handle = video.requestVideoFrameCallback(onFrame);
      };
      handle = video.requestVideoFrameCallback(onFrame);
      return () => video.cancelVideoFrameCallback(handle);
    } else {
      const onTimeUpdate = () => {
        if (videoFps > 0 && !video.paused) {
          syncFrame(timeline?.frameAt(video.currentTime) ?? Math.floor(video.currentTime * videoFps));
        }
      };
      video.addEventListener('timeupdate', onTimeUpdate);
      return () => video.removeEventListener('timeupdate', onTimeUpdate);
    }
  }, [timeline, videoSrc, videoFps, reviewTrimmed, lastFrame, sourceEnd, seekToFrame]);

  // ── 文件加载 ──

  const loadFile = useCallback(async (file: File, initialSolves?: Solve[], initialFps?: number,
    method: StartFrameMethod = 'fps', hasTimes = false) => {
    const current = currentProjectRef.current;
    const sameVideo = current.file === file && current.readyFile === file;
    if (sameVideo && !initialSolves?.length) return;
    if (!sameVideo) clipExport.current?.abort();
    const sequence = ++loadSequenceRef.current;
    const clock = await readVideoTimeline(file);
    if (sequence !== loadSequenceRef.current) return;
    setStartFrameMethod(method);
    if (!sameVideo) {
      pendingDragPlayback.current?.abort();
      setReadyFile(null);
      setMediaFailed(false);
      // Let the video element decode its first frame before WebCodecs reads the new blob.
      setVideoFirstFrameReady(false);
      setFramePlaying(false);
      firstFramePlay.current = null;
      setTimelineThumbs([]);
      edit({ type: 'reset' });
      setCutFolder(null);
      if (ownedVideoUrl.current) URL.revokeObjectURL(ownedVideoUrl.current);
      ownedVideoUrl.current = URL.createObjectURL(file);
      setVideoSrc(ownedVideoUrl.current);
      setSource({ file, timeline: clock });
      setVideoName(file.name);
      setVideoAspect(undefined);
      setCurrentFrame(0);
      setTotalFrames(clock?.count ?? 0);
      resetViewport();
      setTrimStart(0);
      setTrimEnd(0);
      setRangeSet(false);
      setShowReviewStrip(true);
      setSelectionTool(null);
      setExclusions([]);
      setManualCrop(undefined);
      setImageTransform(INITIAL_VIDEO_TRANSFORM);
      setIsPlaying(false);
      setUseCanvasDisplay(false);
    }

    // 从文件名提取还原时间作为 Solve 1 的默认 time (仅 Solve 1, 其余 solve 留空)
    // 后缀 + / ++ 表示成绩已含 +2 / +4 罚时,需扣除后得到计时器原始显示时间
    const parsedFileTime = parseVideoFileTime(file.name);
    let defaultTime = parsedFileTime?.time ?? '';

    if (reviewTarget && !parsedFileTime?.plusCount) defaultTime = reviewTarget.time;
    const finalSolves = initialSolves && initialSolves.length > 0
      ? initialSolves.map((s, i) => i === 0 && !hasTimes && !s.time ? { ...s, time: defaultTime } : s)
      : [{ name: 'Solve 1', marks: [], time: defaultTime }];
    loadedSolvesRef.current = finalSolves;
    loadedMethodRef.current = method;
    setShiftPreview(null);
    setSolves(finalSolves);
    setActiveSolveIdx(0);
    setSelectedMarkIdx(null);
    if (clock) {
      setVideoFps(clock.fps);
    } else if (initialFps && initialFps > 0) {
      setVideoFps(initialFps);
    } else if (!sameVideo) {
      const detected = await detectFpsFromFile(file);
      if (sequence !== loadSequenceRef.current) return;
      setVideoFps(detected && detected > 0 ? detected : 60);
    }
    setReadyFile(file);
  }, [reviewTarget, resetViewport]);

  const rememberDirectory = useCallback(async (dir: FileSystemDirectoryHandle) => {
    const promoted = await fsPromoteDir(rememberedDirsRef.current, dir);
    rememberedDirsRef.current = promoted;
    fsSaveDirs(promoted).catch(e => console.warn('[FS] save dirs failed', e));
  }, []);

  // Read before enabling writes: a corrupt/unreadable sidecar must never be overwritten.
  const loadFromDirectoryEntry = useCallback(async (
    dir: FileSystemDirectoryHandle,
    videoEntry: { name: string; handle: FileSystemFileHandle },
    droppedFile?: File,
  ) => {
    const file = droppedFile ?? await videoEntry.handle.getFile();
    const current = currentProjectRef.current;
    // Authorizing the current video keeps every mark already entered on screen.
    if (current.file && current.readyFile === current.file && (!droppedFile || current.file === droppedFile)
      && (current.solves.some(s => s.marks.length > 0)
        || current.solves !== loadedSolvesRef.current || current.method !== loadedMethodRef.current)
      && await matchesVideoFile(current.file, file)) {
      setSaveTarget({ dir, file: current.file });
      return;
    }
    let parsed: ReturnType<typeof parseSplits> | undefined;
    try {
      const handle = await dir.getFileHandle(videoEntry.name + '.splits.txt');
      parsed = parseSplits(await (await handle.getFile()).text());
      const clock = await readVideoTimeline(file);
      if (parsed.visibleFrames && !clock) throw new Error('Missing video timeline for saved marks');
      if (clock && !parsed.visibleFrames && parsed.hasTimes && parsed.fps && clock.count !== clock.decodeToFrame.length) {
        for (const solve of parsed.solves) for (const mark of solve.marks) {
          const visible = clock.legacyFrame(mark.frame, parsed.fps);
          if (visible === null) throw new Error('Split outside the movie edit list');
          mark.frame = visible;
        }
      }
    } catch (error) {
      if ((error as { name?: string }).name !== 'NotFoundError') {
        showToast(tr({ zh: '无法读取标记文件，已停止自动保存以免覆盖。', en: 'Could not read the splits file. Auto-save stopped to avoid overwriting it.' }));
        return;
      }
    }
    setSaveTarget(null);
    await loadFile(file, parsed?.solves, parsed?.fps ?? undefined, parsed?.startFrameMethod, parsed?.hasTimes);
    setSaveTarget({ dir, file });
    if (parsed) showToast(t('frameCount.toast.splitsLoaded', { count: parsed.solves.length }));
  }, [loadFile, showToast, t]);

  // Export access alone must never enable or reload the frame counter's sidecar.
  const chooseVideoDirectory = useCallback(async (file: File, forCut = false) => {
    if (!canPickVideoFolder()) {
      showToast(t('frameCount.toast.folderNotSupported'));
      return null;
    }
    try {
      const root = await pickVideoFolder(file);
      const match = await locateVideo(root, file);
      if (!match) {
        showToast(hasVideoHandle(file)
          ? tr({ zh: '请选择包含原视频的文件夹，可以选上层目录。', en: 'Choose the video folder or one of its parent folders.' })
          : tr({ zh: '请选择原视频所在的文件夹。', en: 'Choose the folder that directly contains the video.' }));
        return null;
      }
      const { dir, handle } = match;
      await rememberDirectory(root);
      if (currentProjectRef.current.file !== file) return null;
      if (forCut) setCutFolder(dir);
      else await loadFromDirectoryEntry(dir, { name: file.name, handle }, file);
      return dir;
    } catch (error) {
      if ((error as { name?: string }).name !== 'AbortError') {
        console.warn('[Video] directory permission:', error);
        showToast(tr({ zh: '请允许读写原视频所在文件夹。', en: 'Allow read and write access to the video folder.' }));
      }
      return null;
    }
  }, [loadFromDirectoryEntry, rememberDirectory, showToast, t]);

  async function exportFolder() {
    if (!videoFile || reviewTarget) return null;
    const dir = cutFolder ?? (saveTarget?.file === videoFile ? saveTarget.dir : null);
    if (dir && await fsEnsurePermission(dir, false).catch(() => false) && await findOriginal(dir, videoFile)) return dir;
    // A persisted handle can outlive its grant. Only an explicit export may
    // request access again, and only for a root containing this exact file.
    for (const root of rememberedDirsRef.current) {
      try {
        const match = await locateVideo(root, videoFile, () => fsEnsurePermission(root, true));
        if (!match) continue;
        if (currentProjectRef.current.file !== videoFile) return null;
        setCutFolder(match.dir);
        return match.dir;
      } catch (error) {
        if ((error as DOMException).name === 'AbortError') return null;
      }
    }
    return chooseVideoDirectory(videoFile, true);
  }

  const tryLoadViaRememberedDir = useCallback(async (file: File): Promise<boolean> => {
    for (const root of rememberedDirsRef.current) {
      try {
        // No surprise permission prompts for unrelated remembered folders.
        if (!await fsEnsurePermission(root, false)) continue;
        const match = await locateVideo(root, file);
        if (!match) continue;
        await rememberDirectory(root);
        await loadFromDirectoryEntry(match.dir, { name: file.name, handle: match.handle }, file);
        return true;
      } catch { /* Disconnected/revoked directories are not save targets. */ }
    }
    return false;
  }, [loadFromDirectoryEntry, rememberDirectory]);

  const importVideo = useCallback(async (file: File) => {
    if (!isVideoFileName(file.name) && !file.type.startsWith('video/')) return;
    if (file.name.startsWith('._')) return;
    if (onReplace) return onReplace(file);
    await saveQueueRef.current;
    await restoringDirsRef.current;
    // A private session never reads or overwrites the original video's sidecar.
    if (!reviewTarget && await tryLoadViaRememberedDir(file)) return;
    setSaveTarget(null);
    setSaveStatus('permission');
    await loadFile(file);
  }, [loadFile, tryLoadViaRememberedDir, reviewTarget, onReplace]);

  // 启动时恢复记忆的目录列表(不 prompt 权限,等用户操作时再请求)
  useEffect(() => {
    // 复盘选区由调用方持有原片，不读取或写入数帧标记文件。
    const suppliedFile = reviewFile ?? initialFile;
    if (suppliedFile) {
      void loadFile(suppliedFile);
      return;
    }
    restoringDirsRef.current = fsLoadDirs().then((arr) => {
      rememberedDirsRef.current = arr;
      if (arr.length > 0) console.log(`[FS] restored ${arr.length} remembered dir(s)`);
    });
  }, [reviewFile, initialFile, loadFile]);

  // Only the initial selection may move automatically. Snap outwards on the
  // original presentation clock, including variable-rate and edited files.
  const applyRange = useEffectEvent((suggestion?: { start: number; end: number }) => {
    if (rangeSet || initial || !active || reviewFile !== readyFile) return;
    setRangeSet('auto');
    if (!suggestion) return;
    const start = timeline?.frameAt(suggestion.start) ?? Math.floor(suggestion.start * videoFps);
    const last = timeline?.frameAt(suggestion.end) ?? Math.floor(suggestion.end * videoFps);
    const lastTime = timeline?.timeAt(last) ?? last / videoFps;
    const end = Math.min(totalFrames, lastTime < suggestion.end - 1e-6 ? last + 1 : last);
    if (start >= end || (!start && end === totalFrames)) return;
    setTrimStart(start);
    setTrimEnd(end);
    if (videoRef.current?.paused && currentFrameRef.current < start) seekToFrame(start);
  });
  useEffect(() => {
    if (!scanDuration || !reviewFile) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => { controller.abort(); applyRange(); }, 12000);
    if (videoFirstFrameReady) void scanFilm({ kind: 'stops', file: reviewFile, duration: scanDuration, withTurns: true }, controller.signal)
      .then(scan => {
        if (!controller.signal.aborted) applyRange(locateReview(scan, scanDuration, solveSeconds));
      })
      .catch(() => { if (!controller.signal.aborted) applyRange(); })
      .finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [reviewFile, scanDuration, videoFirstFrameReady, solveSeconds]);

  // 从「复盘此区间」带入原片坐标，切回选区时不覆盖用户后续调整。
  const restored = useRef<VideoReconHandoff>(undefined);
  useEffect(() => {
    if (!initial || initial === restored.current || initial.file !== readyFile || !totalFrames || !videoFps) return;
    restored.current = initial;
    setRangeSet('manual');
    const { range, transform, crop } = initial;
    const frameAt = (time: number) => timeline?.frameAt(time) ?? Math.round(time * videoFps);
    const start = Math.min(frameAt(range.start), totalFrames - 1);
    const end = range.end >= (timeline?.duration ?? videoRef.current?.duration ?? Infinity)
      ? totalFrames : Math.min(totalFrames, Math.max(start + 1, frameAt(range.end)));
    setTrimStart(start);
    setTrimEnd(end);
    setImageTransform(transform);
    setExclusions(initial.exclusions ?? []);
    setManualCrop(crop);
    seekToFrame(start);
  }, [initial, readyFile, totalFrames, videoFps, timeline, seekToFrame]);

  // 点击外部关闭 Export 下拉菜单
  useEffect(() => {
    if (!showExportMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showExportMenu]);

  // ── 拖放 / 文件选择 ──

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setDragging(false);
    void droppedVideo(e.dataTransfer).then(file => { if (file) void importVideo(file); });
  }, [importVideo]);

  async function openVideo() {
    const file = await pickVideo(() => fileInputRef.current?.click());
    if (file) await importVideo(file);
  }

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void importVideo(file);
  }, [importVideo]);

  useEffect(() => {
    if (reviewFile || initialFile || window.frameElement?.hasAttribute('data-review-label')) return;
    const pending = consumePendingVideo();
    if (pending) void importVideo(pending);
  }, [importVideo, reviewFile, initialFile]);

  // Snapshot + serialize writes: switching videos cannot redirect a pending save to a new file.
  useEffect(() => {
    if (!saveTarget || readyFile !== videoFile || saveTarget.file !== videoFile) return;
    // Merely opening a video for cutting must not create a splits file.
    if (cutting && solves === loadedSolvesRef.current && startFrameMethod === loadedMethodRef.current) return;
    const { dir, file } = saveTarget;
    const text = serializeSplits(solves, videoFps, startFrameMethod, !!timeline);
    let active = true;
    setSaveStatus('saving');
    const write = async () => {
      try {
        const handle = await dir.getFileHandle(file.name + '.splits.txt', { create: true });
        const writable = await handle.createWritable();
        try { await writable.write(text); await writable.close(); }
        catch (error) { await writable.abort().catch(() => {}); throw error; }
        if (active) setSaveStatus('saved');
      } catch (error) {
        console.warn('[Splits] write failed:', error);
        if (active) setSaveStatus('error');
      }
    };
    saveQueueRef.current = saveQueueRef.current.then(write, write);
    return () => { active = false; };
  }, [cutting, saveTarget, readyFile, videoFile, solves, videoFps, startFrameMethod, timeline]);

  // ── 快捷键 ──

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (document.hidden || capturing || shiftPreview || cutBusy || selectionTool) return;
    const key = frameShortcutKey(e, cutting, review ? wrapperRef.current : null);
    if (!key) return;
    if (e.shiftKey && (key === 'arrowleft' || key === 'arrowright')) {
      e.preventDefault();
      shiftSolve(activeSolveIdx, key === 'arrowleft' ? -1 : 1);
      return;
    }
    if (PLAY_PAUSE_KEYS.some(binding => binding.toLowerCase() === key)) {
      if (!videoRef.current) return;
      e.preventDefault();
      if (!e.repeat) togglePlay();
      return;
    }
    const frameStep = FRAME_STEPS.get(key);

    // 长按 D/A：流畅播放
    if (!frameMode && e.repeat && (frameStep === 1 || frameStep === -1)) {
      e.preventDefault();
      const video = videoRef.current;
      if (video && !holdDirection.current) {
        holdDirection.current = frameStep;
        video.muted = true;
        cancelPreview.current?.();
        if (frameStep === -1) {
          // 向后：WebCodecs 帧缓冲 + seeked 链 fallback
          // 关键：保持统一节奏，不在 rAF 和 seeked 之间交替
          const firstFrame = reviewTrimmed ? trimStart : 0;
          let hitCount = 0, missCount = 0, waiting = 0;

          // prefetch 全偏后退方向。lowestPrefetched 跟踪已请求 prefetch 到的最低帧,
          // 避免每 10 帧无脑触发,导致正在跑的 decode 反复被新请求 supersede。
          console.log(`[StepBack] START frame=${currentFrameRef.current}, bufferReady=${frameBufferReady}`);
          // 按 fps 自适应预取,但封顶 120 帧/批,防止单次 decode 过大导致首次响应慢
          // triggerLead 设在 range 的 ~80%,较早触发下一批,给 decoder 充裕时间
          // 启动时并排派 2 批 —— useFrameBuffer 内部有 2 路并发 decoder 池,两批同时解
          const prefetchRange = Math.min(120, Math.max(60, Math.round(videoFps)));
          const triggerLead = Math.round(prefetchRange * 0.8);
          let lowestPrefetched = currentFrameRef.current;
          if (frameBufferReady) {
            prefetch(currentFrameRef.current, prefetchRange, 'backward');
            lowestPrefetched = currentFrameRef.current - prefetchRange;
            if (lowestPrefetched > 0) {
              prefetch(lowestPrefetched, prefetchRange, 'backward');
              lowestPrefetched -= prefetchRange;
            }
          }

          // 基于真实时间+累加器计算步进，保持 1x 速（高 FPS 视频在 60Hz 屏幕上会跳帧显示）
          let lastTime = performance.now();
          let frameBudget = 0; // 积累未消费的"帧数预算"，防止 floor 截断导致的长期速度偏差
          const stepBack = (now?: number) => {
            if (!holdDirection.current) {
              console.log(`[StepBack] STOP — hits: ${hitCount}, misses: ${missCount}`);
              return;
            }
            const t = now ?? performance.now();
            const elapsed = (t - lastTime) / 1000;
            lastTime = t;
            // 用 video.playbackRate 实时读取,支持长按中切换倍速
            frameBudget += elapsed * videoFps * (video.playbackRate || 1);
            // 限制上限防止切到后台后积攒过多帧预算
            if (frameBudget > 4) frameBudget = 4;
            const step = Math.max(1, Math.floor(frameBudget));
            const f = Math.max(firstFrame, currentFrameRef.current - step);

            const bitmap = frameBufferReady ? getFrame(f) : null;
            // 精确帧命中 → 高清渲染; 未命中则尝试用最近 I 帧缩略图作为"低分辨率垫图"
            // 让 playhead + 画面持续推进, 高 fps 视频下宁可画面颗粒也不要完全冻住
            const thumb = !bitmap && frameBufferReady ? getKeyFrameThumb(f) : null;
            const drawable: ImageBitmap | null = bitmap ?? thumb;
            if (drawable) {
              waiting = 0;
              frameBudget -= step;
              currentFrameRef.current = f;
              setCurrentFrame(f);
              if (bitmap) hitCount++; else missCount++;
              const canvas = canvasRef.current;
              const ctx = canvas?.getContext('2d');
              if (ctx && canvas) {
                canvas.width = drawable.width;
                canvas.height = drawable.height;
                ctx.drawImage(drawable, 0, 0);
              }
              setUseCanvasDisplay(true);

              // 接近 prefetch 边界(剩余 triggerLead 帧)时触发下一段,留时间给后台解码
              if (frameBufferReady && f - triggerLead <= lowestPrefetched && lowestPrefetched > 0) {
                const newCenter = lowestPrefetched;
                prefetch(newCenter, prefetchRange, 'backward');
                lowestPrefetched = newCenter - prefetchRange;
              }
              if (f > firstFrame) reverseRaf.current = requestAnimationFrame(stepBack);
            } else if (frameBufferReady && f > firstFrame && ++waiting < 120) {
              // 连缩略图都没有 (极早期还没解出任何 I 帧) — 保持当前画面,rAF 重试
              missCount++;
              if (missCount <= 3) {
                console.log(`[StepBack] WAIT frame=${f}, no thumb yet...`);
              }
              if (f > firstFrame) reverseRaf.current = requestAnimationFrame(stepBack);
            } else {
              // WebCodecs 不可用 — 传统 seeked 链 fallback
              frameBudget -= step;
              currentFrameRef.current = f;
              setCurrentFrame(f);
              missCount++;
              setUseCanvasDisplay(false);
              if (f > firstFrame) {
                const next = () => stepBack();
                video.addEventListener('seeked', next, { once: true });
                cancelPreview.current = () => video.removeEventListener('seeked', next);
              }
              video.currentTime = timeline?.midpoint(f) ?? f / videoFps;
            }
          };
          stepBack();
        } else {
          // 长按前进到末尾应停住，不能触发浏览器的自动重播。
          if (currentFrameRef.current < (reviewTrimmed ? lastFrame : sourceEnd) && !video.ended) startPlayback(video);
        }
      }
      return;
    }

    if (frameStep !== undefined) {
      e.preventDefault();
      stepFrames(frameStep);
      return;
    }
    switch (key) {
      case 'm': e.preventDefault(); addMark(); break;
      case '+': case '=': e.preventDefault(); addSolve(); break;
      case 'l': e.preventDefault(); stepSeconds(1); break;
      case 'c': e.preventDefault(); copyToClipboard(String(currentFrame), t('frameCount.toast.labelFrame', { frame: currentFrame })); break;
      case 'arrowup': e.preventDefault(); navigateMarkGlobal(-1); break;
      case 'arrowdown': e.preventDefault(); navigateMarkGlobal(1); break;
      case 'arrowleft':
        e.preventDefault();
        setActiveSolveIdx(i => Math.max(0, i - 1));
        setSelectedMarkIdx(null);
        break;
      case 'arrowright':
        e.preventDefault();
        setActiveSolveIdx(i => Math.min(solves.length - 1, i + 1));
        setSelectedMarkIdx(null);
        break;
    }
  });

  // The browser can drop keyup when the user switches windows or tabs.
  const releaseHold = useEffectEvent((e?: KeyboardEvent) => {
    const frameStep = holdDirection.current;
    if (!frameStep || (e && FRAME_STEPS.get(shortcutKey(e)) !== frameStep)) return;
    holdDirection.current = null;
    cancelAnimationFrame(reverseRaf.current);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.muted = true;
      setIsPlaying(false);

      if (frameStep === -1) {
        const f = currentFrameRef.current;
        cancelPreview.current?.();
        cancelPreview.current = finishFrameHold(video, timeline?.midpoint(f) ?? f / videoFps,
          () => setUseCanvasDisplay(false));
      } else {
        const f = Math.min(reviewTrimmed ? lastFrame : sourceEnd, timeline?.frameAt(video.currentTime) ?? Math.floor(video.currentTime * videoFps));
        currentFrameRef.current = f;
        setCurrentFrame(f);
      }

      // 触发 prefetch 以备下次后退
      if (frameBufferReady) {
        prefetch(currentFrameRef.current, 30);
      }
    }
  });

  useEffect(() => {
    if (!active) return;
    const onBlur = () => releaseHold();
    const onVisibilityChange = () => {
      if (document.hidden) releaseHold();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', releaseHold);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', releaseHold);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [active]);

  // Shift+滚轮逐帧
  useEffect(() => {
    if (!active) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.shiftKey || !videoSrc || capturing || cutBusy || shiftPreview || !allowsVideoShortcut(e, false, reviewFile ? wrapperRef.current : null)) return;
      e.preventDefault();
      if (e.deltaY > 0) stepFrames(1); else if (e.deltaY < 0) stepFrames(-1);
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [active, stepFrames, videoSrc, capturing, cutBusy, shiftPreview, reviewFile]);

  // ── Timeline trim 拖拽 ──
  useEffect(() => {
    if (!active) return;
    // rAF 合并:mousemove 只记录最新位置,每个动画帧最多 seek 一次,避免 prefetch 频繁 supersede
    let pendingFrame: number | null = null;
    let pendingSide: 'left' | 'right' | 'seek' | null = null;
    let rafId = 0;
    let scrubModeActive = false; // 首次 mousemove 时才切到缩略图 scrub 模式(单击不触发)
    let wasPlayingBeforeDrag = false;
    const flush = () => {
      rafId = 0;
      if (pendingFrame === null) return;
      const f = pendingFrame;
      const side = pendingSide;
      pendingFrame = null;
      pendingSide = null;
      if (side === 'left' || side === 'right') setRangeSet('manual');
      if (side === 'left') setTrimStart(f);
      else if (side === 'right') setTrimEnd(f);
      // playhead/tooltip 走 DOM 直改避免 React re-render (trim 拖动本身要 re-render, 这里也无害)
      const ph = playheadRef.current;
      const tip = playheadTooltipRef.current;
      if (ph && totalFrames > 0) {
        const effEnd = trimEnd || totalFrames;
        const clampedFrame = Math.max(trimStart, Math.min(f, effEnd));
        const percent = clampedFrame / totalFrames * 100;
        ph.style.left = `${percent}%`;
        ph.style.setProperty('--time-label-shift', `${-percent}%`);
      }
      if (tip && videoFps > 0) {
        // 不能用 textContent —— 会把 React 跟踪的 text node 替换掉,之后 React 的 setState 更新写到 detached node,DOM 卡死
        const text = `${formatTime(frameTime(f))} (${f})`;
        if (tip.firstChild) tip.firstChild.nodeValue = text;
        else tip.textContent = text;
      }

      if (side === 'seek' && IS_MOBILE) {
        // 移动端 seek 拖动: <video> 硬件路径 (iOS Safari 硬件 H264 解码 + 合成, 丝滑)
        currentFrameRef.current = f;
        const v = videoRef.current;
        if (v && videoFps > 0) v.currentTime = timeline?.midpoint(f) ?? (f + 0.5) / videoFps;
      } else {
        // 桌面 seek 拖动 / 任意 trim 拖动: 走原 WebCodecs+canvas 路径 (桌面端帧精确)
        // seek 拖动传 domOnly=true 跳过 setCurrentFrame, trim 拖动正常 setCurrentFrame
        seekToFrameRough(f, side === 'seek');
      }
    };
    const onMove = (e: PointerEvent) => {
      const d = trimDragRef.current;
      const track = trimTrackRef.current;
      if (!d || !track || totalFrames <= 0) return;
      e.preventDefault();
      // 首次 mousemove — 进入缩略图 scrub 模式
      if (!scrubModeActive) {
        setFramePlaying(false);
        scrubModeActive = true;
        // 拖动时必须暂停 video, 否则 RVFC 回调持续把 currentFrame 设为 video.currentTime,
        // 与拖动位置打架; 同时记住"拖动前在播放"状态以便 mouseup 后恢复
        const v = videoRef.current;
        if (v && !v.paused) {
          wasPlayingBeforeDrag = true;
          v.pause();
          setIsPlaying(false);
        }
        // 移动端 seek 拖动: 保持 <video> 可见, 浏览器硬件解码/合成接管(iOS Safari 丝滑, 类原生相册)
        // 桌面端 seek 拖动 / trim 拖动: 切 canvas 覆盖走 WebCodecs 缓存路径(桌面端 CPU/GPU 富余, 这条路更精确)
        if (d.side === 'seek' && IS_MOBILE) {
          setUseCanvasDisplay(false);
        } else {
          beginDragOverlay();
        }
      }
      const rect = track.getBoundingClientRect();
      const dx = e.clientX - d.startX;
      const frameDelta = Math.round((dx / rect.width) * totalFrames);
      if (d.side === 'left') {
        pendingFrame = Math.max(0, Math.min(d.startVal + frameDelta, (trimEnd || totalFrames) - 1));
        pendingSide = 'left';
      } else if (d.side === 'right') {
        pendingFrame = Math.max(trimStart + 1, Math.min(d.startVal + frameDelta, totalFrames));
        pendingSide = 'right';
      } else {
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const effEnd = trimEnd || totalFrames;
        pendingFrame = Math.max(trimStart, Math.min(Math.round(frac * totalFrames), effEnd));
        pendingSide = 'seek';
      }
      if (!rafId) rafId = requestAnimationFrame(flush);
      isDraggingRef.current = true;
    };
    const onUp = () => {
      if (!trimDragRef.current) return;
      trimDragRef.current = null;
      isDraggingRef.current = false;
      dragPrefetchCenterRef.current = null;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      // 只在真正 drag 过 (scrubModeActive) 才需要补一次精确 seek
      // 单击的情况 mousedown 已经精确 seek,不用再做
      if (scrubModeActive) {
        const finalFrame = pendingFrame ?? currentFrameRef.current;
        seekToFrame(finalFrame);
        // 拖动前在播放 → 恢复播放 (YouTube 风格)
        if (wasPlayingBeforeDrag) {
          const v = videoRef.current;
          if (v) {
            v.muted = playbackMuted;
            cancelPreview.current?.();
            // 关键: video.currentTime 是异步的, 若在 seek 未完成时切到 video 显示,
            // 浏览器会出现短暂黑屏. 等 seeked 触发后再切, canvas 期间继续显示已画的帧
            const resume = () => startPlayback(v);
            if (v.seeking) {
              pendingDragPlayback.current?.abort();
              const playback = new AbortController();
              pendingDragPlayback.current = playback;
              v.addEventListener('seeked', resume, { once: true, signal: playback.signal });
            } else {
              resume();
            }
          }
        }
      }
      wasPlayingBeforeDrag = false;
      pendingFrame = null;
      pendingSide = null;
      scrubModeActive = false;
    };
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [timeline, active, totalFrames, trimStart, trimEnd, videoFps, seekToFrame, seekToFrameRough, beginDragOverlay, playbackMuted, startPlayback]);

  // ── Export logic ──
  const handleExport = useCallback(async () => {
    if (!videoFile || !videoSrc || exporting || clipExport.current) return;
    const controller = new AbortController();
    clipExport.current = controller;
    setExporting(true);
    setExportProgress(0);

    const baseName = videoFile.name.replace(/\.[^.]+$/, '');

    try {
      const range = trimmed && videoFps > 0 ? selectedRange() : undefined;
      if (sourceCrop || !isIdentityVideoTransform(imageTransform)) {
        if (!videoRef.current?.videoWidth) throw new Error(t('frameCount.error.webcodecsNotReady'));
        if (endFrame <= trimStart) throw new Error(t('frameCount.error.noFramesInRange'));
        showToast(t('frameCount.toast.exportingGpu'));
        const result = await encodeCrop(videoFile, range, sourceCrop, imageTransform, setExportProgress, controller.signal);
        controller.signal.throwIfAborted();
        downloadBlob(`${baseName}_crop.mp4`, result);
      } else {
        await exportVideoClip(videoFile, range, setExportProgress, controller.signal);
      }
      showToast(t('frameCount.toast.exportComplete'));
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error('Export failed:', err);
      showToast(t('frameCount.toast.exportFailed', { msg: userErrorMessage(err, { zh: '请稍后重试', en: 'Please try again' }) }));
    } finally {
      clipExport.current = undefined;
      setExporting(false);
      setExportProgress(0);
    }
  }, [videoFile, videoSrc, exporting, trimStart, endFrame, trimmed, selectedRange, videoFps, sourceCrop, imageTransform, showToast, t]);

  const exportCurrentFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!videoFile || !video) return;
    const canvas = useCanvasDisplay ? canvasRef.current : null;
    if (!canvas?.width && !video.videoWidth) {
      showToast(t('frameCount.toast.videoNotReady'));
      return;
    }
    try {
      if (!await exportVideoFrame(videoFile.name, currentFrame, canvas, video, sourceCrop, imageTransform)) {
        showToast(t('frameCount.toast.encodePngFailed'));
      }
    } catch (error) {
      showToast(t('frameCount.toast.frameCaptureFailed', { msg: userErrorMessage(error, { zh: '请稍后重试', en: 'Please try again' }) }));
    }
  }, [videoFile, useCanvasDisplay, currentFrame, sourceCrop, imageTransform, showToast, t]);

  // 总帧数 + 首帧到达信号 (用于隐藏 loading overlay + gate WebCodecs ingestion).
  // state 已在文件顶部声明 (gate useFrameBuffer 用), 这里只挂 videoSrc 变更时的兜底重置.
  // loadFile 已经同步调了 setVideoFirstFrameReady(false), 这个 effect 是防御性的 (其他路径改 src).
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onPlay = () => { if (!firstFramePlay.current) setIsPlaying(true); };
    const onPause = () => setIsPlaying(false);
    const syncVideoAspect = () => {
      if (video.videoWidth && video.videoHeight) setVideoAspect(video.videoWidth / video.videoHeight);
    };
    // 强制 iOS 解出并渲染首帧 (修主画面纯黑 + useFrameBuffer 永远被闸住):
    // iOS Safari 把 preload=auto 当 metadata-only — 加载完元数据后 networkState 转 IDLE,
    // readyState 卡在 1, 既不解码首帧也不触发 loadeddata (→ videoFirstFrameReady 永远 false)。
    // seek 到 0.001 在 IDLE 下不会让它重新取数据; 必须用 muted+playsInline 的 play()→pause()
    // 逼它 load+decode+render 第 0 帧。桌面 readyState 早已 >=2, 直接放行不会真 play。
    const forceFirstFrame = () => {
      syncVideoAspect();
      if (videoFps > 0 && isFinite(video.duration)) setTotalFrames(timeline?.count ?? Math.round(video.duration * videoFps));
      if (video.readyState >= 2) { setVideoFirstFrameReady(true); return; }
      if (!video.paused) return;
      const p = video.play();
      if (p && typeof p.then === 'function') {
        firstFramePlay.current = p;
        p.then(() => {
          if (firstFramePlay.current !== p) return;
          firstFramePlay.current = null;
          video.pause();
        }).catch(() => {
          if (firstFramePlay.current !== p) return;
          firstFramePlay.current = null;
          try { if (video.currentTime === 0) video.currentTime = 0.001; } catch { /* ignore */ }
        });
      }
    };
    const onFirstFrame = () => setVideoFirstFrameReady(true);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('loadedmetadata', forceFirstFrame);
    video.addEventListener('loadeddata', onFirstFrame);
    video.addEventListener('resize', syncVideoAspect);
    // effect 可能在 video 事件之后才挂 (Next hydration 晚于 <video> 加载, 错过 loadedmetadata):
    // 已有 metadata 就立即补触发强制解码, 已有首帧数据就直接放行。
    if (video.readyState >= 1) forceFirstFrame();
    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('loadedmetadata', forceFirstFrame);
      video.removeEventListener('loadeddata', onFirstFrame);
      video.removeEventListener('resize', syncVideoAspect);
    };
  }, [timeline, videoSrc, videoFps, frameBufferReady, prefetch]);

  // 后台热身预取:暂停状态下,debounce 500ms 后解码当前帧后方的帧,
  // 这样按 A 倒退时第一帧立即命中缓存,避免首次延迟
  useEffect(() => {
    if (!active || !frameBufferReady || isPlaying || holdDirection.current || isDraggingRef.current) return;
    if (currentFrame <= 0) return;
    const warmupRange = Math.min(120, Math.max(60, Math.round(videoFps)));
    const t = setTimeout(() => {
      if (holdDirection.current || isDraggingRef.current) return;
      prefetch(currentFrame, warmupRange, 'backward');
    }, 500);
    return () => clearTimeout(t);
  }, [timeline, active, currentFrame, frameBufferReady, isPlaying, videoFps, prefetch]);

  // ── Marks 计算 ──

  const marksWithDiffs = activeSolve.marks.map((m, i, arr) => {
    const prev = i > 0 ? arr[i - 1] : null;
    const diffFrames = prev ? m.frame - prev.frame : null;
    const diffTime = prev && videoFps > 0 ? frameTime(m.frame) - frameTime(prev.frame) : null;
    return { ...m, diffFrames, diffTime };
  });

  const totalMarkFrames = activeSolve.marks.length >= 2
    ? activeSolve.marks[activeSolve.marks.length - 1].frame - activeSolve.marks[0].frame
    : 0;
  const totalMarkTime = totalMarkFrames > 0
    ? frameTime(activeSolve.marks[activeSolve.marks.length - 1].frame) - frameTime(activeSolve.marks[0].frame) : 0;

  function toggleSelection(tool: 'crop' | 'exclude') {
    if (cropMode && wheelCrop) setManualCrop(wheelCrop);
    setWheelCrop(undefined);
    if (selectionTool === tool) return setSelectionTool(null);
    setFramePlaying(false);
    videoRef.current?.pause();
    if (tool === 'crop') viewport.reset();
    setSelectionTool(tool);
  }

  function reconstruct() {
    if (!canReconstruct || !videoFile || (review && reviewFile !== videoFile)) return;
    const openingFrame = useCanvasDisplay && canvasRef.current?.width ? canvasRef.current : videoRef.current;
    onReconstruct({
      file: videoFile,
      ...(review && !review.manual && openingFrame ? { openingFrame } : {}),
      range: review && trimmed && rangeSet === 'auto'
        ? { ...selectedRange(), autoTrimmed: true } : selectedRange(),
      crop: sourceCrop,
      ...(exclusions.length ? { exclusions } : {}),
      transform: imageTransform,
    });
  }

  const cutTime = (frame: number) => frame === totalFrames && timeline ? timeline.lastEnd : frameTime(frame);
  function seekPaused(frame: number) {
    if (cutting && cuts.selection) edit({ type: 'select' });
    pendingDragPlayback.current?.abort();
    setFramePlaying(false);
    videoRef.current?.pause();
    seekToFrame(frame);
  }

  function trimToFrame(side: 'left' | 'right', frame: number) {
    if (review) setRangeSet('manual');
    const next = side === 'left' ? Math.min(frame, endFrame - 1) : Math.max(frame, trimStart + 1);
    if (side === 'left') setTrimStart(next);
    else setTrimEnd(next);
    if (review) seekPaused(side === 'right' ? next - 1 : next);
    else seekToFrame(next);
  }

  const trimProps = {
    total: totalFrames, start: trimStart, end: endFrame, onTrim: trimToFrame,
    onTrimDragChange: review ? setTrimming : undefined,
    labels: {
      start: tr({ zh: '片段起点', en: 'Trim start' }),
      end: tr({ zh: '片段终点', en: 'Trim end' }),
      seek: tr({ zh: '视频进度', en: 'Video position' }),
    },
  };
  const canToggleStrip = !!review && !review.inlineTimeline;
  const stripVisible = canToggleStrip && showReviewStrip;
  const stripLabel = showReviewStrip
    ? tr({ zh: '收起缩略图', en: 'Collapse thumbnails' })
    : tr({ zh: '展开缩略图', en: 'Expand thumbnails' });
  const thumbnails = !active ? null : timelineThumbs.length > 0
    ? timelineThumbs.map(({ bitmap }, i) => <ThumbnailCanvas key={i} bitmap={bitmap} />)
    : videoSrc && <VideoSourceFilmstrip source={videoSrc} count={timelineThumbCount} />;
  const filmstrip = <div className="fc-seek-filmstrip">
    {/* Mark 三角标,贴在时间轴上方,单击跳到对应帧 */}
    {totalFrames > 0 && activeSolve.marks.length > 0 && (
      <div className="fc-mark-tri-row">
        {activeSolve.marks.map((m, i) => {
          const pct = (m.frame / totalFrames) * 100;
          return (
            <button
              key={i}
              type="button"
              className={`fc-mark-tri ${selectedMarkIdx === i ? 'selected' : ''}`}
              style={{ left: `${pct}%` }}
              onClick={() => jumpToMark(activeSolveIdx, i)}
              title={t('frameCount.marks.triTip', { i, frame: m.frame })}
            >▼</button>
          );
        })}
      </div>
    )}

    <VideoTrimTimeline {...trimProps}
      position={currentFrame} timeLabel={videoFps > 0 ? `${formatTime(frameTime(currentFrame))} (${currentFrame})` : ''}
      trackRef={trimTrackRef} playheadRef={playheadRef} tooltipRef={playheadTooltipRef}
      onSeek={review ? frame => seekPaused(Math.min(lastFrame, frame)) : seekToFrame}
      onDragStart={review ? undefined : drag => { trimDragRef.current = drag; }}
      thumbnails={thumbnails}>
      {/* Mark indicators */}
      {activeSolve.marks.map((m, i) => {
        if (totalFrames <= 0) return null;
        const pct = (m.frame / totalFrames) * 100;
        return (
          <div key={i} className="fc-marker fc-marker-mark" style={{ left: `${pct}%` }} title={t('frameCount.marks.markerTip', { i, frame: m.frame })} />
        );
      })}

      {/* Solve bands: 每个 solve 在其首尾 mark 之间画一条带,点击切换;
          active solve 显示各 mark 的序号,其他 solve 显示名字 */}
      {totalFrames > 0 && solves.map((s, si) => {
        if (s.marks.length < 1) return null;
        const firstFrame = s.marks[0].frame;
        const lastFrame = s.marks[s.marks.length - 1].frame;
        const span = Math.max(1, lastFrame - firstFrame);
        const leftPct = (firstFrame / totalFrames) * 100;
        const widthPct = Math.max(0.4, (span / totalFrames) * 100);
        const isActive = si === activeSolveIdx;
        return (
          <div
            key={si}
            className={`fc-solve-band ${isActive ? 'active' : ''}`}
            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
            onPointerDown={(e) => { e.stopPropagation(); if (!isActive) { setActiveSolveIdx(si); setSelectedMarkIdx(null); } }}
            title={t('frameCount.solves.bandTip', { name: s.name, count: s.marks.length })}
          >
            {isActive ? (
              s.marks.map((m, mi) => {
                const rel = span > 0 ? ((m.frame - firstFrame) / span) * 100 : 0;
                return (
                  <span key={mi} className="fc-solve-band-mark" style={{ left: `${rel}%` }}>{mi}</span>
                );
              })
            ) : (
              <span className="fc-solve-band-label">{s.name}</span>
            )}
          </div>
        );
      })}
    </VideoTrimTimeline>
  </div>;

  const reviewBar = reviewTarget ? (
    <ReviewCapture label={reviewTarget.label} solve={activeSolve} fps={videoFps}
      method={startFrameMethod} total={totalFrames} busy={capturing} setBusy={setCapturing}
      ready={!!videoFile && videoFile === readyFile && !cropMode && !mediaFailed && !playing}
      getCrop={() => visibleFrameCrop(videoRef.current, sourceCrop, imageTransform)}
      seek={async (frame, index, crop) => {
        const video = videoRef.current;
        if (!video || !video.paused) throw new Error('Pause first');
        setSelectedMarkIdx(index);
        seekToFrame(frame);
        const until = performance.now() + 8000;
        while (performance.now() < until) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
          if (!video.isConnected || currentFrameRef.current !== frame || !video.paused) throw new Error('Frame changed');
          if (frameBufferReady) {
            const bitmap = getFrame(frame);
            if (!bitmap) continue;
            // Repaint the exact indexed frame even if a previous scrub left a preview on top.
            const canvas = canvasRef.current;
            if (!canvas) throw new Error('Missing frame surface');
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
            setUseCanvasDisplay(true);
            return encodeVideoFrame(canvas, crop, imageTransform, encodeReviewImage);
          }
          if (!video.seeking && video.readyState >= 2 && video.videoWidth > 0
            && (timeline?.frameAt(video.currentTime) ?? Math.floor(video.currentTime * videoFps)) === frame) {
            setUseCanvasDisplay(false);
            return encodeVideoFrame(video, crop, imageTransform, encodeReviewImage);
          }
        }
        throw new Error('Frame not ready');
      }} />
  ) : null;

  return (
    <div
      className="fc-workspace"
      data-review-source={review ? '' : undefined}
      hidden={!active}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={capturing ? e => e.preventDefault() : handleDrop}
    >
      {/* ── 主体：视频 + 右侧面板 ── */}
      {reviewBar && (reviewBarSlot && active ? createPortal(reviewBar, reviewBarSlot) : reviewBar)}
      <div className="fc-main" data-cutting={cutting} inert={capturing}>
        {/* 左侧：视频区域 */}
        <div className="fc-video-col">
          {/* 视频和工具栏已覆盖面板，避免播放时逐帧合成整块背景滤镜。 */}
          <div data-site-surface={videoSrc ? undefined : 'panel'} className={`fc-panel fc-video-zone ${dragging ? 'dragging' : ''}`}>
            {/* 顶部工具栏：总是显示; 视频相关按钮在无视频时 disabled */}
            <div className="fc-video-toolbar">
              {/* Row 1: filename + info (仅有视频时) */}
              {videoSrc && (
                <div className="fc-toolbar-row1">
                  <span className="fc-video-label" role="status">
                    {cropMode && order ? tr({ zh: '点选魔方或拖动选框', en: 'Tap a cube or drag to crop' }) : videoName}
                  </span>
                  {videoFile && (
                    <VideoInfoButton
                      info={{
                        videoFile,
                        videoFps,
                        codec: fbDecoderConfig?.codec ?? null,
                        width: fbDecoderConfig?.codedWidth ?? videoRef.current?.videoWidth ?? 0,
                        height: fbDecoderConfig?.codedHeight ?? videoRef.current?.videoHeight ?? 0,
                        durationSec: videoFps > 0 && totalFrames > 0 ? frameTime(totalFrames) : (videoRef.current?.duration ?? 0),
                        sampleCount: timeline?.sampleCount ?? (fbSampleCount || null),
                        timeline,
                        audio: audioInfo,
                        vfr: vfrInfo,
                      }}
                    />
                  )}
                </div>
              )}

              {/* Row 2: 图像变换 + New/Folder/Export + Shortcuts (New/Folder/Shortcuts 即便没视频也可用) */}
              <div className="fc-toolbar-row2">
                {!cutting && <VideoImageTools transform={imageTransform} onTransform={setImageTransform} disabled={!videoSrc}
                  cropping={cropMode} onCrop={() => toggleSelection('crop')} onResetCrop={(cropMode || order > 0) && sourceCrop ? () => {
                    setManualCrop(null);
                    viewport.reset();
                    setSelectionTool(null);
                  } : undefined} />}
                {review && !review.manual && videoSrc && !mediaFailed && <ExclusionTools
                  selecting={selectionTool === 'exclude'} count={exclusions.length}
                  onToggle={() => toggleSelection('exclude')}
                  onUndo={() => setExclusions(previous => previous.slice(0, -1))}
                  onClear={() => setExclusions([])} />}

                <button className="fc-change-video fc-new-btn" onClick={openVideo} title={t('frameCount.toolbar.newVideo')} aria-label={t('frameCount.toolbar.newVideo')}>
                  <CirclePlus size={18} />
                </button>
                {!cutting && <><div className="fc-export-wrap" ref={exportMenuRef}>
                <button
                  className="fc-export-btn"
                  onClick={() => exporting ? undefined : setShowExportMenu(v => !v)}
                  disabled={exporting || !videoSrc}
                  title={t('frameCount.toolbar.export')}
                >
                  <IconExport />
                  {exporting ? `${exportProgress}%` : ''}
                  {!exporting && <ChevronDown size={14} className="fc-export-caret" aria-hidden="true" />}
                </button>
                {showExportMenu && !exporting && (
                  <div className="fc-export-menu" data-site-surface="popover" data-af-glass-optics="frosted">
                    <button
                      className="fc-export-menu-item"
                      onClick={() => { setShowExportMenu(false); handleExport(); }}
                    >
                      {t('frameCount.exportMenu.video')}
                    </button>
                    <button
                      className="fc-export-menu-item"
                      onClick={() => { setShowExportMenu(false); exportCurrentFrame(); }}
                    >
                      {t('frameCount.exportMenu.frame')}
                    </button>
                  </div>
                )}
              </div>
                <button className="fc-shortcuts-btn" onClick={() => setShowShortcuts(true)} title={t('frameCount.toolbar.shortcuts')} aria-label={t('frameCount.toolbar.shortcuts')}>
                  <IconKeyboard />
                </button></>}
              </div>
            </div>
            {videoSrc ? (
              <div className="fc-video-surface"
                data-trimmed={reviewTrimmed || undefined}
                style={{
                  '--fc-video-aspect': videoAspect,
                  '--fc-in': reviewTrimmed ? `${100 * trimStart / totalFrames}%` : undefined,
                  '--fc-out': reviewTrimmed ? `${100 * endFrame / totalFrames}%` : undefined,
                } as React.CSSProperties}
                {...playbackVisibility.surfaceEvents}>
                {/* 视频 wrapper — 紧贴视频尺寸，crop overlay / zoom / pan 都在这里 */}
                <div
                  ref={wrapperRef}
                  className={`fc-video-wrapper${selectionTool ? '' : viewport.zoomed ? ' fc-panning' : ' fc-pannable'}`}
                  style={viewport.style}
                  {...viewport.interaction}
                  onPointerDown={event => {
                    videoPress.current = !selectionTool && event.isPrimary && event.button === 0
                      ? { x: event.clientX, y: event.clientY } : null;
                  }}
                  onPointerMove={event => {
                    const start = videoPress.current;
                    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) videoPress.current = null;
                  }}
                  onPointerCancel={() => { videoPress.current = null; }}
                  onClick={event => {
                    const press = videoPress.current;
                    videoPress.current = null;
                    if (press && !(event.target as Element).closest('button, a, input')) togglePlay();
                  }}
                >
                  <div className="fc-video-media">
                    <video
                      ref={videoRef}
                      src={videoSrc}
                      onError={event => setMediaFailed(!!event.currentTarget.error)}
                      onLoadedMetadata={event => {
                        event.currentTarget.volume = volume;
                        if (playbackRate !== 'frame') event.currentTarget.playbackRate = playbackRate;
                      }}
                      onEnded={event => {
                        // 后台播放或最后一个视频帧回调缺失时，仍把游标落到最后一帧。
                        if (!event.currentTarget.ended || sourceEnd < 0) return;
                        setIsPlaying(false);
                        if (reviewTrimmed && lastFrame < sourceEnd) {
                          seekToFrame(lastFrame);
                          return;
                        }
                        currentFrameRef.current = sourceEnd;
                        setCurrentFrame(sourceEnd);
                      }}
                      preload="auto"
                      playsInline
                      muted
                      {...inlineReviewVideoProps}
                      style={{
                        ...getVideoStyle(),
                        ...(useCanvasDisplay ? { visibility: 'hidden' as const } : {}),
                      }}
                    />

                    {/* WebCodecs 帧缓冲 canvas — 后退时覆盖 video */}
                    <canvas
                      ref={canvasRef}
                      className={`fc-canvas-overlay${useCanvasDisplay ? ' active' : ''}`}
                      style={getVideoStyle()}
                    />

                    {/* 大视频文件读取进度 — 画面已出则隐藏, 避免遮挡 */}
                    {loadProgress && !mediaFailed && !videoFirstFrameReady && (
                      <LoadingProgressOverlay bytes={loadProgress.bytes} total={loadProgress.total} />
                    )}

                    {/* Decoder 彻底失败时的友好提示 (HEVC 4:2:2 等浏览器不支持的 profile) */}
                    {mediaFailed && videoFile && (
                      <DecodeErrorCard
                        videoFile={videoFile}
                        codec={fbDecoderConfig?.codec ?? null}
                        onCopy={copyToClipboard}
                      />
                    )}

                    {review && !cropMode && (selectionTool === 'exclude' || exclusions.length > 0) &&
                      <ExclusionOverlay areas={exclusions} selecting={selectionTool === 'exclude'} crop={sourceCrop}
                        transform={imageTransform} style={getVideoStyle()} onCancel={() => setSelectionTool(null)}
                        onAdd={area => {
                          setExclusions(previous => [...previous, area]);
                          setSelectionTool(null);
                        }} />}
                    {cropMode && <VideoCropSelection onCancel={() => setSelectionTool(null)}
                      selection={order ? wheelCrop ?? sourceCrop : undefined} onAdjust={setWheelCrop}
                      onPick={order ? (x, y) => {
                        setManualCrop(pick(x, y, videoAspect ?? 1));
                        setSelectionTool(null);
                      } : undefined}
                      onSelect={({ top, left, bottom, right }) => {
                        setManualCrop({ x: left, y: top, width: right - left, height: bottom - top });
                        setSelectionTool(null);
                      }} />}
                  </div>
                </div>
                {preparationLabel && !selectionTool && (
                  <div className="fc-preparation" data-site-surface="popover">
                    <LoadingIndicator>{preparationLabel}</LoadingIndicator>
                  </div>
                )}
                {!selectionTool && !mediaFailed && <VideoPlaybackControls key={videoSrc + cutting} filmstrip={cutting || stripVisible ? undefined : filmstrip}
                  trimHandles={range && !exporting && videoFile === reviewFile && <VideoTrimTimeline {...trimProps} rail
                    times={{ start: timecode(range.start), end: timecode(range.end) }} />}
                  seekMarkers={cutting ? <CutStrip segments={segments} total={totalFrames} current={currentCut}
                    frame={currentFrame} selection={cuts.selection} edit={edit} time={cutTime} seek={seekPaused}
                    disabled={cutBusy || readyFile !== videoFile}>
                    {timelineThumbs.length ? <div className="video-source-filmstrip">{thumbnails}</div> : thumbnails}
                  </CutStrip> : totalFrames > 0 && solves.some(solve => solve.marks.length > 0) &&
                    <SolveSeekMarkers solves={visibleSolves} active={activeSolveIdx} selected={selectedMarkIdx}
                      lastFrame={sourceEnd} onJump={jumpToMark} onShift={shiftSolve} shiftOffset={shiftPreview?.offset ?? null} />}
                  renderSeekPreview={frame => {
                    if (videoFps <= 0) return null;
                    const start = frameTime(frame);
                    const cached = getFrame(frame);
                    return <FrameSeekPreview src={videoSrc} seconds={timeline?.midpoint(frame) ?? start + 0.5 / videoFps}
                      thumbnail={cached ?? getKeyFrameThumb(frame)} exact={!!cached}
                      label={formatTime(start)} videoStyle={getVideoStyle()} />;
                  }}
                  visibility={playbackVisibility} playing={playing} replay={replay} keepVisible={cutting || !playing}
                  position={currentFrame} total={Math.max(0, sourceEnd)} step={1}
                  currentTime={cutting ? formatTime(frameTime(currentFrame)).replace(/:(\d{3})$/, '.$1') : videoFps > 0 ? formatPlaybackTime(frameTime(playbackTimeFrame)) : ''}
                  durationTime={videoFps > 0 ? formatPlaybackTime(frameTime(totalFrames)) : ''}
                  afterPlay={<div className="fc-volume" data-label={volumeLabel}>
                    <button type="button" className="lesson-video-button lesson-video-icon"
                      disabled={frameMode} aria-label={playbackMuted ? tr({ zh: '取消静音', en: 'Unmute' }) : tr({ zh: '静音', en: 'Mute' })}
                      onClick={event => {
                        changeVolume(playbackMuted ? volume : 0);
                        if (event.detail > 0) event.currentTarget.blur();
                      }}>
                      {playbackMuted ? <VolumeX aria-hidden /> : volume < 0.5 ? <Volume1 aria-hidden /> : <Volume2 aria-hidden />}
                    </button>
                    <input className="lesson-video-range" type="range" disabled={frameMode} aria-label={volumeLabel}
                      min={0} max={1} step={0.01} value={audibleVolume}
                      style={{ '--volume': `${audibleVolume * 100}%` } as React.CSSProperties}
                      onChange={event => changeVolume(event.currentTarget.valueAsNumber)} />
                  </div>}
                  afterTime={canToggleStrip && <button type="button" className="lesson-video-button lesson-video-icon"
                    title={stripLabel} aria-label={stripLabel} aria-expanded={showReviewStrip}
                    onClick={() => setShowReviewStrip(visible => !visible)}>
                    <Film aria-hidden />
                  </button>}
                  onPlay={togglePlay} onSeek={cutting || reviewTrimmed ? seekPaused : seekToFrame}
                  actions={<>
                    <VideoFrameStepButtons onStep={stepFrames} active={active} showShortcuts
                      atStart={currentFrame <= trimStart} atEnd={currentFrame >= lastFrame} />
                    <span className="fc-speed"
                      onPointerDown={() => { speedOpenedByPointer.current = true; }}
                      onKeyDown={() => { speedOpenedByPointer.current = false; }}
                      onBlur={() => { speedOpenedByPointer.current = false; }}
                      onChange={event => {
                        // 鼠标选完后释放焦点，恢复数帧快捷键。键盘操作保留焦点提示。
                        if (speedOpenedByPointer.current && event.target instanceof HTMLSelectElement) {
                          event.target.blur();
                        }
                      }}>
                      <span aria-hidden>{frameMode ? tr({ zh: '逐帧', en: '1 fps' }) : `${playbackRate}×`}</span>
                      <PlaybackSpeedSelect label={tr({ zh: '播放倍速', en: 'Playback speed' })}
                        value={playbackRate} options={PLAYBACK_RATES} onChange={changeRate}
                        formatOption={rate => rate === 'frame'
                          ? tr({ zh: '逐帧（每秒 1 帧）', en: 'Frame by frame (1 fps)' })
                          : `${rate}×`} />
                    </span>
                  </>} />}
              </div>
            ) : review ? (
              <div className="fc-drop-hint" role="status">{tr({ zh: '读取视频', en: 'Reading video' })}</div>
            ) : (
              <button type="button" className={`fc-drop-hint fc-drop-upload-btn ${dragging ? 'dragging' : ''}`}
                onClick={openVideo} aria-label={t('frameCount.video.uploadAria')}>
                <IconUpload />
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="video/*" className="fc-file-input fc-page-input" onChange={handleFileSelect} />
          </div>

          {active && stripVisible && videoSrc && !mediaFailed && !cropMode && filmstrip}
          {!review && !cutting && !reviewTarget && canReconstruct && <div data-site-surface="panel" className="fc-panel fc-controls-wrap">
            <button type="button" className="btn-secondary fc-reconstruct-btn" onClick={reconstruct}>
              {tr({ zh: '复盘此区间', en: 'Reconstruct this range' })}<ArrowRight size={16} aria-hidden />
            </button>
          </div>}
        </div>

        {review ? active && review.sidebar({
          disabled: !canReconstruct || videoFile !== reviewFile || !!scanDuration || locating || !!selectionTool || mediaFailed || exporting,
          trimmed,
          resetRange: () => { setRangeSet('manual'); setTrimStart(0); setTrimEnd(0); },
          onBegin: reconstruct,
        }) : cutting ? <CutPanel key={videoSrc} file={readyFile === videoFile ? videoFile : null}
          segments={segments} current={currentCut} history={cuts} edit={edit}
          frame={currentFrame} total={totalFrames} seek={seekPaused}
          time={cutTime} onBusy={setCutBusy}
          folder={exportFolder} notify={showToast}
          folderName={cutFolder?.name ?? (saveTarget?.file === videoFile ? saveTarget.dir.name : undefined)} /> : <div className="fc-solve-col">
            {/* Solve 选择器 */}
            <div data-site-surface="panel" className="fc-panel fc-solve-header">
              <button className="fc-solve-btn" title={t('frameCount.solves.add')} onClick={addSolve}>+</button>
              <button className="fc-solve-btn" title={t('frameCount.solves.remove')} onClick={removeSolve}>−</button>
              <select
                className="fc-solve-select fc-page-select"
                value={activeSolveIdx}
                onChange={(e) => { setActiveSolveIdx(parseInt(e.target.value)); setSelectedMarkIdx(null); }}
                // 移动端 Chrome 的表单/自动填充解析器会在 hydration 前往表单控件注入 __gcruniqueid 属性,
                // 造成 React 属性 hydration 不匹配 (iOS Safari 不注入故无此问题)。属性无害,抑制告警即可。
                suppressHydrationWarning
              >
                {solves.map((s, i) => <option key={i} value={i}>{s.name}</option>)}
              </select>
              <div className="fc-input-unit-wrap">
                <input
                  className="fc-tab-input fc-toolbar-time fc-page-input"
                  type="number" step="0.01" min={0} placeholder={t('frameCount.solves.timePlaceholder')}
                  inputMode="decimal"
                  suppressHydrationWarning /* 同上:移动端 Chrome 注入 __gcruniqueid 致 hydration 不匹配 */
                  style={{ width: `${solveTime.length > 0 ? solveTime.length + 1 : 9}ch` }}
                  value={solveTime}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSolveTime(v);
                    if (/^\d+\.\d{2}$/.test(v)) {
                      e.target.blur();
                    }
                  }}
                />
                {solveTime && <span className="fc-input-suffix">s</span>}
              </div>
            </div>

            {!reviewTarget && videoFile && (saveTarget?.file !== videoFile || saveStatus === 'error') && (
              <div className="fc-save-status" role="status">
                {saveTarget?.file === videoFile
                  ? tr({ zh: '标记保存失败。请重新选择视频所在文件夹以重试。', en: 'Saving failed. Choose the video folder again to retry.' })
                  : tr({ zh: '尚未保存标记：首次需授权视频所在文件夹，之后自动生成和更新 .splits.txt。', en: 'Marks not saved: allow access to the video folder once to create and update .splits.txt automatically.' })}
                <button type="button" className="fc-tab-btn" onClick={() => { void chooseVideoDirectory(videoFile); }}>
                  {tr({ zh: '选择视频所在文件夹', en: 'Choose video folder' })}
                </button>
              </div>
            )}

            {/* Marks 列表 */}
            <div data-site-surface="panel" className="fc-panel fc-marks-panel">
              {/* Mark 操作按钮 */}
              <div className="fc-mark-actions">
                <button className="fc-action-btn" onClick={addMark} disabled={!videoSrc || frameMarked}>{t('frameCount.marks.add')}</button>
                <button className="fc-action-btn" onClick={() => selectedMarkIdx !== null && removeMark(selectedMarkIdx)} disabled={selectedMarkIdx === null}>{t('frameCount.marks.remove')}</button>
                <button className="fc-action-btn" title={t('frameCount.marks.updateTip')} onClick={updateMark} disabled={selectedMarkIdx === null || frameMarked}>{t('frameCount.marks.update')}</button>
              </div>
              <div className="fc-marks-list">
                {marksWithDiffs.length === 0 && (
                  <div className="fc-marks-empty">
                    <div className="fc-marks-empty-heading">{t('frameCount.empty.heading')}</div>
                    <ol className="fc-marks-empty-steps">
                      <li>{t('frameCount.empty.step1')}</li>
                      <li>{t('frameCount.empty.step2')}</li>
                      <li>{t('frameCount.empty.step3Prefix')} <kbd>M</kbd> {t('frameCount.empty.step3Suffix', { add: t('frameCount.marks.add') })}</li>
                    </ol>
                  </div>
                )}
                {marksWithDiffs.map((m, i) => (
                  <div key={i}>
                    <div
                      className={`fc-mark-row ${selectedMarkIdx === i ? 'selected' : ''}`}
                      onClick={() => jumpToMark(activeSolveIdx, i)}
                    >
                      <span className="fc-mark-idx">{i}:</span>
                      <span className="fc-mark-time">{formatTime(frameTime(m.frame))}</span>
                      <span className="fc-mark-frame">({m.frame})</span>
                      {m.diffFrames !== null && (
                        <span className="fc-mark-diff">{m.diffFrames}f ({m.diffTime!.toFixed(3)}s)</span>
                      )}
                    </div>
                  </div>
                ))}
                {activeSolve.marks.length >= 2 && (
                  <div className="fc-mark-total">
                    <span className="fc-mark-idx">{t('frameCount.marks.total')}</span>
                    <span className="fc-mark-diff">{totalMarkFrames}f ({totalMarkTime.toFixed(3)}s)</span>
                  </div>
                )}
                {activeSolve.marks.length >= 2 && (
                  <div className="fc-solve-shift">
                    <span>{tr({ zh: '整把平移', en: 'Move solve' })}</span>
                    {([-1, 1] as const).map(direction => {
                      const left = direction === -1;
                      const label = t(left ? 'frameCount.shortcutsModal.action.shiftSolveLeft' : 'frameCount.shortcutsModal.action.shiftSolveRight');
                      return <button key={direction} type="button" className="fc-solve-shift-action" aria-label={label}
                        aria-keyshortcuts={left ? 'Shift+ArrowLeft' : 'Shift+ArrowRight'}
                        title={`${label} (Shift + ${left ? '←' : '→'})`}
                        disabled={!!shiftPreview || direction < shiftBounds.min || direction > shiftBounds.max}
                        onClick={event => {
                          if (event.detail > 0) event.currentTarget.blur();
                          shiftSolve(activeSolveIdx, direction);
                        }}>
                        {left && <ArrowLeft size={14} aria-hidden />}
                        {tr({ zh: '1 帧', en: '1 frame' })}
                        {!left && <ArrowRight size={14} aria-hidden />}
                      </button>;
                    })}
                  </div>
                )}
                {startFramePreview && (
                  <div className="fc-start-suggest">
                    <div className="fc-method-toggle">
                      <span className="fc-method-toggle-label">{t('frameCount.start.label')}</span>
                      <LiquidGlassChips
                        ariaLabel={t('frameCount.start.method')}
                        items={[
                          { value: 'fps', label: <>FPS <span className="fc-method-wca-badge">WCA</span></>, title: t('frameCount.start.fpsTip') },
                          { value: 'timestamp', label: 'Timestamp', title: t('frameCount.start.timestampTip') },
                        ] as const}
                        value={startFrameMethod}
                        onChange={method => {
                          setStartFrameMethod(method);
                          const frame = method === 'fps' ? startFramePreview.byFps : startFramePreview.byTs;
                          if (frame != null) seekToFrame(frame);
                        }}
                      />
                    </div>
                    {startFrameMethod === 'fps' && (
                      <button
                        type="button"
                        className="fc-suggest-row active"
                        onClick={() => seekToFrame(startFramePreview.byFps)}
                        title={t('frameCount.start.jumpFps', { frame: startFramePreview.byFps })}
                      >
                        <span className="fc-suggest-formula">
                          frames = ⌈({startFramePreview.truncatedTime.toFixed(2)} + 0.009)×{videoFps.toFixed(2)}⌉ = <b>{startFramePreview.framesBack}f</b>
                        </span>
                        <span className="fc-suggest-formula-sub">
                          start = {startFramePreview.endFrame} − {startFramePreview.framesBack}f = <b>{startFramePreview.byFps}f</b>
                        </span>
                      </button>
                    )}
                    {startFrameMethod === 'timestamp' && (
                      <button
                        type="button"
                        className={`fc-suggest-row active ${startFramePreview.byTs === null ? 'disabled' : ''}`}
                        onClick={() => startFramePreview.byTs !== null && seekToFrame(startFramePreview.byTs)}
                        disabled={startFramePreview.byTs === null}
                        title={startFramePreview.byTs === null
                          ? t('frameCount.start.samplesNotReady')
                          : t('frameCount.start.jumpTs', { frame: startFramePreview.byTs })}
                      >
                        {startFramePreview.endSampleTs !== null && startFramePreview.targetTs !== null ? (
                          <>
                            <span className="fc-suggest-formula">
                              {tr({ zh: '目标', en: 'Target' })} = {startFramePreview.endSampleTs.toFixed(3)} − ({startFramePreview.truncatedTime.toFixed(2)} + 0.009) = <b>{startFramePreview.targetTs.toFixed(3)}s</b>
                            </span>
                            <span className="fc-suggest-formula-sub">
                              {tr({ zh: '起表帧', en: 'Start frame' })} <b>{startFramePreview.byTs ?? '—'}</b>
                              {startFramePreview.byTsSampleTs !== null && (
                                <> ({startFramePreview.byTsSampleTs.toFixed(3)}s)</>
                              )}
                            </span>
                          </>
                        ) : (
                          <span className="fc-suggest-formula-sub">{t('frameCount.start.samplesNotReadyShort')}</span>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>}
      </div>

      {/* Toast */}
      {toast && <div className="fc-toast" role="status" data-site-surface="popover">{toast}</div>}

      {/* 快捷键弹窗 */}
      {showShortcuts && (
        <ShortcutsDialog playbackOnly={!!review} onClose={() => setShowShortcuts(false)} />
      )}

      <FrameCountDiag
        enabled={fcDiag}
        state={{
          videoFile,
          loadProgress,
          videoFirstFrameReady,
          parseFailed,
          frameBufferReady,
          samplesCount: fbSampleCount,
          decoderDead,
          keyThumbCount: keyFrameThumbs.length,
          videoFps,
          totalFrames,
          isMobile: IS_MOBILE,
        }}
      />
    </div>
  );
}
