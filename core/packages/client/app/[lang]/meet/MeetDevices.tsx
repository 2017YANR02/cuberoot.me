'use client';

import { useEffect, useRef, useState } from 'react';
import { createLocalAudioTrack, createLocalVideoTrack, isBrowserSupported, TrackEvent, type LocalAudioTrack, type LocalVideoTrack } from 'livekit-client';
import { useTrackVolume } from '@livekit/components-react';
import { Mic, MicOff, Video, VideoOff, Volume2, VolumeX } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { clientEnvironmentLabel, detectClientEnvironment } from '@/lib/bluetooth/env';

export type VideoMode = 'motion' | 'detail' | 'economy' | 'maximum';

function defaultCameraMode(): VideoMode {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return connection?.saveData || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '') ? 'economy' : 'motion';
}

export type MeetingInputs = {
  audioEnabled: boolean; videoEnabled: boolean; audioDeviceId: string; videoDeviceId: string;
  cameraMode: VideoMode;
  screenMode: VideoMode;
  cameraMax?: { width: number; height: number; frameRate: number };
};

// These are preferences. The device may not support every maximum at the same time.
export function cameraMaximum(track?: MediaStreamTrack) {
  const caps = track?.getCapabilities?.();
  return {
    width: caps?.width?.max || 7680,
    height: caps?.height?.max || 4320,
    frameRate: caps?.frameRate?.max || 120,
  };
}

export function QualityPicker({ screen, value, onChange, disabled }: {
  screen?: boolean; value: VideoMode; onChange: (value: VideoMode) => void; disabled: boolean;
}) {
  const t = useT();
  const label = screen ? t('屏幕共享画质', 'Screen share quality') : t('摄像头发送画质', 'Outgoing camera quality');
  return <select className="meet-device-picker" aria-label={label} disabled={disabled}
    value={value} onChange={event => onChange(event.target.value as VideoMode)}>
    <option value="maximum">{screen ? t('设备最高，原始尺寸', 'Maximum, native size') : t('设备最高', 'Device maximum')}</option>
    <option value="motion">{t('流畅优先，最高 1080p 60 帧', 'Smooth, up to 1080p 60 fps')}</option>
    <option value="detail">{t('细节优先，最高 1440p 30 帧', 'Detail, up to 1440p 30 fps')}</option>
    <option value="economy">{screen ? t('节省流量，最高 720p 15 帧', 'Save data, up to 720p 15 fps')
      : t('节省流量，最高 720p 30 帧', 'Save data, up to 720p 30 fps')}</option>
  </select>;
}

export function QualityNote() {
  const t = useT();
  return <p className="meet-sub">{t('实际画质和帧率取决于设备、浏览器和可用带宽。', 'Actual quality and frame rate depend on your device, browser and available bandwidth.')}</p>;
}

export function deviceLabel() {
  const env = detectClientEnvironment();
  const label = tr(clientEnvironmentLabel(env));
  if (env.os !== 'ios') return label;
  const tablet = /iPad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return label.replace('iOS / iPadOS', tablet ? 'iPadOS' : 'iOS');
}

export function mediaError(error: unknown) {
  switch ((error as Error | undefined)?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return tr({ zh: '请在浏览器的网站设置中允许访问，再重试。', en: 'Allow access in your browser’s site settings and try again.' });
    case 'OverconstrainedError':
    case 'NotFoundError':
      return tr({ zh: '找不到设备，请检查连接后重试。', en: 'Device not found. Check the connection and try again.' });
    default:
      return tr({ zh: '设备不可用，请关闭其他占用设备的应用后重试。', en: 'Device unavailable. Close other apps using it and try again.' });
  }
}

// Enumerate only after user interaction. Calling getUserMedia just for device
// labels would activate capture even for someone who joined in listen-only mode.
export function DevicePicker({ kind, current, onChange, disabled }: {
  kind: MediaDeviceKind; current?: string; onChange: (id: string) => void; disabled?: boolean;
}) {
  const t = useT();
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media?.enumerateDevices) return;
    let version = 0;
    const refresh = async () => {
      const id = ++version;
      const list = await media.enumerateDevices().catch(() => []);
      if (id === version) setDevices(list.filter(d => d.kind === kind && d.deviceId));
    };
    void refresh();
    media.addEventListener?.('devicechange', refresh);
    return () => { version++; media.removeEventListener?.('devicechange', refresh); };
  }, [kind, current]);
  const label = kind === 'audioinput' ? t('麦克风', 'Microphone')
    : kind === 'videoinput' ? t('摄像头', 'Camera') : t('扬声器', 'Speaker');
  if (devices.length < 2 && !devices[0]?.label) return null;
  return <select className="meet-device-picker" aria-label={t(`选择${label}`, `Select ${label.toLowerCase()}`)}
    value={current ?? ''} disabled={disabled || devices.length < 2} onChange={e => onChange(e.target.value)}>
    {!devices.some(d => d.deviceId === current) && <option value="" disabled>{t('系统默认', 'System default')}</option>}
    {devices.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `${label} ${index + 1}`}</option>)}
  </select>;
}

