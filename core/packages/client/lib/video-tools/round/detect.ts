import { scanFilm } from './scan-film';
import { locate } from './locate';
import { bounds, parseScore, type Clip, type Source } from './project';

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
      const { cuts, motion } = await scanFilm({ kind: 'stops', file: source.file, duration: source.duration }, signal, time => progress(Math.min(99, Math.floor((done + time) * 100 / total))));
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
