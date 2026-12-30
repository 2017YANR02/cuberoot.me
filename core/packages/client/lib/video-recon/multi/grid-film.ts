import type { GridFrame } from './grid-observation';
import type { MultiResult } from './types';

// The full-resolution colour map is sparse outside the moving cube.
// Keep all 8 classification bits, including confidence. A marker is
// escaped as a run of length 1, so every byte can be round-tripped.
const RUN = 0xfc;
function pack(src: Uint8Array) {
  const data = new Uint8Array(src.length);
  let used = 0;
  for (let i = 0; i < src.length;) {
    const c = src[i];
    let end = i + 1;
    while (end < i + 255 && end < src.length && src[end] === c) end++;
    const n = end - i;
    if (used + 3 >= src.length) return src;
    if (n >= 4 || c === RUN) {
      data[used++] = RUN;
      data[used++] = n;
      data[used++] = c;
    } else {
      for (let j = 0; j < n; j++) data[used++] = c;
    }
    i = end;
  }
  return data.slice(0, used);
}

function unpack(src: Uint8Array, length: number) {
  if (src.length === length) return src;
  const output = new Uint8Array(length);
  for (let i = 0, j = 0; i < src.length;) {
    const c = src[i++];
    if (c !== RUN) output[j++] = c;
    else {
      const end = j + src[i++];
      output.fill(src[i++], j, end);
      j = end;
    }
  }
  return output;
}

/** Rewind-only history. The optical flow and border-fitting passes finish
 * with their own full frames. Only local colour votes need the older
 * pictures. Avoid retaining the decoded input through a closure. */
export function archiveGrid(frame: GridFrame) {
  const { width, height, time, candidates } = frame;
  const data = pack(frame.ink);
  const stored: GridFrame = {
    width, height, time, candidates, light: new Uint8Array(0),
    get ink() { return unpack(data, width * height); },
  };
  return { stored, bytes: data.byteLength };
}

/** Retain a contiguous suffix. Never bridge a dropped frame or throw away
 * the entire history just because its oldest frame no longer fits. */
export function createGridHistory(limit = 64 * 1024 * 1024) {
  const entries: ReturnType<typeof archiveGrid>[] = [];
  let bytes = 0;
  return {
    add(frame: GridFrame) {
      const entry = archiveGrid(frame);
      entries.push(entry);
      bytes += entry.bytes;
      while (bytes > limit) bytes -= entries.shift()!.bytes;
    },
    drain() {
      const frames = entries.map(entry => entry.stored);
      entries.length = 0;
      bytes = 0;
      return frames;
    },
  };
}

/** The sweep's motion windows are counted in 30 Hz samples. On regular
 * 24/25 fps video try the same windows by reusing the nearest observation.
 * Keep the original timestamps and lazy colour maps. Never bridge a missing
 * source frame or synthesize a new sticker observation. */
export function gridSearchIndices(frames: GridFrame[]) {
  if (frames.length < 2) return;
  const first = frames[0].time, last = frames.at(-1)!.time;
  const period = (last - first) / (frames.length - 1);
  if (!(period >= 1 / 26 && period <= 1 / 23)) return;
  if (frames.some((frame, i) => !Number.isFinite(frame.time) ||
    (i && Math.abs(frame.time - frames[i - 1].time - period) > .003))) return;
  const indices: number[] = [];
  let i = 0;
  const start = Math.round(first * 30);
  const ticks = Math.round(last * 30) - start;
  for (let tick = 0; tick <= ticks; tick++) {
    const time = (start + tick) / 30;
    if (i + 1 < frames.length && time > (frames[i].time + frames[i + 1].time) / 2) i++;
    indices.push(i);
  }
  if (indices[0] === 0 && indices.at(-1) === frames.length - 1) return indices;
}

/** Only a physically joined solution may replace the original partial.
 * A duplicated picture cannot by itself support an extra turn. */
export function restoreGridFrames(result: MultiResult | undefined, frames: GridFrame[], indices: number[]) {
  const d = result?.diagnostics;
  if (!result || result.status !== 'matched' || result.segment || result.additionalSegments?.length ||
    !d || (d.overlap ?? 0) < 4 || result.moves.length < 4 || d.intervals.length !== result.moves.length ||
    indices[d.anchor] === undefined) return;
  const intervals = d.intervals.map(row => ({
    ...row, from: indices[row.from], to: indices[row.to], peak: indices[row.peak],
  }));
  for (const [i, { from, to, peak }] of intervals.entries()) {
    const move = result.moves[i];
    if (!(from < to && from <= peak && peak <= to) || (i > 0 && from < intervals[i - 1].to) ||
      move.uncertain || move.start !== frames[from].time || move.end !== frames[to].time) return;
  }
  const track = d.track.filter((row, i) => !i || row.time !== d.track[i - 1].time);
  if (track.length > frames.length) return;
  return {
    ...result, frames: frames.length, coverage: track.filter(row => row.fit >= .56).length / frames.length,
    diagnostics: { ...d, version: 'grid-sweep-2-retimed', track, intervals, anchor: indices[d.anchor] },
  };
}