type PreviewTrack = LocalAudioTrack | LocalVideoTrack;

// Each device has its own lifetime. A late grant after cancel must never leave
// the camera on, and a denied camera must not discard a working mic.
function usePreviewInput<T extends PreviewTrack>(create: () => Promise<T>) {
  const [track, setTrack] = useState<T>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const active = useRef<T | undefined>(undefined);
  const generation = useRef(0);
  function release() {
    generation.current++;
    const current = active.current;
    active.current = undefined;
    current?.stop();
  }
  useEffect(() => release, []);
  const toggle = async (enabled: boolean) => {
    release();
    setTrack(undefined);
    setError('');
    setSelected('');
    setPending(enabled);
    if (!enabled) return;
    const attempt = generation.current;
    try {
      const next = await create();
      if (attempt !== generation.current) { next.stop(); return; }
      active.current = next;
      setTrack(next);
      next.once(TrackEvent.Ended, () => {
        if (active.current !== next) return;
        release();
        setTrack(undefined);
        setPending(false);
        setError(mediaError({ name: 'NotFoundError' }));
      });
    } catch (cause) {
      if (attempt === generation.current) setError(mediaError(cause));
    } finally {
      if (attempt === generation.current) setPending(false);
    }
  };
  const switchDevice = async (id: string) => {
    if (!track || pending) return;
    setPending(true);
    setError('');
    try {
      if (!await track.setDeviceId({ exact: id })) throw new Error('Device unavailable');
      if (active.current === track) setSelected(id);
      else track.stop();
    } catch (cause) {
      if (active.current === track) setError(mediaError(cause));
    } finally {
      if (active.current === track) setPending(false);
    }
  };
  const deviceId = track?.mediaStreamTrack.getSettings().deviceId ?? (track ? selected : '');
  return { track, pending, toggle, error, deviceId, switchDevice };
}

function MicMeter({ track }: { track: LocalAudioTrack }) {
  const level = useTrackVolume(track, { fftSize: 64, smoothingTimeConstant: 0.65 });
  return <meter className="meet-meter" min={0} max={1} value={Math.min(level * 2, 1)}
    aria-label={tr({ zh: '麦克风音量', en: 'Microphone level' })} />;
}

function CameraPreview({ track, deviceId, switching }: { track: LocalVideoTrack; deviceId: string; switching: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = video.current!;
    track.attach(el);
    return () => { track.detach(el); };
  }, [track]);
  useEffect(() => {
    const el = video.current!;
    const canvas = frame.current!;
    if (switching && el.readyState >= 2 && el.videoWidth) {
      canvas.width = el.videoWidth;
      canvas.height = el.videoHeight;
      canvas.getContext('2d')?.drawImage(el, 0, 0);
      canvas.hidden = false;
    } else if (!switching) {
      const clear = () => { canvas.hidden = true; canvas.width = 0; };
      if (el.readyState >= 2) clear();
      else el.addEventListener('loadeddata', clear, { once: true });
      return () => el.removeEventListener('loadeddata', clear);
    }
  }, [deviceId, switching]);
  return <div className="meet-preview-video" data-mirror={track.mediaStreamTrack.getSettings().facingMode === 'user'}>
    <video ref={video} autoPlay muted playsInline />
    <canvas ref={frame} hidden aria-hidden="true" />
  </div>;
}

