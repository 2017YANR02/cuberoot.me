'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ReviewExitConfirmation, ReviewSourceAction, ReviewSourceChooser, useReviewScramblePreference } from '@cuberoot/timer-ui/video/review';
import { Film, Timer } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import SettingsDialog from '@/components/SettingsDialog';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { closeVideoCamera, requestVideoCamera } from '@/lib/video-recon/engine/camera-source';
import type { TimerReconstructionResult } from '@/lib/video-recon/engine/cube-timer';
import './timer-video-review.css';

function LoadingWorkspace() {
  const t = useT();
  return <LoadingIndicator>{t('正在载入视频工具', 'Loading video tools')}</LoadingIndicator>;
}

const Workspace = dynamic(() => import('../../video-recon/VideoReconClient').then(module => module.VideoReconWorkspace),
  { ssr: false, loading: LoadingWorkspace });

interface Props {
  scramble: string;
  onTimedCapture?: (deviceId?: string) => void;
  onSimulateCamera?: () => void;
  onBusyChange?: (busy: boolean) => void;
  onSourceOpen?: () => void;
  onViewfinderChange?: (active: boolean) => void;
}

export function TimerVideoReview({ scramble, onTimedCapture, onSimulateCamera, onBusyChange, onSourceOpen, onViewfinderChange }: Props) {
  const t = useT();
  const [source, setSource] = useState<{ mode: 'record' | 'detector'; scramble: string; availableScramble?: string; file?: File; recorded?: { live?: TimerReconstructionResult }; inferScramble?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [useTimerScramble, setUseTimerScramble] = useReviewScramblePreference();
  const opening = useTimerScramble ? scramble.trim() : '';
  const selectedOpening = useRef({ scramble: '', availableScramble: '' });
  const reviewRegion = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<Promise<MediaStream> | undefined>(undefined);
  const takeCamera = useCallback(() => {
    const request = pending.current;
    pending.current = undefined;
    return request;
  }, []);
  const releasePending = useCallback(() => {
    void takeCamera()?.then(closeVideoCamera, () => {});
  }, [takeCamera]);
  useEffect(() => releasePending, [releasePending]);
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
    releasePending();
    onSourceOpen?.();
    setSource({ mode: 'detector', ...selection, file });
  };
  const recordButton = <ReviewSourceAction kind="record" t={t} busy={busy} onClick={() => {
    releasePending();
    pending.current = requestVideoCamera(undefined, true);
    // Keep the permission request attached while the workspace is loading.
    void pending.current.catch(() => {});
    onSourceOpen?.();
    setSource({ mode: 'record', scramble: opening, inferScramble: !opening });
  }} />;
  const chooseVideoButton = <ReviewSourceAction kind={mode === 'record' ? 'replace-recording' : 'library'} t={t} busy={busy} onClick={() => {
    selectedOpening.current = { scramble: opening, availableScramble: scramble.trim() };
    input.current?.click();
  }} />;
  return <div className="timer-video-review" data-source={mode} ref={reviewRegion} tabIndex={mode && -1}
    role={mode && 'region'} aria-label={mode && (mode === 'record' ? t('录制', 'Record') : t('视频复盘', 'Video reconstruction'))}>
    {!source && <ReviewSourceChooser t={t} scramble={scramble} enabled={useTimerScramble} onChange={setUseTimerScramble}>
      {recordButton}{chooseVideoButton}
      {onTimedCapture && <button type="button" className="btn-secondary timer-video-source-action timer-sync-action"
        disabled={busy} onClick={() => onTimedCapture()}>
        <Timer size={18} aria-hidden /><span>{t('同步计时', 'Sync with timer')}</span>
      </button>}
      {onSimulateCamera && <button type="button" className="btn-secondary timer-video-source-action"
        disabled={busy} onClick={onSimulateCamera}>
        <Film size={18} aria-hidden /><span>{t('模拟', 'Simulate camera with a video')}</span>
      </button>}
    </ReviewSourceChooser>}
    <input type="file" ref={input} hidden accept="video/*,.mp4,.mov,.webm" onChange={event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (file) openFile(file, selectedOpening.current);
    }} />
    {source && <Workspace mode={source.mode} onTimerBusyChange={reportBusy}
        timerSource={{ scramble: source.scramble, availableScramble: source.availableScramble, file: source.file, recorded: source.recorded, takeCamera, onSelectFile: file => openFile(file, { scramble: opening, availableScramble: scramble.trim() }), onReviewFile: reviewTake, onTimedCapture: source.inferScramble ? undefined : onTimedCapture, onViewfinderChange,
          switchSourceAction: source.mode === 'record' ? chooseVideoButton : recordButton }} />}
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
