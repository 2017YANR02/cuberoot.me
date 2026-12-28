import { decodeWindows, type VideoTimeline } from '../video-timeline';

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

// Some containers start the video track after the audio. Hold the first picture
// over that gap without shifting any later frames, captions or sound.
export function frameSampleTime(timeline: VideoTimeline | null, time: number, firstTimestamp: number) {
  return timeline ? timeline.decoderTime(time) + .000001 : Math.max(time, firstTimestamp);
}
