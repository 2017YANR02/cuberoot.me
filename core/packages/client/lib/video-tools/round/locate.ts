// Motion samples are differences ending at i / hz. A start looks like a
// quiet mat followed by hands lifting, a stop like the reverse.
export const hz = 25;
interface Attempt { duration: number; stop?: number }
interface Path { stop: number; weight: number; previous?: Path }

export function locate(motion: number[], cuts: number[], attempts: Attempt[]) {
  const mean = (i: number, j: number) => {
    let sum = 0, count = 0;
    for (let k = Math.max(1, i); k < Math.min(j, motion.length); k++) {
      sum += motion[k];
      count++;
    }
    return count ? sum / count : 0;
  };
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
        const lift = mean(j + 1, j + 6) - mean(j - 4, j + 1);
        const drop = mean(i - 3, i + 1) - mean(i + 2, i + 6);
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
