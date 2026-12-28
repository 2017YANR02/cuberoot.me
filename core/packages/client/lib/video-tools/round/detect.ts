import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import { sceneCutTime } from './timing';
import { hz, locate } from './locate';
import { bounds, parseScore, type Clip, type Source } from './project';

function* times({ timeline, duration }: Source) {
  for (let i = 0; i / hz < duration; i++) {
    yield timeline ? timeline.decoderTime(i / hz) + .000001 : i / hz;
  }
}

async function scan(source: Source, signal: AbortSignal, progress: (time: number) => void) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(source.file) });
  const motion: number[] = [], cuts: number[] = [];
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('Missing video');
    const width = 64, height = 36;
    const sink = new CanvasSink(track, { width, height, fit: 'fill', poolSize: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const last = new Uint8Array(width * height);
    for await (const frame of sink.canvasesAtTimestamps(times(source))) {
      signal.throwIfAborted();
      if (!frame) { motion.push(0); continue; }
      ctx.drawImage(frame.canvas, 0, 0);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      let energy = 0, changed = 0;
      for (let k = 0; k < last.length; k++) {
        const gray = (pixels[k * 4] + 2 * pixels[k * 4 + 1] + pixels[k * 4 + 2]) >> 2;
        const diff = Math.abs(gray - last[k]);
        last[k] = gray;
        if (diff > 24) changed++;
        // Favour the table over the background and spectators.
        if (k >= width * 21 && k < width * 34 && k % width >= 8 && k % width < 56) energy += diff;
      }
      if (motion.length && changed > last.length * .32) {
        cuts.push(sceneCutTime(source.timeline, frame.timestamp, motion.length / hz));
      }
      motion.push(!motion.length || changed > last.length * .32 ? 0 : energy / (48 * 13));
      if (motion.length % hz === 0) progress(motion.length / hz);
    }
    return { motion, cuts };
  } finally { input.dispose(); }
}

// Never replace hand edits or caption timings. Shared recordings are decoded
// once, with all the known times constraining the same ordered search.
export async function detectStops(clips: Clip[], signal: AbortSignal, progress: (percent: number) => void) {
  const groups = new Map<Source, number[]>();
  clips.forEach(({ source }, i) => {
    if (!groups.has(source)) groups.set(source, []);
    groups.get(source)!.push(i);
  });
  const total = [...groups.keys()].reduce((sum, source) => sum + source.duration, 0);
  const result = clips.slice();
  let done = 0;
  for (const [source, indices] of groups) {
    signal.throwIfAborted();
    const attempts = indices.map(i => ({ duration: parseScore(clips[i].score)?.raw ?? 0, stop: clips[i].stop }));
    if (attempts.some(a => a.stop == null && a.duration > 0)) {
      const { cuts, motion } = await scan(source, signal, time => progress(Math.min(99, Math.floor((done + time) * 100 / total))));
      const stops = locate(motion, cuts, attempts);
      if (stops) indices.forEach((index, j) => {
        const clip = clips[index];
        if (clip.stop != null) return;
        const stop = stops[j];
        const detected = { ...clip, stop, estimated: true };
        const { start, from, to } = bounds(detected, index === clips.length - 1);
        // Avoid repeating the adjacent attempt or crossing a camera cut.
        const before = j ? (stops[j - 1] + start) / 2 : 0;
        const after = j + 1 < stops.length ? (stop + stops[j + 1] - attempts[j + 1].duration) / 2 : source.duration;
        result[index] = { ...detected, from: Math.max(from, before, cuts.findLast(t => t <= start) ?? 0),
          to: Math.min(to, after, cuts.find(t => t > stop) ?? source.duration) };
      });
    }
    done += source.duration;
  }
  return result;
}
