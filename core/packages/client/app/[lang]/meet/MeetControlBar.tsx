'use client';

import { ClearButton } from '@/components/ClearButton';
import { useMemo, useState } from 'react';
import { ConnectionState, supportsAudioOutputSelection, Track } from 'livekit-client';
import {
  DisconnectButton, StartMediaButton, TrackToggle, useConnectionState, useLocalParticipant,
  useLocalParticipantPermissions, useRoomContext,
} from '@livekit/components-react';
import { Hand, MessageSquare, PhoneOff, ScreenShare, Settings2, Users, Volume2, VolumeX } from '@app-foundation/icons/lucide';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useT } from '@/hooks/useT';
import { Tooltip } from '@/components/Tooltip';
import BoolToggle from '@/components/BoolToggle';
import type { VideoToken } from '@/lib/video-room-api';
import { cameraMaximum, DevicePicker, deviceLabel, mediaError, QualityNote, QualityPicker, type MeetingInputs, type VideoMode } from './MeetDevices';
import { meetingRoomOptions, shareCaptureOptions } from './meetingVideo';
import type { useRaisedHands } from './useRaisedHands';

export type Panel = 'chat' | 'people' | 'devices';

// Keep the connected Room stable. Only the selected video source needs new encodings.
export function useMeetingQuality(grant: VideoToken, initial: MeetingInputs, onError: (message: string) => void) {
  const room = useRoomContext();
  const [inputs, setInputs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const options = useMemo(() => meetingRoomOptions(grant, inputs), [grant, inputs]);
  const changeCamera = async (cameraMode: VideoMode) => {
    if (busy || cameraMode === inputs.cameraMode) return;
    const local = room.localParticipant;
    const camera = local.getTrackPublication(Track.Source.Camera)?.track;
    const wasOn = local.isCameraEnabled;
    const next = {
      ...inputs, cameraMode, videoDeviceId: room.getActiveDevice('videoinput') ?? inputs.videoDeviceId,
      cameraMax: cameraMode === 'maximum' ? cameraMaximum(camera?.mediaStreamTrack) : undefined,
    };
    setBusy(true);
    try {
      // Muted publications retain their old limits when unmuted. Discard those too,
      // but never turn a camera on as a side effect of editing preferences.
      if (camera) await local.unpublishTrack(camera);
      if (wasOn && room.state === ConnectionState.Connected) {
        const updated = meetingRoomOptions(grant, next);
        await local.setCameraEnabled(true, updated.videoCaptureDefaults, updated.publishDefaults);
      }
      setInputs(next);
    } catch (cause) {
      onError(mediaError(cause));
    } finally {
      setBusy(false);
    }
  };
  return {
    inputs, options, busy, changeCamera,
    changeScreen: (screenMode: VideoMode) => setInputs(old => ({ ...old, screenMode })),
  };
}

type MeetingQuality = ReturnType<typeof useMeetingQuality>;
interface MeetControlBarProps {
  quality: MeetingQuality;
  panel: Panel | null;
  togglePanel: (next: Panel) => void;
  hands: ReturnType<typeof useRaisedHands>;
  unread: number;
  remoteScreenShare: boolean;
  onError: (message: string) => void;
  onCancel: () => void;
}

export default function MeetControlBar({ quality, panel, togglePanel, hands, unread, remoteScreenShare, onError, onCancel }: MeetControlBarProps) {
  const t = useT();
  const compact = useIsMobile(panel ? 1000 : 760);
  const permissions = useLocalParticipantPermissions();
  const state = useConnectionState();
  const { isScreenShareEnabled: sharing, isMicrophoneEnabled, isCameraEnabled } = useLocalParticipant();
  const can = (source: Track.Source) => permissions?.canPublish &&
    (!permissions.canPublishSources.length || permissions.canPublishSources.includes(Track.sourceToProto(source)));
  const capture = !!navigator.mediaDevices?.getUserMedia;
  const micLabel = isMicrophoneEnabled ? t('静音', 'Mute') : t('解除静音', 'Unmute');
  const camLabel = isCameraEnabled ? t('关闭摄像头', 'Stop video') : t('开启摄像头', 'Start video');
  const shareLabel = sharing ? t('停止共享', 'Stop sharing') : t('共享屏幕', 'Share screen');
  const handLabel = hands.raised ? t('放下手', 'Lower hand') : t('举手', 'Raise hand');
  const leaveLabel = t('离开会议', 'Leave');
  const error = (e: Error) => onError(mediaError(e));
  const icons = [
    { key: 'people', label: t('参与者', 'People'), Icon: Users, count: hands.remote.size },
    { key: 'chat', label: t('聊天', 'Chat'), Icon: MessageSquare, count: unread },
    { key: 'devices', label: t('设备设置', 'Devices'), Icon: Settings2, count: 0 },
  ] as const;

  return <>
    <div className="lk-control-bar">
      {capture && can(Track.Source.Microphone) && <Tooltip content={micLabel}>{tip =>
        <TrackToggle {...tip} onChange={undefined} source={Track.Source.Microphone} aria-label={micLabel} onDeviceError={error}>
          {!compact && micLabel}
        </TrackToggle>}</Tooltip>}
      {capture && can(Track.Source.Camera) && <Tooltip content={camLabel}>{tip =>
        <TrackToggle {...tip} onChange={undefined} source={Track.Source.Camera} aria-label={camLabel} onDeviceError={error}
          disabled={quality.busy} captureOptions={{ resolution: quality.options.videoCaptureDefaults?.resolution }}
          publishOptions={quality.options.publishDefaults}>
          {!compact && camLabel}
        </TrackToggle>}</Tooltip>}
      {can(Track.Source.ScreenShare) && typeof navigator.mediaDevices?.getDisplayMedia === 'function' && (
        remoteScreenShare && !sharing ?
          <button className="lk-button" type="button" disabled aria-label={t('已有参与者在共享屏幕', 'Someone is already sharing')}>
            <ScreenShare size={19} />{!compact && shareLabel}
          </button> :
          <Tooltip content={shareLabel}>{tip =>
            <TrackToggle {...tip} onChange={undefined} source={Track.Source.ScreenShare} showIcon={false} aria-label={shareLabel}
              captureOptions={shareCaptureOptions(quality.options)} publishOptions={quality.options.publishDefaults}
              onDeviceError={e => { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') onError(t('无法共享屏幕，请检查浏览器权限。', 'Check your browser’s screen sharing permission.')); }}>
              <ScreenShare size={19} />{!compact && shareLabel}
            </TrackToggle>}</Tooltip>)}
      {permissions?.canPublishData && <Tooltip content={handLabel}>{tip =>
        <button {...tip} className="lk-button" type="button" aria-pressed={hands.raised} aria-label={handLabel}
          onClick={hands.toggle} disabled={hands.pending || state !== ConnectionState.Connected}>
          <Hand size={19} />{!compact && handLabel}
        </button>}</Tooltip>}
      {icons.map(({ key, label, Icon, count }) => <Tooltip key={key} content={label}>{tip =>
        <button {...tip} type="button" className="lk-button meet-widget-toggle" aria-pressed={panel === key}
          aria-label={label} onClick={() => togglePanel(key)}>
          <Icon size={19} />{!compact && label}
          {count > 0 && panel !== key && <span className="meet-unread">{count > 99 ? '99+' : count}</span>}
        </button>}</Tooltip>)}
      {state === ConnectionState.Disconnected ?
        <button type="button" className="lk-disconnect-button" aria-label={leaveLabel} onClick={onCancel}><PhoneOff size={19} />{!compact && leaveLabel}</button> :
        <Tooltip content={leaveLabel}>{tip => <DisconnectButton {...tip} aria-label={leaveLabel}>
          <PhoneOff size={19} />{!compact && leaveLabel}
        </DisconnectButton>}</Tooltip>}
    </div>
    <StartMediaButton label={t('点按播放音视频', 'Tap to play audio and video')} />
  </>;
}

export function MeetDevicePanel({ quality, speakerEnabled, onToggleSpeaker, onClose }: {
  quality: MeetingQuality;
  speakerEnabled: boolean; onToggleSpeaker: () => void; onClose: () => void;
}) {
  const t = useT();
  const room = useRoomContext();
  const { isMicrophoneEnabled, isCameraEnabled, isScreenShareEnabled } = useLocalParticipant();
  const [switching, setBusy] = useState(false);
  const busy = switching || quality.busy;
  const [error, setError] = useState('');
  const speakerLabel = t('扬声器', 'Speaker');
  const picker = (kind: MediaDeviceKind) => <DevicePicker kind={kind} current={room.getActiveDevice(kind)} disabled={busy}
    onChange={async id => {
      setBusy(true);
      setError('');
      try { if (!await room.switchActiveDevice(kind, id)) throw new Error('Device unavailable'); }
      catch (cause) { setError(mediaError(cause)); }
      finally { setBusy(false); }
    }} />;
  return <section className="meet-devices" data-site-surface="panel">
    <div className="lk-chat-header">{t('设备设置', 'Devices')}
      <ClearButton variant="standalone" className="lk-button lk-close-button" ariaLabel={t('关闭设备设置', 'Close devices')} onClick={onClose} />
    </div>
    <div className="meet-device-list">
      <p className="meet-sub">{deviceLabel()}</p>
      <div className="meet-device">
        <BoolToggle label={<>{speakerEnabled ? <Volume2 /> : <VolumeX />}{speakerLabel}</>} ariaLabel={speakerLabel}
          value={speakerEnabled} onChange={onToggleSpeaker} />
        {speakerEnabled && supportsAudioOutputSelection() && picker('audiooutput')}
      </div>
      {isMicrophoneEnabled && <div className="meet-device">{t('麦克风', 'Microphone')}{picker('audioinput')}</div>}
      {isCameraEnabled && <div className="meet-device">{t('摄像头', 'Camera')}{picker('videoinput')}</div>}
      {typeof navigator.mediaDevices?.getUserMedia === 'function' && <label className="meet-device">
        {t('摄像头发送画质', 'Outgoing camera quality')}
        <QualityPicker value={quality.inputs.cameraMode} onChange={quality.changeCamera} disabled={busy} />
      </label>}
      {typeof navigator.mediaDevices?.getDisplayMedia === 'function' && <label className="meet-device">
        {t('屏幕共享画质', 'Screen share quality')}
        <QualityPicker screen value={quality.inputs.screenMode} onChange={quality.changeScreen} disabled={busy} />
        {isScreenShareEnabled && <span className="meet-sub">{t('更改将在下次共享时生效。', 'Changes take effect the next time you share.')}</span>}
      </label>}
      {(quality.inputs.cameraMode === 'maximum' || quality.inputs.screenMode === 'maximum') && <QualityNote />}
      {(!isCameraEnabled || !isMicrophoneEnabled) && <p className="meet-sub">{typeof navigator.mediaDevices?.getUserMedia === 'function'
        ? t('开启麦克风或摄像头后，可在这里切换设备。', 'Turn on your microphone or camera to switch devices here.')
        : t('此页面无法访问麦克风和摄像头，请用 HTTPS 打开。', 'Use HTTPS to access the microphone and camera.')}</p>}
      {error && <p role="alert" className="vc-err">{error}</p>}
    </div>
  </section>;
}
