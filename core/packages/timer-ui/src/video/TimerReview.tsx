'use client';
import { ChevronLeft, ChevronRight, FolderOpen, Images, Video } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import BoolToggle from '../BoolToggle';
import { Tooltip } from '../Tooltip';
import { VideoTrimTimeline } from './VideoTrimTimeline';
import { timecode } from './solve-range';
import './review-setup.css';
import './timer-video-review.css';

export { ReviewDiagnosticExport, ReviewFailurePanel, reviewFailureMessage, type ReviewFailureReport, type OpeningRejection } from './ReviewFailurePanel';

export type ReviewTranslate = (zh: string, en: string) => string;
export function ReviewSourceAction({ kind, busy, onClick, t }: {
  kind: 'record' | 'library' | 'replace-recording'; busy: boolean; onClick(): void; t: ReviewTranslate;
}) {
  const Icon = kind === 'record' ? Video : kind === 'library' ? FolderOpen : Images;
  return <button type="button" className="btn-secondary timer-video-source-action" disabled={busy} onClick={onClick}>
    <Icon size={kind === 'replace-recording' ? 22 : 18} aria-hidden /><span>{kind === 'record' ? t('录制', 'Record') : t('选视频', 'Choose video')}</span>
  </button>;
}
const scramblePreferenceKey = 'timer.videoReview.useCurrentScramble';

export function useReviewScramblePreference() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    try { setEnabled(localStorage.getItem(scramblePreferenceKey) === '1'); }
    catch { /* Storage may be unavailable in an embedded browser. */ }
  }, []);
  function remember(value: boolean) {
    setEnabled(value);
    try { localStorage.setItem(scramblePreferenceKey, value ? '1' : '0'); }
    catch { /* The current review can still use the selection. */ }
  }
  return [enabled, remember] as const;
}

export function ReviewSourceChooser({ scramble, enabled, onChange, children, t }: {
  scramble: string; enabled: boolean; onChange(value: boolean): void; children: ReactNode; t: ReviewTranslate;
}) {
  return <>
    <BoolToggle className="timer-video-scramble-toggle" label={t('当前打乱', 'Current scramble')}
      disabled={!scramble.trim()} value={enabled && !!scramble.trim()} onChange={onChange} />
    <div className="timer-video-source-actions">{children}</div>
  </>;
}
export function ReviewExitConfirmation({ onContinue, onDiscard, t }: {
  onContinue(): void; onDiscard(): void; t: ReviewTranslate;
}) {
  return <div className="timer-video-confirm-exit" role="alert">
    <p>{t('退出会丢弃正在进行的录制或复盘。', 'Leaving will discard the recording or reconstruction in progress.')}</p>
    <div className="timer-video-source-actions">
      <button type="button" className="btn-secondary timer-video-source-action" autoFocus onClick={onContinue}>{t('继续', 'Continue')}</button>
      <button type="button" className="btn-secondary timer-video-source-action" onClick={onDiscard}>{t('丢弃并退出', 'Discard and leave')}</button>
    </div>
  </div>;
}
export function ReviewStartButton({ onBegin, disabled, t, className = '' }: {
  onBegin: () => void; disabled?: boolean; t: ReviewTranslate; className?: string;
}) {
  return <button type="button" className={`btn-primary video-recon-start ${className}`} onClick={onBegin} disabled={disabled}>
    {t('开始复盘', 'Reconstruct')}
  </button>;
}

export function SolveRange({ view, workspace, onBegin, startButtonClassName, showScramble = true, timerScramble, t }: {
  view: { solveStart: number; solveEnd: number; duration: number; thumbnails: readonly string[];
    position: number; sourceFps: number; initialScramble: string; cropLoading?: boolean; cropPreview?: unknown; status: string };
  workspace: { previewSelection(time: number): void; changeTrim(edge: 'start' | 'end', time: number): void;
    stepPreview(direction: -1 | 1): void; setScramble(scramble: string): void };
  t: ReviewTranslate;
  onBegin?: () => void;
  startButtonClassName?: string;
  showScramble?: boolean;
  timerScramble?: string;
}) {
  const { solveStart, solveEnd, duration, thumbnails, position, sourceFps } = view;
  const start = t('开始', 'Start');
  const end = t('结束', 'End');
  return <section className="video-recon-setup">
    <VideoTrimTimeline total={duration} start={solveStart} end={solveEnd} position={position}
      timeLabel={timecode(position)} step={1 / (sourceFps || 30)}
      labels={{ start, end, seek: t('视频进度', 'Video position') }}
      onSeek={workspace.previewSelection} onTrim={(side, timestamp) => workspace.changeTrim(side === 'left' ? 'start' : 'end', timestamp)}
      thumbnails={Array.from({ length: 10 }, (_, index) => (
        <div className="video-timeline-thumb" key={index}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Browser-generated object URLs. */}
          {thumbnails[index] && <img src={thumbnails[index]} alt="" draggable={false} />}
        </div>
      ))} />
    <div className="video-recon-actions">
      {([-1, 1] as const).map(direction => {
        const label = direction < 0 ? t('上一帧', 'Previous frame') : t('下一帧', 'Next frame');
        return <Tooltip key={direction} content={label}>{tip =>
          <button {...tip} type="button" className="btn-secondary" aria-label={label}
            disabled={view.cropLoading || !!view.cropPreview}
            onClick={() => workspace.stepPreview(direction)}>
            {direction < 0 ? <ChevronLeft size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
          </button>
        }</Tooltip>;
      })}
    </div>
    {timerScramble && <BoolToggle className="video-recon-scramble-toggle"
      label={t('使用计时器当前打乱', 'Use the current timer scramble')}
      value={view.initialScramble === timerScramble}
      onChange={enabled => workspace.setScramble(enabled ? timerScramble : '')} />}
    {showScramble && <label className="video-recon-field">{t('打乱（选填）', 'Scramble (optional)')}
      <input type="text" value={view.initialScramble} onChange={event => workspace.setScramble(event.currentTarget.value)}
        autoComplete="off" autoCapitalize="none" spellCheck={false} />
    </label>}
    {onBegin && <ReviewStartButton onBegin={onBegin} t={t} className={startButtonClassName}
      disabled={view.status !== 'ready' || view.cropLoading || !!view.cropPreview} />}
  </section>;
}

