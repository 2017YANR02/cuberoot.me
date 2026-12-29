'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { isTrackReference, LiveKitRoom, VideoTrack, useConnectionState, useLocalParticipant, useRemoteParticipants, useTracks } from '@livekit/components-react';
import { ConnectionState, DisconnectReason, MediaDeviceFailure, Track, VideoPresets, type RoomOptions } from 'livekit-client';
import { COMPETITION_STREAM_MBPS } from '@cuberoot/shared/timer';
import { Video, VideoOff } from '@app-foundation/icons/lucide';
import VideoTiles from '@/components/video/VideoTiles';
import { LIVEKIT_ROOM_OPTIONS, denyMessage, disconnectMessage } from '@/components/video/video-call';
import { getCompetitionVideoToken, VideoDeniedError, type VideoToken } from '@/lib/video-room-api';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { OwnCameraPreview } from '@cuberoot/timer-ui/video/VideoTiles';

const competitionControls = {
  scope: '.competition-arena',
  selector: '.competition-arena-hud, .competition-arena-score, .competition-arena-board-toggle, .competition-arena-scramble, .competition-arena-time, .competition-timer-hotzone output, .competition-arena-countdown, .competition-toolbar[data-competition-timer-exempt] > button, .competition-arena-dock',
};

function CameraEntry({ pending, onClick }: { pending: boolean; onClick(): void }) {
  const t = useT();
  return <button type="button" className="vc-tile competition-camera-entry" disabled={pending} onClick={onClick}>
    <VideoOff size={20} aria-hidden />
    <span>{pending ? t('连接中…', 'Connecting…') : t('开启摄像头', 'Turn on camera')}</span>
  </button>;
}

function LocalCameraImage({ stream }: { stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const node = video.current;
    if (!node) return;
    node.srcObject = stream;
    return () => { node.srcObject = null; };
  }, [stream]);
  return <video className="vc-video" ref={video} muted autoPlay playsInline />;
}

export function CompetitionSelfCamera({ onCameraState }: { onCameraState(state: CompetitionCameraState): void }) {
  const t = useT();
  const request = useRef(0);
  const camera = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [started, setStarted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => () => {
    request.current += 1;
    for (const track of camera.current?.getTracks() ?? []) track.stop();
    camera.current = null;
    onCameraState('disconnected');
  }, [onCameraState]);

  async function toggle() {
    if (camera.current) {
      for (const track of camera.current.getTracks()) track.stop();
      camera.current = null;
      setStream(null);
      onCameraState('camera_off');
      return;
    }
    const current = ++request.current;
    setPending(true);
    setError(false);
    onCameraState('connecting');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (current !== request.current) {
        for (const track of media.getTracks()) track.stop();
        return;
      }
      camera.current = media;
      media.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (camera.current !== media) return;
        camera.current = null;
        setStream(null);
        onCameraState('camera_off');
      }, { once: true });
      setStarted(true);
      setStream(media);
      onCameraState('ready');
    } catch {
      if (current !== request.current) return;
      setError(true);
      onCameraState(started ? 'camera_off' : 'disconnected');
    } finally {
      if (current === request.current) setPending(false);
    }
  }
  const errorMessage = error && <p className="competition-video-preview-error" role="alert">
    {t('无法打开摄像头，请检查权限后重试。', 'Could not open the camera. Check permissions and try again.')}
  </p>;
  if (!started) return <><CameraEntry pending={pending} onClick={() => void toggle()} />{errorMessage}</>;
  return <div className="vc-tiles" data-count={1} data-local-only>
    <OwnCameraPreview label={t('我的取景', 'My camera view')} closeLabel={t('关闭取景', 'Close camera preview')}
      avoid={competitionControls}
      video={stream ? <LocalCameraImage stream={stream} /> : <div className="vc-video vc-video-off" aria-hidden="true"><VideoOff size={24} /></div>}
      settings={<><button type="button" className="competition-secondary" disabled={pending} onClick={() => void toggle()}>
        {stream ? t('关闭摄像头', 'Turn camera off') : t('开启摄像头', 'Turn on camera')}
      </button>{errorMessage}</>} />
  </div>;
}

