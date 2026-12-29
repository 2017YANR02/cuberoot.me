import MoreToggle from '@/components/MoreToggle';
import { useEffect, useId, useState } from 'react';
import { requestVideoCamera } from '@/lib/video-recon/engine/camera-source';
import { Camera, CircleX, Download, RefreshCw, Square, Video } from '@app-foundation/icons/lucide';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { downloadBlob } from '@/lib/scramble-dist/download';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

export function CameraSelector({ stream, workspace, disabled, viewfinder = false, onSystemCamera, changeLens = action => action() }: {
  stream: MediaStream;
  changeLens?(change: () => Promise<void>): Promise<void>;
  onSystemCamera?: () => void;
  viewfinder?: boolean;
  workspace: VideoWorkspace;
  disabled: boolean;
}) {
  const t = useT();
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const devices = navigator.mediaDevices;
    if (!devices?.enumerateDevices) return;
    let active = true;
    const refresh = async () => {
      try {
        const inputs = await devices.enumerateDevices();
        if (active) setCameras(inputs.filter(input => input.kind === 'videoinput' && input.deviceId));
      } catch { if (active) setCameras([]); }
    };
    void refresh();
    devices.addEventListener?.('devicechange', refresh);
    return () => {
      active = false;
      devices.removeEventListener?.('devicechange', refresh);
    };
  }, [stream]);
  if (!onSystemCamera && cameras.length < 2) return null;
  const current = stream.getVideoTracks()[0];
  const id = current?.getSettings().deviceId ?? cameras.find(camera => camera.label === current?.label)?.deviceId;
  function selectCamera(deviceId: string) {
    // Some phones can only open one camera at a time.
    void changeLens(async () => {
      workspace.stopSource();
      await workspace.camera(requestVideoCamera(deviceId, workspace.getSnapshot?.()?.activeTab === 'record'));
    });
  }
  const label = t('切换摄像头', 'Switch camera');
  if (viewfinder && !onSystemCamera && cameras.length === 2 && id) {
    return <button type="button" className="camera-flip" aria-label={label} title={label} disabled={disabled}
      onClick={() => selectCamera(cameras.find(camera => camera.deviceId !== id)!.deviceId)}>
      <RefreshCw size={22} aria-hidden />
    </button>;
  }
  return <label className={viewfinder ? 'camera-flip' : 'video-recon-camera-select'}>
    {viewfinder ? <RefreshCw size={22} aria-hidden /> : t('摄像头', 'Camera')}
    <select className="video-recon-camera-choice" aria-label={viewfinder ? label : undefined} value={id ?? ''}
      disabled={disabled} onChange={event => event.currentTarget.value === "system-camera" ? onSystemCamera?.() : selectCamera(event.currentTarget.value)}>
      {!id && <option value="">{t('当前摄像头', 'Current camera')}</option>}
      {cameras.map((camera, index) => <option key={camera.deviceId} value={camera.deviceId}>
        {camera.label || t(`摄像头 ${index + 1}`, `Camera ${index + 1}`)}
      </option>)}
      {onSystemCamera && <option value="system-camera">{t('打开系统相机', 'Open system camera')}</option>}
    </select>
  </label>;
}

export function CameraDisconnectButton({ disabled, onDisconnect, textOnly = false }: {
  disabled: boolean;
  onDisconnect: () => void;
  textOnly?: boolean;
}) {
  const t = useT();
  const label = textOnly ? t('关闭摄像头', 'Close camera') : t('断开摄像头', 'Disconnect camera');
  return <button type="button" className="playback-bar-btn video-recon-camera-disconnect"
    data-text-only={textOnly || undefined} aria-label={label} disabled={disabled} onClick={onDisconnect}>
    {textOnly ? t('关闭', 'Close') : <CircleX size={18} aria-hidden />}
  </button>;
}

function waitForShutter(button: HTMLButtonElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  return new Promise<void>(resolve => {
    const finish = () => {
      window.clearTimeout(timeout);
      button.removeEventListener('transitionend', ended);
      resolve();
    };
    const ended = (event: TransitionEvent) => {
      if (event.target === button && event.pseudoElement === '::before') finish();
    };
    // Hidden or interrupted controls may never dispatch transitionend.
    const timeout = window.setTimeout(finish, 300);
    button.addEventListener('transitionend', ended);
  });
}

