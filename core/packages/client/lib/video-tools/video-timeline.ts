import type { Sample, Track } from 'mp4box';

type Timing = Pick<Sample, 'cts' | 'duration'>;
type Edit = NonNullable<Track['edits']>[number];

function floorIndex(times: Float64Array, seconds: number) {
  let lo = 0, hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (times[mid] <= seconds + 1e-9) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

function editMap(edits: readonly Edit[], scale: number, movieScale: number) {
  const spans: { start: number; end: number; movie: number }[] = [];
  let movieTicks = 0;
  for (const edit of edits) {
    const { media_time: start, segment_duration: length } = edit;
    if (length <= 0) return null;
    if (start !== -1) {
      // Reverse, repeated, dwell and non-unit-rate edits need a different decoder.
      if (start < 0 || edit.media_rate_integer !== 1 || edit.media_rate_fraction !== 0 ||
          (spans.length && start < spans[spans.length - 1].end)) return null;
      spans.push({ start, end: start + length * scale / movieScale, movie: movieTicks / movieScale });
    }
    movieTicks += length;
  }

  if (!spans.length) return null;
  // Mediabunny applies only the first nonempty edit's offset to the whole track.
  const offset = spans[0].start - Math.round(spans[0].movie * scale);
  const windows = spans.map(span => ({
    start: span.movie, end: span.movie + (span.end - span.start) / scale,
    shift: (span.start - offset) / scale - span.movie,
  }));
  return { spans, offset, windows, duration: movieTicks / movieScale };
}

type EditWindow = { start: number; end: number; shift: number };

/** Intersect on the movie clock, then seek on the decoder clock. Each track
 * has its own edit list, even when the original camera captured both together. */
export function decodeWindows(windows: readonly EditWindow[] | undefined, start: number, end: number) {
  if (!windows) return [{ start, end, shift: 0 }];
  return windows.flatMap(window => {
    const a = Math.max(start, window.start);
    const b = Math.min(end, window.end);
    return b > a + 1e-9 ? [{ start: a + window.shift, end: b + window.shift, shift: window.shift }] : [];
  });
}

/** Keep decode order intact. Only presentation timestamps inside the half-open
 * edit intervals get a frame number. Empty edits advance the movie clock. */
export function buildVideoTimeline(samples: readonly Timing[], scale: number, movieScale: number, edits: readonly Edit[] = [],
  audioTracks: readonly Pick<Track, 'timescale' | 'edits'>[] = []) {
  if (!samples.length || !(scale > 0 && movieScale > 0)) return null;
  const sampleCount = samples.length;
  const order = Int32Array.from({ length: sampleCount }, (_, i) => i).sort((a, b) => samples[a].cts - samples[b].cts);
  const last = samples[order[order.length - 1]];
  const rawEnd = last.cts + last.duration;
  if (!(rawEnd > 0)) return null;
  const map = editMap(edits, scale, movieScale);
  if (edits.length && !map) return null;
  const spans = map?.spans ?? [{ start: 0, end: rawEnd, movie: 0 }];
  const audioMaps = audioTracks.map(track => editMap(track.edits ?? [], track.timescale, movieScale));
  const decodeToFrame = new Int32Array(samples.length).fill(-1);
  const visible: number[] = [];
  const times: number[] = [];
  const ends: number[] = [];
  const decoderTimes: number[] = [];
  const offset = map?.offset ?? 0;
  let cursor = 0;
  // Inclusive indices in presentation order, before the edits renumber visible frames.
  const hiddenRanges: { first: number; last: number; firstMs: number; lastMs: number }[] = [];
  let nextFrame = 0;
  function recordGap(until: number) {
    hiddenRanges.push({
      first: nextFrame, last: until - 1,
      firstMs: samples[order[nextFrame]].cts * 1000 / scale,
      lastMs: samples[order[until - 1]].cts * 1000 / scale,
    });
  }
  let mediaDuration = 0;
  for (const span of spans) {
    const before = visible.length;
    for (; cursor < order.length; cursor++) {
      const index = order[cursor];
      const { cts, duration } = samples[index];
      if (cts >= span.end) break;
      if (cts < span.start) continue;
      if (cursor > nextFrame) recordGap(cursor);
      nextFrame = cursor + 1;
      decodeToFrame[index] = visible.length;
      visible.push(index);
      times.push(span.movie + (cts - span.start) / scale);
      ends.push(span.movie + (Math.min(span.end, cts + duration) - span.start) / scale);
      decoderTimes.push((cts - offset) / scale);
    }
    if (visible.length > before) mediaDuration += ends[ends.length - 1] - times[before];
  }
  if (!visible.length || !(mediaDuration > 0)) return null;
  if (nextFrame < sampleCount) recordGap(sampleCount);
  const pts = Float64Array.from(times);
  const source = Float64Array.from(decoderTimes);
  const count = pts.length;
  const legacyRate = sampleCount * scale / rawEnd;
  const duration = map?.duration ?? rawEnd / scale;
  const frameAt = (time: number) => Math.max(0, floorIndex(pts, time));
  return {
    count, sampleCount, hiddenRanges, duration, fps: count / mediaDuration, pts, decodeToFrame,
    videoWindows: map?.windows,
    audioWindows: audioMaps.map(m => m?.windows),
    canCopy: edits.length <= 1 && audioTracks.every(track => (track.edits?.length ?? 0) <= 1) &&
      count === sampleCount && pts[0] === 0 &&
      Math.abs(ends[count - 1] - (rawEnd - offset) / scale) < 1e-9,
    tick: 1 / scale, lastEnd: ends[count - 1],
    frameToDecode: Int32Array.from(visible),
    frameAt,
    timeAt: (frame: number) => frame >= count ? duration : pts[Math.max(0, frame)],
    midpoint: (frame: number) => {
      const i = Math.min(count - 1, Math.max(0, frame));
      return (pts[i] + Math.min(ends[i], pts[i + 1] ?? duration)) / 2;
    },
    // Preserve old sidecars' physical picture, even with reordered B frames.
    legacyFrame(frame: number, fps: number) {
      const oldIndex = Math.min(order.length - 1, Math.round(frame * legacyRate / fps));
      const mapped = decodeToFrame[order[oldIndex]];
      return mapped >= 0 ? mapped : null;
    },
    decoderTime: (time: number) => source[frameAt(time)],
    movieTime(time: number) {
      // WebCodecs timestamps may be truncated to integer microseconds.
      const i = floorIndex(source, time + 0.000001);
      return i >= 0 && Math.abs(source[i] - time) <= 0.0000011 ? pts[i] : null;
    },
  };
}

export type VideoTimeline = NonNullable<ReturnType<typeof buildVideoTimeline>>;
const cache = new WeakMap<File, Promise<VideoTimeline | null>>();

// mp4box 对 QuickTime/.MOV 里的私有 / 元数据 atom 会用 console.error 抛 "Invalid box type"。
// 这对抽帧无害 (视频轨样本照常解析,真失败时我们用 parseFailed 兜底切 <video>),
// 但 console.error 会在 Next dev 弹红色 Console Error 浮层吓人。把这一条降级到 debug,
// 其余 mp4box 错误原样透传。模块级只打一次补丁。
function configureParser(Log: typeof import('mp4box').Log) {
  const orig = Log.error.bind(Log);
  const patched = Log as typeof Log & { __fcPatched?: boolean };
  if (!patched.__fcPatched) {
    patched.__fcPatched = true;
    Log.error = (module, msg, isofile) => {
      if (typeof msg === 'string' && msg.includes('Invalid box type')) {
        Log.debug(module, msg);
        return;
      }
      orig(module, msg, isofile);
    };
  }
}

/** Read sample tables only. appendBuffer returns the next byte needed, skipping mdat. */
async function readTables(file: File, trackNumber: number): Promise<VideoTimeline | null> {
  if (!/\.(mov|mp4|m4v)$/i.test(file.name) && !/^video\/(mp4|quicktime)$/.test(file.type)) return null;
  const { createFile, Log } = await import('mp4box');
  configureParser(Log);
  const parser = createFile();
  // A few minutes of multichannel PCM can have tens of millions of samples.
  // Building an object per audio sample exhausts a browser tab before onReady.
  // The video clock only needs the audio edit lists, which stay on the tracks.
  const buildTrack = parser.buildTrakSampleLists.bind(parser);
  parser.buildTrakSampleLists = track => {
    if (track.mdia.hdlr.handler !== 'soun') return buildTrack(track);
    track.samples = [];
    track.samples_duration = 0;
    track.samples_size = 0;
  };
  let ready = false;
  let result: VideoTimeline | null = null;
  parser.onReady = info => {
    ready = true;
    const track = info.videoTracks[trackNumber - 1];
    if (!track || info.isFragmented) return;
    result = buildVideoTimeline(parser.getTrackSamplesInfo(track.id), track.timescale, info.timescale, track.edits, info.audioTracks);
  };
  let pos = 0;
  while (!ready && pos < file.size) {
    const chunk = Object.assign(await file.slice(pos, pos + 256 * 1024).arrayBuffer(), { fileStart: pos });
    const next = parser.appendBuffer(chunk);
    if (!(next > pos)) break;
    pos = next;
  }
  return result;
}

export function readVideoTimeline(file: File, trackNumber = 1): Promise<VideoTimeline | null> {
  const cached = trackNumber === 1 && cache.get(file);
  if (cached) return cached;
  const pending = readTables(file, trackNumber).catch(() => null);
  if (trackNumber === 1) cache.set(file, pending);
  return pending;
}

// Some containers start the video track after the audio. Hold the first picture
// over that gap without shifting any later frames, captions or sound.
export function frameSampleTime(timeline: VideoTimeline | null, time: number, firstTimestamp: number) {
  return timeline ? timeline.decoderTime(time) + .000001 : Math.max(time, firstTimestamp);
}

/** Only decoder seeks use this clock. Keep labels and player seeks on movie time. */
export async function videoSampleClock(file: File, track: Pick<import('mediabunny').InputVideoTrack, 'number' | 'getFirstTimestamp'>) {
  const timeline = await readVideoTimeline(file, track.number);
  const first = timeline ? 0 : await track.getFirstTimestamp();
  return (time: number) => frameSampleTime(timeline, time, first);
}
