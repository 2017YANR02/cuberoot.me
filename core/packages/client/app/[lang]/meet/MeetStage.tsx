'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ConnectionState, RoomEvent, Track } from 'livekit-client';
import {
  CarouselLayout,
  VideoTrack, ParticipantName, TrackMutedIndicator, ConnectionQualityIndicator, useTrackRefContext,
  FocusLayoutContainer,
  TrackLoop,
  LayoutContextProvider,
  FocusToggle, useParticipantTile, ParticipantContext,
  RoomAudioRenderer,
  Toast,
  isTrackReference,
  useCreateLayoutContext,
  useConnectionState,
  usePinnedTracks,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from '@livekit/components-react';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { Hand, LoaderCircle, ScreenShare } from '@app-foundation/icons/lucide';

import { tr } from '@/i18n/tr';
import { useIsMobile } from '@/hooks/useIsMobile';
import MeetChat from './MeetChat';
import MeetControlBar, { MeetDevicePanel, useMeetingQuality, type Panel } from './MeetControlBar';
import type { MeetingInputs } from './MeetDevices';
import type { VideoToken } from '@/lib/video-room-api';
import { useRaisedHands } from './useRaisedHands';
import MeetRoster from './MeetRoster';

/**
 * 两个轨道引用是不是同一路。库里的 isEqualTrackRef 没有导出到包入口,而只为它去 import
 * @livekit/components-core 就得把一个传递依赖写进 package.json —— 判据本身只有两行。
 */
function sameTrackRef(
  a: TrackReferenceOrPlaceholder,
  b: TrackReferenceOrPlaceholder | undefined,
): boolean {
  if (!b) return false;
  if (isTrackReference(a) && isTrackReference(b)) {
    return a.publication.trackSid === b.publication.trackSid;
  }
  return a.participant.identity === b.participant.identity && a.source === b.source;
}

/** LiveKit 成品提示写死英文,这里保留同一状态机,只把可见文案接入本站双语。 */
function MeetConnectionToast() {
  const state = useConnectionState();
  let message: string | null = null;
  let spinning = false;

  switch (state) {
    case ConnectionState.Connecting:
      message = tr({ zh: '连接中…', en: 'Connecting…' });
      spinning = true;
      break;
    case ConnectionState.SignalReconnecting:
    case ConnectionState.Reconnecting:
      message = tr({ zh: '正在重新连接…', en: 'Reconnecting…' });
      spinning = true;
      break;
    case ConnectionState.Disconnected:
      message = tr({ zh: '连接已断开', en: 'Disconnected' });
      break;
    default:
      break;
  }

  if (!message) return null;
  return (
    <Toast className="lk-toast-connection-state">
      {spinning && <LoaderCircle className="lk-spinner" size={16} />}
      {message}
    </Toast>
  );
}

function MeetTile({ hands }: { hands: ReturnType<typeof useRaisedHands> }) {
  const gridTrack = useTrackRefContext();
  return <Tile track={gridTrack} hands={hands} />;
}

function Tile({ track, hands, focused }: {
  track: TrackReferenceOrPlaceholder; hands: ReturnType<typeof useRaisedHands>; focused?: boolean;
}) {
  const { elementProps } = useParticipantTile({ trackRef: track, htmlProps: {} });
  const participant = track.participant;
  const shared = track.source === Track.Source.ScreenShare;
  const raised = participant.isLocal ? hands.raised : hands.remote.has(participant.identity);
  const name = participant.name || participant.identity;
  const focusLabel = focused ? tr({ zh: '返回宫格', en: 'Back to grid' })
    : tr({ zh: `放大 ${name}`, en: `Focus on ${name}` });
  return <ParticipantContext.Provider value={participant}><div {...elementProps} data-focused={focused || undefined}>
    {isTrackReference(track) && <VideoTrack trackRef={track} playsInline />}
    {!shared && <div className="lk-participant-placeholder"><span>{Array.from(name)[0]?.toUpperCase()}</span></div>}
    {!shared && raised && <span className="meet-raised" role="status"><Hand size={18} />{tr({ zh: '已举手', en: 'Hand raised' })}</span>}
    <div className="lk-participant-metadata">
      <div className="lk-participant-metadata-item">
        {shared ? <ScreenShare size={16} /> : <TrackMutedIndicator trackRef={{ participant, source: Track.Source.Microphone }} show="muted" />}
        <ParticipantName />
      </div>
      <ConnectionQualityIndicator className="lk-participant-metadata-item" />
    </div>
    <FocusToggle trackRef={track} aria-label={focusLabel} />
  </div></ParticipantContext.Provider>;
}

export default function MeetStage({ grant, inputs, speakerEnabled, onToggleSpeaker, onError, onCancel }: {
  grant: VideoToken; inputs: MeetingInputs;
  speakerEnabled: boolean; onToggleSpeaker: () => void; onError: (message: string) => void; onCancel: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [unread, setUnread] = useState(0);
  const overlay = useIsMobile(900);
  const hands = useRaisedHands(onError);
  const quality = useMeetingQuality(grant, inputs, onError);
  const togglePanel = (next: Panel) => setPanel(old => old === next ? null : next);
  const close = () => setPanel(null);

  useEffect(() => {
    if (!panel) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing && !document.querySelector('[aria-modal="true"]')) setPanel(null);
    };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [panel]);

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
  );

  // All participants fit on one page. A pagination cache would hold stale
  // placeholders while a camera is republished with different encodings.
  const layoutContext = useCreateLayoutContext();

  const screenShareTracks = useMemo(
    () => tracks.filter(isTrackReference).filter((t) => t.publication.source === Track.Source.ScreenShare),
    [tracks],
  );

  const pinned = usePinnedTracks(layoutContext)?.[0];
  // Resolve by participant and source on every update. A republished camera
  // has a new SID, and a participant who has left no longer has a tile.
  const focusTrack = pinned && tracks.find(t =>
    t.participant.identity === pinned.participant.identity && t.source === pinned.source);
  const carouselTracks = tracks.filter(t => !sameTrackRef(t, focusTrack));
  const carouselKey = carouselTracks.map(t => t.publication?.trackSid ?? t.participant.identity).join(',');
  const autoFocused = useRef<string | undefined>(undefined);
  const share = screenShareTracks.find(t => t.participant.isLocal || t.publication.isSubscribed);
  const dispatch = layoutContext.pin.dispatch;
  useEffect(() => {
    if (share && autoFocused.current !== share.publication.trackSid) {
      autoFocused.current = share.publication.trackSid;
      dispatch?.({ msg: 'set_pin', trackReference: share });
      return;
    }
    if (!share) autoFocused.current = undefined;
    if (pinned && !focusTrack) dispatch?.({ msg: 'clear_pin' });
    else if (focusTrack && pinned?.publication?.trackSid !== focusTrack.publication?.trackSid) {
      dispatch?.({ msg: 'set_pin', trackReference: focusTrack });
    }
  }, [dispatch, focusTrack, pinned, share]);

  /**
   * 手机上弹出软键盘时,布局视口**不缩** —— 而会议台是 position:fixed 钉在布局视口上的,
   * 于是聊天输入框和「发送」被推到键盘底下,人在盲打。visualViewport 是唯一能感知键盘的
   * 东西,把它的高度和滚动偏移写成 CSS 变量,让整个台子跟着缩(见 meet.css)。
   */
  useEffect(() => {
    const vv = typeof window === 'undefined' ? null : window.visualViewport;
    if (!vv) return;
    const live = stageRef.current?.closest<HTMLElement>('.meet-live');
    if (!live) return;
    const root = live.style;
    const apply = () => {
      live.toggleAttribute('data-short', vv.height < 260);
      root.setProperty('--meet-vvh', `${vv.height}px`);
      root.setProperty('--meet-vvt', `${vv.offsetTop}px`);
    };
    apply();
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    return () => {
      vv.removeEventListener('resize', apply);
      vv.removeEventListener('scroll', apply);
      live.removeAttribute('data-short');
      root.removeProperty('--meet-vvh');
      root.removeProperty('--meet-vvt');
    };
  }, []);

  return (
    <div ref={stageRef} className="lk-video-conference meet-stage" data-panel={panel ?? undefined}>
      <LayoutContextProvider value={layoutContext}>
        <div className="lk-video-conference-inner" inert={overlay && panel !== null}>
          {!focusTrack ? (
            <div className="lk-grid-layout-wrapper">
              <div className="lk-grid-layout" data-size={tracks.length}>
                <TrackLoop tracks={tracks}><MeetTile hands={hands} /></TrackLoop>
              </div>
            </div>
          ) : (
            <div className="lk-focus-layout-wrapper">
              <FocusLayoutContainer>
                {carouselTracks.length > 0 && <CarouselLayout key={carouselKey}
                  tracks={carouselTracks}><MeetTile hands={hands} /></CarouselLayout>}
                <Tile track={focusTrack} hands={hands} focused />
              </FocusLayoutContainer>
            </div>
          )}
        </div>
        {panel && <ResizeDivider direction={-1} className="meet-divider"
          label={tr({ zh: '调整侧栏宽度', en: 'Resize sidebar' })}
          getSize={() => stageRef.current?.querySelector('[data-active-panel]')?.getBoundingClientRect().width ?? 0}
          onResize={(_, requested) => {
            const stage = stageRef.current;
            if (!stage) return;
            const width = Math.round(Math.max(280, Math.min(requested, 500, stage.clientWidth * 0.46)));
            stage.style.setProperty('--meet-panel-width', width + 'px');
            return width;
          }} />}
        <div className="meet-side" hidden={!panel} data-active-panel={panel || undefined}>
          <MeetChat open={panel === 'chat'} onClose={close} onUnread={setUnread} />
          {panel === 'people' && <MeetRoster onClose={close} raised={hands.raised} remote={hands.remote} />}
          {panel === 'devices' && <MeetDevicePanel quality={quality} speakerEnabled={speakerEnabled} onToggleSpeaker={onToggleSpeaker} onClose={close} />}
        </div>
        <MeetControlBar quality={quality} panel={panel} togglePanel={togglePanel} hands={hands} unread={unread} onError={onError} onCancel={onCancel}
          remoteScreenShare={screenShareTracks.some(t => !t.participant.isLocal)} />
      </LayoutContextProvider>
      <RoomAudioRenderer muted={!speakerEnabled} />
      <MeetConnectionToast />
    </div>
  );
}