export function CameraRecordingAction({ connected, view, workspace, viewfinder = false, changingQuality = false, onRecord, nativeRecording, modelLoadingLabel }: {
  onRecord?: () => void;
  nativeRecording?: boolean;
  modelLoadingLabel?: string;
  changingQuality?: boolean;
  connected: boolean;
  viewfinder?: boolean;
  view: ReturnType<VideoWorkspace['getSnapshot']> | null;
  workspace?: VideoWorkspace;
}) {
  const t = useT();
  const phase = view?.cameraRecordingPhase;
  const working = !!view?.timerBusy || !!view?.recordingReview;
  const statusId = useId();
  const waiting = !connected || (!nativeRecording && !view?.timerReady);
  const waitLabel = !connected && viewfinder ? t('正在连接摄像头', 'Connecting to camera')
    : waiting && view && !view.mediaError && !view.poseError && view.status !== 'error'
      ? modelLoadingLabel ?? t('正在等待相机首帧', 'Waiting for the first camera frame')
      : undefined;
  return <div className="video-recon-actions">
    {view?.recordingReview
      ? <button type="button" className="btn-secondary" onClick={workspace?.cancelRecordingReview}>
          {t('取消补读', 'Cancel reread')}
        </button>
      : phase === 'recording'
      ? <button type="button" className="btn-primary" data-shutter="stop" title={t('停止录制', 'Stop recording')} onClick={event => workspace?.finishCameraRecording(viewfinder ? waitForShutter(event.currentTarget) : undefined)}>
          <Square size={16} aria-hidden />{t('停止录制', 'Stop recording')}
        </button>
      : phase === 'finalizing' && viewfinder
      ? <button type="button" className="btn-primary" data-shutter="saving" disabled aria-busy="true"
          aria-label={t('正在保存录像', 'Saving recording')}>{t('正在保存录像', 'Saving recording')}</button>
      : phase === 'finalizing'
      ? <LoadingIndicator>{t('生成复盘...', 'Generating reconstruction...')}</LoadingIndicator>
      : connected || viewfinder
      ? <>
          <button type="button" className="btn-primary" data-shutter="start" title={t('开始录制', 'Start recording')}
            disabled={waiting || working || changingQuality} aria-busy={waitLabel ? true : undefined}
            aria-describedby={waitLabel ? statusId : undefined} onClick={onRecord ?? (() => workspace?.recordCamera())}>
            <Video size={16} aria-hidden />{t('开始录制', 'Start recording')}
          </button>
          {waitLabel && <span id={statusId} className="camera-start-status"><LoadingIndicator>{waitLabel}</LoadingIndicator></span>}
        </>
      : <button type="button" className="btn-primary" disabled={!workspace || view?.cameraConnecting || working}
          onClick={() => void workspace?.camera()}>
          <Camera size={16} aria-hidden />{view?.cameraConnecting ? t('正在连接…', 'Connecting…') : t('连接摄像头', 'Connect camera')}
        </button>}
    {!viewfinder && connected && workspace && <CameraDisconnectButton disabled={working} onDisconnect={workspace.stopSource} />}
  </div>;
}

export function CameraRecordingClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, []);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return <time className="camera-clock" dateTime={`PT${seconds}S`}>{parts.map(value => String(value).padStart(2, '0')).join(':')}</time>;
}

type CameraRecordingPhase = 'idle' | 'recording' | 'finalizing' | 'complete' | 'error';

interface CameraRecordingControlsProps {
  phase: CameraRecordingPhase;
  fileOnly?: boolean;
  scramble: string;
  onScrambleChange?: (value: string) => void;
  recordedFile?: File;
  searchError?: string;
  inferenceFailure?: 'no_solved_end' | 'no_supported_opening';
  recognizedMoves?: number;
  trackedFrames?: number;
  review?: 'opening' | 'ready' | 'range' | 'running';
  onReview: () => void;
  onEditRecordedFile?: () => void;
  onSaveReviewLog?: () => void;
  preparingReviewLog?: boolean;
}

