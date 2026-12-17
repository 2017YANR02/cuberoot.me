'use client';

import { ClearButton } from '@/components/ClearButton';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { LiveKitRoom } from '@livekit/components-react';
import { DisconnectReason } from 'livekit-client';
import { Copy, QrCode, Share, VolumeX } from '@app-foundation/icons/lucide';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { RoomQrModal } from '@/components/RoomQrModal';
import { LIVEKIT_ROOM_OPTIONS, denyMessage, disconnectMessage } from '@/components/video/video-call';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import type { WcaUser } from '@/lib/auth-store';
import {
  VideoDeniedError, createMeetCode, getMeetToken, isMeetCode,
  type VideoConfig, type VideoToken,
} from '@/lib/video-room-api';
import { MeetPreJoin, type MeetingInputs } from './MeetDevices';
import MeetStage from './MeetStage';
import MeetLobby from './MeetLobby';
import '@livekit/components-styles';
import '@/components/video/video-call.css';
import './meet.css';

function ElapsedTime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return <time className="meet-elapsed" dateTime={`PT${seconds}S`}>{parts.map(n => String(n).padStart(2, '0')).join(':')}</time>;
}

export default function MeetClient({ user, cfg, roomCode, setRoomParam }: {
  user: WcaUser; cfg: VideoConfig | null; roomCode: string;
  setRoomParam: (code: string | null, options?: { history: 'replace' }) => void;
}) {
  const pathname = usePathname();
  const t = useT();
  const [token, setToken] = useState<VideoToken | null>(null);
  const [connected, setConnected] = useState(false);
  const [choices, setChoices] = useState<MeetingInputs | null>(null);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const joining = useRef<AbortController | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const maxParticipants = cfg?.meetMaxParticipants ?? 0;
  // The address bar may already have changed after a browser back gesture.
  const code = token ? token.room.slice('meet-'.length) : roomCode;
  const inviteUrl = code ? `${window.location.origin}${pathname}?room=${code}` : '';
  const { copied, copy, feedback } = useCopy({ scope: code });
  const cancelPending = useCallback(() => {
    joining.current?.abort();
    joining.current = null;
  }, []);
  useEffect(() => {
    setBusy(false);
    setQrOpen(false);
    return cancelPending;
  }, [roomCode, cancelPending]);

  async function requestRoom(target?: string, inputs?: MeetingInputs) {
    if (joining.current || (target !== undefined && !isMeetCode(target))) return;
    const attempt = new AbortController();
    joining.current = attempt;
    setBusy(true);
    setErr(null);
    try {
      if (target && inputs) {
        const result = await getMeetToken(target, attempt.signal);
        if (attempt.signal.aborted) return;
        setChoices(inputs);
        setToken(result);
      } else {
        const fresh = await createMeetCode(attempt.signal);
        if (!attempt.signal.aborted) void setRoomParam(fresh);
      }
    } catch (error) {
      if (attempt.signal.aborted) return;
      if (error instanceof Error && error.name === 'TimeoutError') {
        setErr(t('请求超时，请重试。', 'Request timed out. Please try again.'));
      } else {
        const reason = error instanceof VideoDeniedError ? error.reason : 'connect';
        setErr(denyMessage(reason === 'invalid' ? 'stale-api' : reason, maxParticipants));
      }
    } finally {
      if (joining.current === attempt) {
        joining.current = null;
        setBusy(false);
      }
    }
  }

  const leave = useCallback((reason?: DisconnectReason) => {
    cancelPending();
    setBusy(false);
    setConnected(false);
    setToken(null);
    setChoices(null);
    setQrOpen(false);
    setErr(disconnectMessage(reason));
    // Keep the code ready for a manual retry after a network failure. The
    // fresh preview starts with both inputs off, even if they were publishing.
    if (reason !== undefined && ![
      DisconnectReason.CLIENT_INITIATED, DisconnectReason.DUPLICATE_IDENTITY,
      DisconnectReason.PARTICIPANT_REMOVED, DisconnectReason.ROOM_DELETED, DisconnectReason.ROOM_CLOSED,
    ].includes(reason)) return;
    void setRoomParam(null, { history: 'replace' });
  }, [cancelPending, setRoomParam]);

  // Keep callbacks stable: LiveKit uses onError as a connection-effect dependency.
  const connectFail = useCallback(() => setErr(current => current ?? denyMessage('connect', 0)), []);
  const mediaFail = useCallback(() => setErr(denyMessage('media', 0)), []);
  const roomOptions = useMemo(() => ({
    ...LIVEKIT_ROOM_OPTIONS,
    adaptiveStream: { pixelDensity: 'screen' as const },
    videoCaptureDefaults: { ...LIVEKIT_ROOM_OPTIONS.videoCaptureDefaults, deviceId: choices?.videoDeviceId || undefined },
    audioCaptureDefaults: { ...LIVEKIT_ROOM_OPTIONS.audioCaptureDefaults, deviceId: choices?.audioDeviceId || undefined },
  }), [choices]);

  if (!token && !isMeetCode(code)) {
    return <MeetLobby maxParticipants={maxParticipants} busy={busy} error={err}
      onCreate={() => void requestRoom()} onJoin={target => { setErr(null); void setRoomParam(target); }} />;
  }

  const copyLabel = copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制邀请链接', 'Copy invite link');
  const share = async () => {
    try { await navigator.share({ title: t('会议邀请', 'Meeting invitation'), url: inviteUrl }); }
    catch (cause) { if ((cause as Error).name !== 'AbortError') void copy(inviteUrl); }
  };
  return <main className={token ? 'meet-live' : 'meet-page is-prejoin'} data-lk-theme="default">
    <header className="meet-bar">
      <span className="meet-code"><span>{t('会议码', 'Code')}</span>{code}</span>
      {connected && <ElapsedTime />}
      <div className="meet-invite">
        {token && !speakerEnabled && <button type="button" className="meet-icon-button meet-muted" onClick={() => setSpeakerEnabled(true)}
          aria-label={t('打开扬声器', 'Turn speaker on')}><VolumeX size={20} /></button>}
        <button type="button" className="meet-copy" aria-label={copyLabel} onClick={() => void copy(inviteUrl)}>
          {copied ? <CopySuccessIcon size={18} /> : <Copy size={18} />}
          <span>{copyLabel}</span>
        </button>
        <button type="button" className="meet-icon-button" onClick={() => setQrOpen(true)} aria-label={t('会议二维码', 'Meeting QR code')}><QrCode size={20} /></button>
        {typeof navigator.share === 'function' && <button type="button" className="meet-icon-button" onClick={share}
          aria-label={t('分享邀请链接', 'Share invitation')}><Share size={19} /></button>}
      </div>
    </header>
    {token ? <>
      {err && <div className="meet-notice" role="alert">{err}
        <ClearButton variant="standalone" className="meet-icon-button" onClick={() => setErr(null)} ariaLabel={t('关闭', 'Dismiss')} />
      </div>}
      <LiveKitRoom serverUrl={token.url} token={token.token} connect
        video={choices?.videoEnabled ?? false} audio={choices?.audioEnabled ?? false}
        options={roomOptions} onConnected={() => setConnected(true)} onDisconnected={leave}
        onError={connectFail} onMediaDeviceFailure={mediaFail} className="meet-room">
        <MeetStage speakerEnabled={speakerEnabled} onToggleSpeaker={() => setSpeakerEnabled(value => !value)} onError={setErr}
          onCancel={() => leave(DisconnectReason.CLIENT_INITIATED)} />
      </LiveKitRoom>
    </> : <MeetPreJoin key={code} name={user.name} busy={busy} error={err} speaker={speakerEnabled} onSpeaker={setSpeakerEnabled}
      onJoin={inputs => void requestRoom(code, inputs)} onCancel={() => leave()} />}
    {qrOpen && inviteUrl && <RoomQrModal url={inviteUrl} code={code} onClose={() => setQrOpen(false)} />}
  </main>;
}