/** Keep the detector canvas mounted when the workspace enters its result layout. */
export function ReviewWorkspaceLayout({ results, className, hidden, children }: {
  results?: boolean; className?: string; hidden?: boolean; children: ReactNode;
}) {
  return <div hidden={hidden} className={results ? 'video-recon-columns video-recon-results' : className}>{children}</div>;
}

export function ReviewResultPanels({ movie, frameProgress, movieAspect, actions, children }: {
  movie: ReactNode; frameProgress?: ReactNode; movieAspect?: number; actions?: ReactNode; children: ReactNode;
}) {
  return <ReviewWorkspaceLayout results>
    <section className="video-recon-source-panel">
      <div className={frameProgress ? 'review-result-running' : undefined}
        style={frameProgress && movieAspect ? { '--video-frame-aspect': movieAspect } as CSSProperties : undefined}>
        <div className="review-result-movie">{movie}</div>
        {frameProgress}
      </div>
      {actions && <div className="video-recon-actions">{actions}</div>}
    </section>
    {children}
  </ReviewWorkspaceLayout>;
}

export interface ReviewCrop { x: number; y: number; width: number; height: number }
export interface ReviewMovie { poster?: string; stopAnchor?: { x: number; y: number }; recordingStartedAt?: number; source?: 'camera' | 'library'; useScramble?: boolean; id: string; url: string; duration: number; fps: number; width: number; height: number }
export interface ReviewResult {
  diagnostic?: import('./ReviewFailurePanel').ReviewFailureReport;
  cubeReplay?: import('./captured-cube-replay').CapturedCubeReplay;
  text: string;
  timeline: {offset: number; timestampMs: number}[];
  openingMs: number;
  notation?: {
    analysis: NonNullable<Awaited<ReturnType<typeof import('./solve-notation').formatObservedSolve>>>;
    observation: import('./solve-notation').VideoNotationObservation;
    options: {value: string; grip: import('./solve-notation').VideoGrip}[];
    inferred: boolean;
  };
  rawScramble?: string;
  rawMoves?: { m: string; ts: number }[];
  editorQuery?: string;
  captionHeader?: string;
  scramble: string;
  width?: number;
  height?: number;
  wireframes?: {timestamp: number; polygons: [number, number][][]}[];
  inspectionColors?: [number, string][];
  wasteBrackets?: [number, string][];
}
export type ReviewWireframe = NonNullable<ReviewResult['wireframes']>[number];
export interface ReviewPreview {
  frames: (ReviewWireframe & {width: number; height: number; pose?: import('./captured-cube-replay').MeasuredCubePose})[];
  complete: boolean;
}
export interface NativeReviewProcessing {
  exportDiagnostic?(text: string): Promise<void>;
  exportReplay?(session: string, id: string): Promise<void>;
  uploadMovie?(session: string, id: string, url: string, token: string): Promise<number>;
  prepare?(session: string): Promise<void>;
  pick(session: string, source: 'library' | 'camera', formats?: import('./recording-formats').RecordingPreset[], labels?: ReturnType<typeof import('./recording-formats').cameraFormatLabels>,
    selection?: { available: boolean; enabled: boolean; remember(enabled: boolean): void; onImporting?(importing: boolean): void }): Promise<ReviewMovie | undefined>;
  thumbnails(session: string, id: string): Promise<string[]>;
  reconstruct(options: {session: string; id: string; start: number; end: number; crop?: ReviewCrop; transform?: import('./VideoImageTools').VideoImageTransform; scramble: string; language: 'en' | 'zh'},
    onProgress: (fraction: number) => void, onPreview?: (batch?: ReviewPreview) => void): Promise<ReviewResult>;
  release(session: string, id?: string): Promise<void>;
}