export type CompetitionCameraState = 'disconnected' | 'connecting' | 'camera_off' | 'waiting_for_supervisor' | 'ready';

const COMPETITION_ROOM_OPTIONS: RoomOptions = {
  ...LIVEKIT_ROOM_OPTIONS,
  videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
  publishDefaults: {
    simulcast: false,
    videoEncoding: { maxBitrate: COMPETITION_STREAM_MBPS * 1_000_000, maxFramerate: 30 },
  },
};

const CAMERA_SOURCES = [Track.Source.Camera];

function SupervisionCameraState({ onChange, supervisorIdentity }: {
  onChange: (state: CompetitionCameraState) => void; supervisorIdentity?: string | null;
}) {
  const connection = useConnectionState();
  const { isCameraEnabled } = useLocalParticipant();
  const remote = useRemoteParticipants();
  const state = connection !== ConnectionState.Connected ? 'connecting'
    : !isCameraEnabled ? 'camera_off'
      : remote.some(participant => supervisorIdentity === undefined || participant.identity === supervisorIdentity)
        ? 'ready' : 'waiting_for_supervisor';
  useEffect(() => onChange(state), [state, onChange]);
  useEffect(() => () => onChange('disconnected'), [onChange]);
  return null;
}

export type SupervisionCameraGrid = (camera?: (identity: string) => ReactNode) => ReactNode;

function VideoCameraGrid({ render }: { render: SupervisionCameraGrid }) {
  const tracks = useTracks(CAMERA_SOURCES);
  return render(identity => {
    const track = tracks.find(item => item.participant.identity === identity && !item.publication.isMuted);
    return isTrackReference(track) ? <VideoTrack trackRef={track} /> : null;
  });
}

function MuteUnfocusedTable({ onError }: { onError(): void }) {
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const failed = useEffectEvent(onError);
  useEffect(() => {
    if (isMicrophoneEnabled) void localParticipant.setMicrophoneEnabled(false).catch(() => failed());
  }, [isMicrophoneEnabled, localParticipant]);
  return null;
}

