import { ticks } from './turn-signals';
import { manualCues, type ManualPlan, type TurnAlignment } from './manual-timing';

interface Signals {
  video?: { values: number[]; fps: number };
  audio?: Float64Array;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const square = (x: number) => x * x;

function evidence({ audio, video }: Signals, length: number) {
  const clicks = new Float32Array(length);
  let peaks = 0;
  if (audio) {
    for (let i = 3; i < audio.length - 1; i++) {
      const rise = audio[i] - (audio[i - 3] + audio[i - 2] + audio[i - 1]) / 3;
      if (audio[i] < -92 || audio[i] < audio[i - 1] || audio[i] < audio[i + 1]) continue;
      clicks[i] = clamp((rise - 2) / 6);
      if (clicks[i] > .25) peaks++;
    }
  }
  const frames = video?.values ?? [];
  const sorted = [...frames].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * .1)] ?? 0;
  // Slow turns and long pickups can occupy less than a fifth of the clip.
  const typical = sorted[Math.floor(sorted.length * .8)] ?? 0;
  const top = typical > Math.max(.035, floor * 1.3) ? typical : sorted[Math.floor(sorted.length * .93)] ?? 0;
  const visible = top > .035 && top > floor * 1.3;
  const audible = peaks >= Math.max(2, length / ticks);
  if (!visible && !audible) return;

  const activity = new Float64Array(length + 1);
  const visual = new Float32Array(length);
  const sound = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    if (visible && video) {
      const f = i * video.fps / ticks + .5;
      const j = Math.floor(f), a = frames[j] ?? 0, b = frames[j + 1] ?? a;
      visual[i] = clamp((a + (b - a) * (f - j) - .8 * floor) / (top - .8 * floor));
    }
    if (audible) {
      for (let j = -3; j <= 3; j++) sound[i] = Math.max(sound[i], (clicks[i + j] ?? 0) * (1 - Math.abs(j) / 4));
    }
    // Integrate active time. A quiet pause should use very little of the
    // solution, but retain a floor for occluded layers and quiet puzzles.
    const moving = Math.min(1, visual[i] * 1.6);
    const work = visible ? .04 + moving * (1 + sound[i]) : .35 + sound[i];
    activity[i + 1] = activity[i] + work;
  }
  const method = visible ? audible ? 'both' : 'video' : 'audio';
  return { method, activity, visual, sound } as const;
}

// Fit the known turns in order. Each row covers a narrow band around its
// share of active time, so long 7x7 solves do not need a moves × frames grid.
export function alignTurns(plan: ManualPlan, start: number, stop: number, signals: Signals): TurnAlignment | undefined {
  const length = Math.floor((stop - start) * ticks);
  const n = plan.stages.reduce((sum, s) => sum + s.moves.length, 0);
  if (!n || length < n * 3) return;
  const data = evidence(signals, length);
  if (!data) return;
  const { activity, visual, sound, method } = data;
  const rows: { lo: number; prev: Int32Array }[] = [];
  // Use the first sustained sticker motion to refine pickup when the
  // author hasn't timed it. Exclude the loud mat impact at the other end.
  const duration = stop - start;
  // Start just before the first sustained motion. A short solve may already
  // be turning at 100 ms, while a slow pickup can take most of a second.
  // Leave at least three timing bins per move plus the landing interval.
  const limit = Math.max(0, Math.min(1.5, duration - n * 3 / ticks - .08));
  let pickup = Math.min(.21, duration / (n + 1), limit);
  if (method !== 'audio') {
    const onset = visual.findIndex((v, i) => v > .35 && visual[i + 1] > .35 && visual[i + 2] > .35);
    if (onset >= 0 && onset <= limit * ticks) pickup = Math.max(0, (onset - 1) / ticks);
  }
  // A line break with no duration is a caption boundary, not a timing
  // constraint. Fit adjacent untimed stages together, then split for display.
  const stages: ManualPlan['stages'] = [];
  for (const stage of plan.stages) {
    const previous = stages.at(-1);
    if (previous && !previous.seconds && !stage.seconds) previous.moves.push(...stage.moves);
    else stages.push({ ...stage, moves: [...stage.moves] });
  }
  const cues = manualCues({ ...plan, stages, sync: undefined, pickup: plan.pickup ?? pickup, putdown: plan.putdown ?? .08 }, start, stop);
  const tick = (time: number) => Math.min(length, Math.round((time - start) * ticks));
  const first = tick(cues[0].start), last = tick(cues.at(-1)!.end);
  const gap = Math.min(3, Math.floor((last - first) / n));
  if (gap < 1) return;
  let costs = new Float64Array([0]), base = first;
  for (const [stage, cue] of cues.entries()) {
    const moves = stages[stage].moves;
    const weights = moves.map(move => /2'?$/.test(move) ? 1.4 : 1);
    const total = weights.reduce((a, b) => a + b, 0);
    const from = tick(cue.start), to = tick(cue.end);
    const unit = (activity[to] - activity[from]) / total;
    if (!(unit > 0)) return;
    let mass = activity[from], center = from;
    for (const [i, move] of moves.entries()) {
      const work = unit * weights[i];
      mass += work;
      // Chroma motion leads the final detent. Allow a short lag, bounded
      // in both work and time for very slow solves.
      const target = Math.min(activity[to], mass + Math.min(.25 * work, 3));
      // Center the search inside the motion, not in the following pause.
      while (center < to && activity[center] < mass - .35 * work) center++;
      let anchor = center;
      while (anchor < to && activity[anchor] < target) anchor++;
      const radius = Math.max(12, Math.min(60, Math.ceil((to - from) * 1.7 / total)));
      const lo = Math.max(first + gap * (rows.length + 1), center - radius, anchor - 2 * radius);
      const hi = Math.min(last - gap * (n - rows.length - 1), anchor + radius);
      if (hi < lo) return;
      const prev = new Int32Array(hi - lo + 1);
      const next = new Float64Array(prev.length);
      const rotation = /^[xyz]/.test(move);
      for (let j = lo; j <= hi; j++) {
        // A click can lag the visible turn. A whole-cube rotation may be
        // silent. Do not reward room noise during a visible standstill.
        const recent = ((visual[j - 1] ?? 0) + (visual[j - 3] ?? 0)) / 2;
        const click = rotation ? 0 : Math.max(sound[j] ?? 0, sound[j + 1] ?? 0);
        const reward = recent - .55 * (visual[j + 1] ?? 0) + click * (method === 'audio' ? 1 : recent);
        let best = Infinity;
        for (let k = base; k <= Math.min(j - gap, base + costs.length - 1); k++) {
          const error = (activity[j] - activity[k] - work) / work;
          const cost = costs[k - base] + .55 * square(error);
          if (cost < best) { best = cost; prev[j - lo] = k; }
        }
        next[j - lo] = best + .7 * square((activity[j] - target) / work) + .25 * square((j - anchor) / radius) - reward;
      }
      rows.push({ lo, prev });
      base = lo;
      costs = next;
    }
  }
  const best = Math.min(...costs);
  if (!Number.isFinite(best)) return;
  let j = base + costs.indexOf(best);
  const ends = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    ends[i] = start + j / ticks;
    j = rows[i].prev[j - rows[i].lo];
  }
  return { method, ends };
}