export function SaveRecordingButton({ file }: { file: File }) {
  const t = useT();
  async function save() {
    const share = { files: [file] };
    if (navigator.canShare?.(share)) {
      try { await navigator.share(share); return; }
      catch (error) { if (error instanceof Error && error.name === 'AbortError') return; }
    }
    downloadBlob(file.name, file);
  }
  return <button type="button" className="btn-secondary" onClick={save}>
    <Download size={16} aria-hidden />{t('保存原视频', 'Save original video')}
  </button>;
}

export function CameraRecordingControls({
  phase, fileOnly, scramble, onScrambleChange, recordedFile, searchError, inferenceFailure,
  recognizedMoves, trackedFrames, review, onReview, onEditRecordedFile, onSaveReviewLog, preparingReviewLog,
}: CameraRecordingControlsProps) {
  const t = useT();
  const recording = phase === 'recording';
  const finalizing = phase === 'finalizing';
  const busy = recording || finalizing || !!review;
  const latestStatus = recording && fileOnly ? t('正在录制，停录后复盘', 'Recording for review after you stop') : recording ? scramble.trim()
    ? t('正在录制并识别动作', 'Recording and recognizing moves')
    : t('正在录制并跟踪魔方', 'Recording and tracking the cube')
    : phase === 'complete' ? t('复盘已完成', 'Reconstruction complete')
    : undefined;

  return <section className={onScrambleChange ? 'video-recon-panel video-recon-timer-panel' : 'video-recon-timer-panel'}
    data-site-surface={onScrambleChange ? 'panel' : undefined}>
    {onScrambleChange && <label className="video-recon-inline-label">
      {t('打乱（选填）', 'Scramble (optional)')}
      <input type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={busy}
        value={scramble} onChange={event => onScrambleChange(event.currentTarget.value)} />
    </label>}
    {!busy && !recordedFile && <p className="video-recon-muted">
      {t('开录后拍清打乱状态，停录前拍清还原状态。', 'Show the scrambled cube after starting, and the solved cube before stopping.')}
    </p>}
    {recordedFile && <div className="video-recon-actions">
      {!busy && phase === 'error' && <button type="button" className="btn-secondary" onClick={onReview}>
        {t('从录像重新复盘', 'Retry from recording')}
      </button>}
      <SaveRecordingButton file={recordedFile} />
      {!busy && onEditRecordedFile && <button type="button" className="btn-secondary" onClick={onEditRecordedFile}>
        {t('调整区间和打乱', 'Edit range and scramble')}
      </button>}
      {!busy && onSaveReviewLog && <button type="button" className="btn-secondary" disabled={preparingReviewLog} onClick={onSaveReviewLog}>
        <Download size={16} aria-hidden />{preparingReviewLog ? t('核对解法中…', 'Checking the solution…') : t('保存复盘日志', 'Save reconstruction log')}
      </button>}
    </div>}
    {review && <p role="status" className="video-recon-muted">{review === 'range'
      ? t('请选择这次还原的区间，再逐帧复盘。', 'Select the solve range to reconstruct it frame by frame.')
      : t('实时识别未完成，正在逐帧补读原录像。', 'Live tracking was incomplete. Reading the recording frame by frame.')}</p>}
    {!review && latestStatus && <p role="status" className="video-recon-muted">{latestStatus}</p>}
    {recording && (scramble.trim()
      ? recognizedMoves !== undefined && <p>{t(`已识别 ${recognizedMoves} 步`, `Moves recognized: ${recognizedMoves}`)}</p>
      : trackedFrames !== undefined && <p>{t(`已跟踪 ${trackedFrames} 帧`, `Frames tracked: ${trackedFrames}`)}</p>)}
    {!review && (searchError || phase === 'error') && <div className="video-recon-muted" role="alert">
      <p>{inferenceFailure === 'no_solved_end'
        ? t('录制结尾需要清晰的还原画面。', 'The recording needs a clear view of the solved cube at the end.')
        : inferenceFailure === 'no_supported_opening'
          ? t('无法从画面确认起始状态和完整动作。', 'The opening state and full move sequence could not be verified from the video.')
          : t('实时复盘未完成。', 'Live reconstruction did not finish.')}</p>
      {searchError && <details><MoreToggle as="summary">{t('技术详情', 'Technical details')}</MoreToggle>{searchError}</details>}
    </div>}
  </section>;
}