/** Leaving a supervision room disconnects its media tracks. */
export function CompetitionVideoRoom({ registrationId, matchId, supervisorIdentity, autoJoin = false, onJoin, onLeave, onCameraState, prominent = false, cameraGrid, supervising = false, listen = true }: {
  registrationId?: string; matchId?: string; supervisorIdentity?: string | null; autoJoin?: boolean; onJoin?: () => void; onLeave?: () => void;
  onCameraState?: (state: CompetitionCameraState) => void; prominent?: boolean; cameraGrid?: SupervisionCameraGrid; supervising?: boolean; listen?: boolean;
}) {
  const [token, setToken] = useState<VideoToken | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const maxParticipants = matchId ? 4 : 2;
  const request = useRef(0);
  const handleDisconnect = useCallback((reason?: DisconnectReason) => {
    setToken(null);
    setError(reason === DisconnectReason.JOIN_FAILURE ? denyMessage('connect', maxParticipants) : disconnectMessage(reason));
  }, [maxParticipants]);
  const handleMediaDeviceFailure = useCallback((_failure?: MediaDeviceFailure, kind?: MediaDeviceKind) => {
    setError(kind === 'audioinput'
      ? tr({ zh: '无法开启麦克风，请检查麦克风权限。', en: 'Could not turn on the microphone. Check microphone permissions.' })
      : denyMessage('media', maxParticipants));
  }, [maxParticipants]);
  const handleError = useCallback((cause: Error) => {
    const failure = MediaDeviceFailure.getFailure(cause);
    if (failure && failure !== MediaDeviceFailure.Other) {
      // LiveKit reports device startup errors here as well as connection errors.
      // Keep the room open so the other track and the device controls stay available.
      setError(current => current ?? denyMessage('media', maxParticipants));
      return;
    }
    setToken(null);
    setError(denyMessage('connect', maxParticipants));
  }, [maxParticipants]);
  useEffect(() => {
    request.current += 1;
    setToken(null);
    setError(null);
    setJoining(false);
    return () => { request.current += 1; };
  }, [registrationId, matchId]);

  const joinAutomatically = useEffectEvent(() => { if (!token && !joining) void join(); });
  useEffect(() => {
    if (autoJoin) joinAutomatically();
  }, [registrationId, matchId, autoJoin]);

  async function join() {
    if (!matchId && !registrationId) return;
    const current = ++request.current;
    setJoining(true);
    setError(null);
    onCameraState?.('connecting');
    try {
      const next = await getCompetitionVideoToken(matchId ? { matchId } : { registrationId: registrationId! });
      if (request.current === current) { setToken(next); onJoin?.(); }
    } catch (cause) {
      if (request.current === current) {
        onCameraState?.('disconnected');
        setError(cause instanceof VideoDeniedError && cause.reason === 'not in room'
          ? tr({ zh: '完成检录后，选手和指定监督员可在场次时间内进入。', en: 'After check-in, the entrant and assigned supervisor can join during the session.' })
          : denyMessage(cause instanceof VideoDeniedError ? cause.reason : 'connect', maxParticipants));
      }
    } finally {
      if (request.current === current) setJoining(false);
    }
  }

  const inPreview = !supervising && !cameraGrid;

  return <section aria-label={tr({ zh: '实时监督', en: 'Live supervision' })}>
    {error && (!token || !inPreview) && <p role="alert">{error}</p>}
    {token ? <LiveKitRoom key={token.room} serverUrl={token.url} token={token.token}
      connect audio={!supervising} video={!supervising} options={COMPETITION_ROOM_OPTIONS}
      onDisconnected={handleDisconnect}
      onError={handleError}
      onMediaDeviceFailure={handleMediaDeviceFailure}>
      {onCameraState && <SupervisionCameraState onChange={onCameraState} supervisorIdentity={supervisorIdentity} />}
      {cameraGrid ? <>
        <VideoCameraGrid render={cameraGrid} />
        {listen ? <VideoTiles showTiles={false} showLocalCamera={false} showCameraPlaceholders={false}
          onLeave={() => { setToken(null); onLeave?.(); }} onCameraError={() => setError(denyMessage('media', maxParticipants))} />
          : <>
            <MuteUnfocusedTable onError={() => { setToken(null); setError(denyMessage('media', maxParticipants)); }} />
            <button type="button" className="competition-secondary" onClick={() => { setToken(null); onLeave?.(); }}>
              {tr({ zh: '退出本桌视频', en: 'Leave this table\'s video' })}
            </button>
          </>}
      </> : <VideoTiles showLocalCamera={!supervising} showRemoteCamera={supervising}
        showCameraPlaceholders={false} controlsInPreview={inPreview} previewAvoid={competitionControls}
        previewError={error && <p className="competition-video-preview-error" role="alert">{error}</p>}
        onLeave={() => { setToken(null); onLeave?.(); }} onCameraError={() => setError(denyMessage('camera', 2))} />}
    </LiveKitRoom> : <>{cameraGrid?.()}{inPreview
      ? <CameraEntry pending={joining} onClick={() => void join()} />
      : <button type="button" className={prominent ? 'competition-primary' : 'competition-secondary'} disabled={joining} onClick={() => void join()}>
        <Video size={16} aria-hidden /> {joining ? tr({ zh: '连接中…', en: 'Connecting…' }) : tr({ zh: '进入监督视频', en: 'Join supervision video' })}
      </button>}</>}
  </section>;
}