export function MeetPreJoin({ name, busy, error, speaker, onSpeaker, onJoin, onCancel }: {
  name: string; busy: boolean; error: string | null;
  speaker: boolean; onSpeaker: (on: boolean) => void;
  onJoin: (inputs: MeetingInputs) => void; onCancel: () => void;
}) {
  const t = useT();
  const mic = usePreviewInput(() => createLocalAudioTrack());
  const camera = usePreviewInput(() => createLocalVideoTrack());
  const [cameraMode, setCameraMode] = useState(defaultCameraMode);
  const [screenMode, setScreenMode] = useState<VideoMode>(cameraMode === 'economy' ? 'economy' : 'detail');
  const supported = isBrowserSupported();
  const capture = !!navigator.mediaDevices?.getUserMedia;
  const share = typeof navigator.mediaDevices?.getDisplayMedia === 'function';
  const pending = mic.pending || camera.pending;
  const micLabel = t('麦克风', 'Microphone');
  const cameraLabel = t('摄像头', 'Camera');
  const speakerLabel = t('扬声器', 'Speaker');
  return <div className="meet-check">
    <div className="meet-preview">
      {camera.track ? <CameraPreview track={camera.track} switching={camera.pending} deviceId={camera.deviceId} /> :
        <div className="meet-placeholder">
          <span>{Array.from(name.trim())[0]?.toUpperCase() || <VideoOff size={32} />}</span>
          {camera.pending ? t('正在打开摄像头…', 'Starting camera…') : t('摄像头已关闭', 'Camera off')}
        </div>}
      <div className="meet-preview-name">{mic.track ? <Mic size={16} /> : <MicOff size={16} />}<span>{name || t('我', 'You')}</span></div>
    </div>
    <div className="meet-prejoin-fields">
      <h1 className="meet-title">{t('准备进入会议', 'Ready to join')}</h1>
      <p className="meet-sub">{deviceLabel()}</p>
      <div className="meet-device">
        <BoolToggle label={<>{mic.track ? <Mic /> : <MicOff />}{micLabel}</>} ariaLabel={micLabel}
          value={!!mic.track || mic.pending} disabled={busy || !capture || !supported} onChange={mic.toggle} />
        {mic.track && <><MicMeter track={mic.track} /><DevicePicker kind="audioinput" current={mic.deviceId}
          disabled={mic.pending || busy} onChange={mic.switchDevice} /></>}
        {mic.error && <p role="alert" className="vc-err">{mic.error}</p>}
      </div>
      <div className="meet-device">
        <BoolToggle label={<>{camera.track ? <Video /> : <VideoOff />}{cameraLabel}</>} ariaLabel={cameraLabel}
          value={!!camera.track || camera.pending} disabled={busy || !capture || !supported} onChange={camera.toggle} />
        {camera.track && <DevicePicker kind="videoinput" current={camera.deviceId} disabled={camera.pending || busy} onChange={camera.switchDevice} />}
        {capture && supported && <QualityPicker value={cameraMode} onChange={setCameraMode} disabled={busy} />}
        {camera.error && <p role="alert" className="vc-err">{camera.error}</p>}
      </div>
      {share && supported && <label className="meet-device">
        {t('屏幕共享画质', 'Screen share quality')}
        <QualityPicker screen value={screenMode} onChange={setScreenMode} disabled={busy} />
      </label>}
      {(cameraMode === 'maximum' || screenMode === 'maximum') && <QualityNote />}
      <div className="meet-device">
        <BoolToggle label={<>{speaker ? <Volume2 /> : <VolumeX />}{speakerLabel}</>} ariaLabel={speakerLabel}
          value={speaker} disabled={busy} onChange={onSpeaker} />
      </div>
      {!supported ? <p className="vc-err" role="alert">{t('此浏览器不支持视频会议，请在系统浏览器中打开链接。', 'WebRTC is unavailable. Open this link in a supported browser.')}</p>
        : !capture && <p className="meet-sub">{t('当前页面无法使用摄像头和麦克风。可先旁听，或在浏览器中用 HTTPS 打开。', 'You can listen in. Open the HTTPS link in your browser to use your camera and microphone.')}</p>}
      {error && <p className="vc-err" role="alert">{error}</p>}
      <div className="meet-check-actions">
        <button className="meet-go" type="button" disabled={busy || !supported || pending}
          onClick={() => onJoin({ cameraMode, screenMode, cameraMax: cameraMode === 'maximum' ? cameraMaximum(camera.track?.mediaStreamTrack) : undefined,
            audioEnabled: !!mic.track, videoEnabled: !!camera.track, videoDeviceId: camera.deviceId, audioDeviceId: mic.deviceId })}>
          {busy ? t('接入中…', 'Joining…') : t('进入会议', 'Join meeting')}
        </button>
        <button type="button" className="meet-join" onClick={onCancel}>{t('取消入会', 'Cancel')}</button>
      </div>
    </div>
  </div>;
}
