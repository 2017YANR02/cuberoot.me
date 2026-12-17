import { VideoPresets, type RoomOptions, type ScreenShareCaptureOptions } from 'livekit-client';
import { MEET_VIDEO_MAX_BITRATE, SCREEN_SHARE_MAX_BITRATE, VIDEO_MAX_BITRATE, type VideoToken } from '@cuberoot/shared/video';
import { LIVEKIT_ROOM_OPTIONS } from '@/components/video/video-call';
import { detectClientEnvironment } from '@/lib/bluetooth/env';
import type { MeetingInputs } from './MeetDevices';

function bitrate(mbps: number | undefined, limit: number, fallback: number) {
  if (!mbps || !Number.isFinite(mbps) || mbps < 0) return fallback;
  return Math.min(limit, Math.round(mbps * 1_000_000));
}

// The grant is authoritative. A new client may still be talking to an older API.
export function meetingRoomOptions(grant: Pick<VideoToken, 'maxBitrateMbps' | 'maxScreenShareBitrateMbps'>,
  inputs: MeetingInputs): RoomOptions {
  const camera = bitrate(grant.maxBitrateMbps, MEET_VIDEO_MAX_BITRATE, VIDEO_MAX_BITRATE);
  const economy = inputs.cameraMode === 'economy';
  const screen = bitrate(grant.maxScreenShareBitrateMbps,
    inputs.screenMode === 'economy' ? 1_500_000 : SCREEN_SHARE_MAX_BITRATE, 1_500_000);
  const screenFps = { economy: 15, motion: 60, maximum: undefined, detail: 30 }[inputs.screenMode];
  const maximum = inputs.cameraMode === 'maximum' ? inputs.cameraMax : undefined;
  const detail = inputs.cameraMode === 'detail';
  const preset = economy ? VideoPresets.h720 : detail ? VideoPresets.h1440 : VideoPresets.h1080;
  // Ask for ideal dimensions and frame rate, never require them from the device.
  const frameRate = inputs.cameraMode === 'motion' ? 60 : 30;
  const maxBitrate = economy ? Math.min(camera, preset.encoding.maxBitrate) : camera;
  const middle = economy ? VideoPresets.h360 : VideoPresets.h720;
  return {
    ...LIVEKIT_ROOM_OPTIONS,
    adaptiveStream: { pixelDensity: economy ? 1 : 'screen' },
    videoCaptureDefaults: {
      resolution: maximum ?? { ...preset.resolution, frameRate }, deviceId: inputs.videoDeviceId || undefined,
    },
    audioCaptureDefaults: { ...LIVEKIT_ROOM_OPTIONS.audioCaptureDefaults, deviceId: inputs.audioDeviceId || undefined },
    publishDefaults: {
      ...LIVEKIT_ROOM_OPTIONS.publishDefaults,
      videoEncoding: { maxBitrate, maxFramerate: maximum?.frameRate ?? frameRate },
      videoSimulcastLayers: [VideoPresets.h180, middle].filter(layer => layer.encoding.maxBitrate < maxBitrate),
      screenShareEncoding: { maxBitrate: screen, maxFramerate: screenFps },
    },
  };
}

export function shareCaptureOptions(options: RoomOptions): ScreenShareCaptureOptions {
  const env = detectClientEnvironment();
  // Keep LiveKit's uncapped capture workaround on iOS and Safari 17.
  const nativeSize = env.os === 'ios' || (env.browser === 'safari' && /Version\/17\./.test(navigator.userAgent));
  const frameRate = options.publishDefaults?.screenShareEncoding?.maxFramerate;
  const preset = frameRate === 15 ? VideoPresets.h720 : frameRate === 60 ? VideoPresets.h1080 : VideoPresets.h1440;
  // Zero means uncapped dimensions to LiveKit. Omitting resolution makes it insert 1080p.
  const uncapped = nativeSize || !frameRate;
  const video: MediaTrackConstraints & Exclude<ScreenShareCaptureOptions['video'], boolean | undefined> = {
    frameRate: { ideal: frameRate ?? 120 },
  };
  return {
    audio: true, selfBrowserSurface: 'exclude', contentHint: frameRate === 60 ? 'motion' : 'detail',
    video: uncapped ? video : true,
    resolution: uncapped ? { width: 0, height: 0 } : { ...preset.resolution, frameRate },
  };
}
