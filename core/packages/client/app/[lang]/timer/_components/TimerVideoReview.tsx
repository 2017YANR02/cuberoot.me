'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ReviewExitConfirmation, ReviewSourceAction, ReviewSourceChooser, useReviewScramblePreference, type ReviewResult } from '@cuberoot/timer-ui/video/review';
import type { RecordingWindow, ReviewCubeComparison } from '@cuberoot/timer-ui/video/review-cube';
import type { VideoSolveAnalysisProps } from '../../video-recon/VideoSolveAnalysis';
import { Film, Timer } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import SettingsDialog from '@/components/SettingsDialog';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { requestVideoCamera } from '@/lib/video-recon/engine/camera-source';
import type { TimerReconstructionResult } from '@/lib/video-recon/engine/cube-timer';
import './timer-video-review.css';

function LoadingWorkspace() {
  const t = useT();
  return <section className="video-recon-page timer-camera-loading" data-viewfinder="">
    <LoadingIndicator>{t('正在载入视频工具', 'Loading video tools')}</LoadingIndicator>
  </section>;
}

const Workspace = dynamic(() => import('../../video-recon/VideoReconClient').then(module => module.VideoReconWorkspace),
  { ssr: false, loading: LoadingWorkspace });

interface Props {
  reviewEvent?: '333' | '333oh';
  cubeComparison?: ReviewCubeComparison;
  onComparisonWindow?: (window?: RecordingWindow) => void;
  onReviewComplete?: (review: ReviewResult, id: string, start: number) => void;
  shareHost?: VideoSolveAnalysisProps['shareHost'];
  scramble: string;
  onTimedCapture?: (deviceId?: string) => void;
  onSimulateCamera?: () => void;
  onBusyChange?: (busy: boolean) => void;
  onSourceOpen?: () => void;
  onViewfinderChange?: (active: boolean) => void;
}

export function TimerVideoReview({ reviewEvent = '333', scramble, cubeComparison, onComparisonWindow, onReviewComplete, shareHost, onTimedCapture, onSimulateCamera, onBusyChange, onSourceOpen, onViewfinderChange }: Props) {
  const t = useT();
  const [source, setSource] = useState<{ mode: 'record' | 'detector'; scramble: string; availableScramble?: string; file?: File; recorded?: { live?: TimerReconstructionResult } }>({ mode: 'record', scramble: scramble.trim() });
  const [busy, setBusy] = useState(false);
  const [useTimerScramble, setUseTimerScramble] = useReviewScramblePreference();
  const selectedOpening = useRef({ scramble: '', availableScramble: '' });
  const reviewRegion = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const needsCamera = useRef(true);
  const takeCamera = useCallback(() => {
    if (!needsCamera.current) return;
    needsCamera.current = false;
    return requestVideoCamera(undefined, true);
  }, []);
  useEffect(() => { onSourceOpen?.(); }, [onSourceOpen]);
  const mode = source?.mode;
  useEffect(() => {
    if (mode) reviewRegion.current?.focus({ preventScroll: true });
  }, [mode]);
  const reportBusy = useCallback((value: boolean) => {
    setBusy(value);
    onBusyChange?.(value);
  }, [onBusyChange]);
  const reviewTake = useCallback((file: File, opening: string, live?: TimerReconstructionResult) => {
    setSource({ mode: 'detector', scramble: opening, file, recorded: { live } });
  }, []);
  const openFile = (file: File, selection: typeof selectedOpening.current) => {
    onSourceOpen?.();
    setSource({ mode: 'detector', ...selection, file });
  };
  const recordButton = <ReviewSourceAction kind="record" t={t} busy={busy} onClick={() => {
    needsCamera.current = true;
    onSourceOpen?.();
    setSource({ mode: 'record', scramble: scramble.trim() });
  }} />;
  const availableScramble = (source.availableScramble ?? source.scramble).trim();
  const fileSelection = { scramble: useTimerScramble ? availableScramble : '', availableScramble };
  const chooseVideoButton = <ReviewSourceAction kind={mode === 'record' ? 'replace-recording' : 'library'} t={t} busy={busy} onClick={() => {
    selectedOpening.current = fileSelection;
    input.current?.click();
  }} />;
  const captureOptions = <div className="review-capture-options"><ReviewSourceChooser t={t} scramble={source?.scramble ?? scramble} enabled={useTimerScramble} onChange={setUseTimerScramble}>
      {chooseVideoButton}
      {onTimedCapture && <button type="button" className="btn-secondary timer-video-source-action timer-sync-action"
        disabled={busy} onClick={() => onTimedCapture()}>
        <Timer size={18} aria-hidden /><span>{t('同步计时', 'Sync with timer')}</span>
      </button>}
      {onSimulateCamera && <button type="button" className="btn-secondary timer-video-source-action"
        disabled={busy} onClick={onSimulateCamera}>
        <Film size={18} aria-hidden /><span>{t('模拟', 'Use video as camera')}</span>
      </button>}
      {cubeComparison && <span className="review-cube-device" role="status">{t('智能魔方已连接', 'Smart cube connected')}&ensp;{cubeComparison.capture.device.name}</span>}
    </ReviewSourceChooser></div>;
  return <div className="timer-video-review" data-source={mode} ref={reviewRegion} tabIndex={mode && -1}
    role={mode && 'region'} aria-label={mode && (mode === 'record' ? t('录制', 'Record') : t('视频复盘', 'Video reconstruction'))}>
    <input type="file" ref={input} hidden accept="video/*,.mp4,.mov,.webm" onChange={event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (file) openFile(file, selectedOpening.current);
    }} />
    {source && <Workspace mode={source.mode} reviewEvent={reviewEvent} onTimerBusyChange={reportBusy}
        timerSource={{ cubeComparison, comparisonScramble: scramble, onComparisonWindow, onReviewComplete, shareHost, scramble: source.mode === 'record' && !useTimerScramble ? '' : source.scramble, captureOptions: source.mode === 'record' ? captureOptions : undefined, availableScramble: source.availableScramble, file: source.file, recorded: source.recorded, takeCamera, onSelectFile: file => openFile(file, fileSelection), onReviewFile: reviewTake, onTimedCapture: useTimerScramble ? onTimedCapture : undefined, onViewfinderChange,
          switchSourceAction: source.mode === 'record' ? undefined : recordButton }} />}
  </div>;
}

export default function TimerVideoReviewDialog({ onClose, ...props }: Props & { onClose: () => void }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  return <SettingsDialog heading glassOptics="frosted" label={t('视频复盘', 'Video reconstruction')} panelClassName="timer-video-dialog timer-video-glass af-glass-surface"
    dismissDisabled={busy} onClose={onClose} renderCloseButton={(close, closing) => <ClearButton variant="standalone"
      ariaLabel={t('关闭', 'Close')} disabled={closing} onClick={() => { if (busy) setConfirmExit(true); else close(); }} />}>
    {close => <>
      {busy && confirmExit && <ReviewExitConfirmation t={t} onContinue={() => setConfirmExit(false)} onDiscard={close} />}
      <TimerVideoReview {...props} onBusyChange={setBusy} />
    </>}
  </SettingsDialog>;
}
