import { decodeWindows, type VideoTimeline } from '../video-timeline';

export const SIMULATION_ROOM_VOLUME = .42;

// Each OfflineAudioContext starts at zero. A cut can fall less than one
// fade length into a new block, in which case continue the previous ramp.
export function scheduleRoomAudio(gain: AudioParam, cut: number) {
  const fade = .095;
  const untilCut = Math.max(0, cut);
  gain.setValueAtTime(SIMULATION_ROOM_VOLUME * Math.min(1, untilCut / fade), 0);
  if (untilCut > fade) gain.setValueAtTime(SIMULATION_ROOM_VOLUME, untilCut - fade);
  if (untilCut > 0) gain.linearRampToValueAtTime(0, untilCut);
}

// Each render block has its own zero. Leave empty edits silent and select the
// primary audio track's edit list independently of the video track.
export function audioBlockWindows(timeline: VideoTimeline | null, trackNumber: number, start: number, end: number) {
  return decodeWindows(timeline?.audioWindows[trackNumber - 1], start, end).map(window => ({
    start: window.start,
    end: window.end,
    blockOffset: Math.max(0, window.start - window.shift - start),
  }));
}

// locate() compares cuts with movie-time stops. If the decoder rounds the
// timestamp beyond the frame lookup tolerance, use the requested movie time.
export function sceneCutTime(timeline: VideoTimeline | null, decoded: number, requested: number) {
  return timeline ? timeline.movieTime(decoded) ?? requested : decoded;
}

export { frameSampleTime } from '../video-timeline';
