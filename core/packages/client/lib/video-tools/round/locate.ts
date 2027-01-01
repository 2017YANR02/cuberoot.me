// Motion samples are differences ending at i / hz. A start looks like a
// quiet mat followed by hands lifting, a stop like the reverse.
export const hz = 25;
export const reviewLeadSeconds = .3;
interface Attempt { duration: number; stop?: number }
interface Path { stop: number; weight: number; previous?: Path }
export interface StopSignals { motion: number[]; cuts: number[]; turns: number[] }

function matMotion(motion: number[]) {
  const mean = (i: number, j: number) => {
    let sum = 0, count = 0;
    for (let k = Math.max(1, i); k < Math.min(j, motion.length); k++) {
      sum += motion[k];
      count++;
    }
    return count ? sum / count : 0;
  };
  return {
    lift: (i: number) => mean(i + 1, i + 6) - mean(i - 4, i + 1),
    drop: (i: number) => mean(i - 3, i + 1) - mean(i + 2, i + 6),
  };
}

export function locate(motion: number[], cuts: number[], attempts: Attempt[]) {
  const mat = matMotion(motion);
  // Keep only improving prefixes. Each attempt advances a cursor through
  // the preceding row so even a full recording takes O(frames * attempts).
  let paths: Path[] = [{ stop: 0, weight: 0 }];
  for (const { duration, stop } of attempts) {
    const row: Path[] = [];
    let cursor = 0, scene = 0;
    function consider(end: number, weight: number) {
      const start = end - duration;
      if (start < paths[0].stop - .00001) return;
      while (cursor + 1 < paths.length && paths[cursor + 1].stop <= start) cursor++;
      const previous = paths[cursor];
      const total = previous.weight + weight;
      if (!row.length || total > row[row.length - 1].weight) row.push({ stop: end, weight: total, previous });
    }
    if (stop != null) consider(stop, 0);
    else if (duration > 0) {
      for (let i = Math.ceil(duration * hz); i < motion.length; i++) {
        const start = i / hz - duration;
        while (cuts[scene] <= start) scene++;
        if (cuts[scene] <= i / hz) continue;
        const j = Math.round(start * hz);
        const lift = mat.lift(j);
        const drop = mat.drop(i);
        if (lift > .45 && drop > 1) consider(i / hz, Math.sqrt(lift * drop));
      }
    }
    if (!row.length) return;
    paths = row;
  }
  const stops = [];
  for (let path = paths[paths.length - 1]; path.previous; path = path.previous) stops.unshift(path.stop);
  return stops;
}

// A preview has no move list yet. Use the same mat signal as the round
// editor, and check for sustained sticker motion on both sides of the solve.
// The score is only a hint. Never trim to a duration on its own.
export function locateReview({ motion, cuts, turns }: StopSignals, duration: number, seconds?: number) {
  if (turns.length < 2 * hz || turns.length !== motion.length || !Number.isFinite(duration)) return;
  const high = turns.slice().sort((a, b) => a - b)[Math.floor(turns.length * .9)];
  if (!(high > 0)) return;
  const threshold = high * .15;
  // Ignore isolated flashes. Avoid cutting through pauses or picking one of
  // several attempts when the score and the visible motion disagree.
  const active = turns.map((value, i) => value > threshold &&
    (turns[i - 1] > threshold || turns[i + 1] > threshold));
  const first = active.indexOf(true), last = active.lastIndexOf(true);
  if (last - first < hz || active.filter(Boolean).length < (last - first) / 3 ||
      cuts.some(t => t > first / hz && t <= last / hz)) return;

  const stop = seconds && seconds > 0 && seconds <= duration
    ? locate(motion, cuts, [{ duration: seconds }])?.[0] : undefined;
  let start = (first - 1) / hz, end = last / hz;
  if (stop !== undefined && seconds) {
    const lift = stop - seconds;
    // A little extra movement is normal during pickup and after the stop.
    // A substantial second interval could be a different attempt.
    if (Math.abs(start - lift) > 1 || Math.abs(end - stop) > 1) return;
    start = lift;
    end = stop;
  } else if (!seconds) {
    // Without a score, only look for strong mat transitions next to the
    // outside edges. A pause or a hand change mid-solve is never an edge.
    const mat = matMotion(motion);
    const typical = motion.slice().sort((a, b) => a - b)[Math.floor(motion.length / 2)];
    function peak(from: number, to: number, score: (i: number) => number) {
      let best = Math.max(1, typical * 2), index: number | undefined;
      for (let i = Math.max(1, from); i <= Math.min(motion.length - 6, to); i++) {
        const value = score(i);
        if (value > best) { best = value; index = i; }
      }
      return index === undefined ? undefined : index / hz;
    }
    start = peak(first - 5, first + 3, mat.lift) ?? start;
    end = peak(last - 10, last + 5, mat.drop) ?? end;
  }
  // Check the solve duration before adding the lead-in. Keep the detected stop.
  const from = Math.max(0, start), to = Math.min(duration, end);
  if (to <= from || (seconds && to - from < seconds - .00001)) return;
  const clipStart = Math.max(0, from - reviewLeadSeconds);
  if (clipStart === 0 && to === duration) return;
  return { start: clipStart, end: to };
}
