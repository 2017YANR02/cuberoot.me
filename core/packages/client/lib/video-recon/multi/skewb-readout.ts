import { viewpoint } from './camera-fit';
import { applyTurn, type Vec3 } from './geometry';
import { dot } from './projection';
import { bases, emission, rotations, type SkewbFrame, type SkewbTrace } from './skewb-search';

function measure(appearance: Float32Array, state: Uint8Array) {
  const mass = new Float32Array(6);
  let support = 0,
    hits = 0;
  for (let j = 0; j < 30; j++) {
    let top = 0,
      sum = 0;
    for (let k = 0; k < 6; k++) {
      const x = appearance[j * 6 + k];
      sum += x;
      top = Math.max(top, x);
    }
    if (!top) continue;
    const purity = top / sum,
      present = appearance[j * 6 + state[j]];
    support += top * purity;
    hits += present * purity;
    mass[state[j]] += present * purity;
  }
  const labels = mass.filter((m) => m > 0.35).length;
  return { support, hits, fit: hits / Math.max(0.000001, support), labels };
}

// For each state, test all 24 holds. Even when comparing to a neighbouring
// state, allow a change of grip and a small change in the fitted outline.
function evidence(trace: SkewbTrace, timing: boolean) {
  return trace.states.map((segment) => {
    const states = rotations.map((r) => applyTurn(segment.state, r));
    const data = trace.rows.map((list, i) => {
      let score = -Infinity,
        index = 0,
        rotation = 0;
      for (let k = 0; k < list.length; k++) {
        const v = list[k];
        for (let a = 0; a < states.length; a++) {
          const q = v.score + emission(v, states[a]) - (k === trace.views[i] ? 0 : timing ? 0.5 : 1.25);
          if (q > score) {
            score = q;
            index = k;
            rotation = a;
          }
        }
      }
      const pose = list[index].pose;
      return { score, pose, rotation, ...measure(pose.appearance, states[rotation]) };
    });
    return { ...segment, data };
  });
}
type Band = ReturnType<typeof evidence>[number];
type Reading = Band['data'][number];
const visible = (v: Reading) => v.fit > 0.64 && v.support > 2;

// A soft cost during boundary fitting and a hard check before returning
// results must use the same minima, including both endpoint conditions.
function deficiencies(
  peak: Reading,
  labels: number,
  valid: number,
  left: number,
  right: number,
  first: boolean,
  last: boolean,
) {
  let count = 0;
  if (!valid || labels < 2) count++;
  if (peak.fit < 0.59 || peak.support < 2.8) count++;
  if (first && (right < 0.6 || valid < 2 || peak.fit < 0.77 || peak.support < 3.8)) count++;
  if (last && (left < 0.46 || valid < 2 || peak.fit < 0.76 || peak.support < 3.8)) count++;
  return count;
}

/** Fit the boundaries jointly, with one ordered interval per physical
 * state. Prefer motion at the cut and a distinctive observation on both
 * sides, while allowing fast consecutive turns and irregular sample times. */
function boundaries(raw: SkewbFrame[], bands: Band[], fast: boolean, small: boolean, timing: boolean) {
  // With only one or two clean frames per state, give the strongest
  // full-colour observation more weight when choosing turn boundaries.
  const qualityWeight = fast && !small ? 6 : 2.1;
  const n = raw.length;
  const speed = bands
    .slice(1, -1)
    .map((b) => raw[b.to].time - raw[b.from].time)
    .sort((a, b) => a - b);
  const typical = Math.min(0.68, Math.max(0.09, speed[Math.floor(speed.length * 0.55)] ?? 0.15));
  const place = bands.map(() => new Float32Array(n).fill(-Infinity));
  const prev = bands.map(() => new Uint16Array(n));
  for (let k = 0; k < bands.length; k++) {
    const b = bands[k],
      left = bands[k - 1],
      right = bands[k + 1];
    const lo = Math.max(k, b.from - 15),
      hi = Math.min(n, b.to + 15);
    const start = raw[b.from].time,
      stop = raw[b.to - 1].time;
    for (let i = lo; i < hi; i++) {
      if (k === 0 && i > 0) break;
      const prior = k === 0 ? 0 : place[k - 1][i - 1];
      if (prior === -Infinity) continue;
      let valid = 0,
        labels = 0,
        peak = b.data[i];
      let sum = prior + Math.min(1, raw[i].motion / 0.26) * 1.45;
      let l = -Infinity,
        r = -Infinity,
        quality = 0;
      for (let j = i; j < hi; j++) {
        const v = b.data[j],
          t = raw[j].time;
        const outside = Math.max(0, start - t, t - stop);
        sum += v.score - (timing ? 0 : 0.25 * (outside / typical) ** 2);
        l = Math.max(l, v.score - (left?.data[j].score ?? -Infinity));
        r = Math.max(r, v.score - (right?.data[j].score ?? -Infinity));
        quality = Math.max(quality, Math.min(v.fit, v.support / 6));
        const gap = (raw[j + 1]?.time ?? t + 0.034) - raw[i].time;
        const spacing = left && right ? 2.2 * Math.max(0, 1 - gap / (typical * 0.43)) ** 2 : 0;
        const novelty = Math.max(-1, Math.min(1, l, r));
        // Low-resolution outlines often leave a choice of adjacent
        // boundaries. Prefer one that captures actual visible stickers.
        // The independent rejection thresholds below still apply.
        let penalty = 0;
        if (small) {
          if (visible(v)) {
            valid++;
            labels = Math.max(labels, v.labels);
          }
          if (v.hits * v.fit > peak.hits * peak.fit) peak = v;
          penalty = deficiencies(peak, labels, valid, l, r, !left, !right);
        }
        const score = sum - spacing + novelty * 1.3 + quality * qualityWeight - 3 * penalty;
        if (score > place[k][j]) {
          place[k][j] = score;
          prev[k][j] = i;
        }
      }
    }
  }
  const choice = new Uint16Array(n);
  for (let j = n - 1, k = bands.length - 1; k >= 0; k--) {
    const i = prev[k][j];
    choice.fill(k, i, j + 1);
    j = i - 1;
  }
  return choice;
}

function verify(raw: SkewbFrame[], trace: SkewbTrace, timing: boolean) {
  const bands = evidence(trace, timing);
  const choice = boundaries(raw, bands, trace.fast, trace.small, timing);
  const timeline = raw.map((_, i) => bands[choice[i]].data[i]);
  // A cut to another scramble can look like a single long ending.
  // Three consecutive clear, nonadjacent state matches contradict that
  // interpretation even when the final frame itself looks solved.
  let conflict = 0;
  for (let i = 0; i < timeline.length; i++) {
    const k = choice[i],
      current = timeline[i];
    const inconsistent = bands.some(
      (b, j) =>
        Math.abs(j - k) > 1 &&
        b.data[i].fit > 0.8 &&
        b.data[i].support > 3 &&
        b.data[i].score > current.score + 1.5,
    );
    conflict = inconsistent ? conflict + 1 : 0;
    if (conflict >= 3) return;
  }
  const support = timeline.reduce((sum, t) => sum + t.support, 0);
  const fit = timeline.reduce((sum, t) => sum + t.hits, 0) / Math.max(0.000001, support);
  const coverage = timeline.filter((t) => visible(t) && t.pose.score > 1.05).length / raw.length;
  if (coverage < 0.7 || fit < 0.75) return;
  const states = bands.map(({ turn }, k) => {
    const previous = bands[k - 1],
      next = bands[k + 1];
    const lo = choice.indexOf(k),
      hi = choice.lastIndexOf(k) + 1;
    let peak = lo,
      labels = 0,
      valid = 0;
    let left = -Infinity,
      right = -Infinity,
      advantage = 0,
      clear = false;
    for (let i = lo; i < hi; i++) {
      const t = timeline[i],
        best = timeline[peak];
      if (t.hits * t.fit > best.hits * best.fit) peak = i;
      if (visible(t)) {
        labels = Math.max(labels, t.labels);
        valid++;
      }
      const x = t.score - (previous?.data[i].score ?? -Infinity);
      const y = t.score - (next?.data[i].score ?? -Infinity);
      left = Math.max(left, x);
      right = Math.max(right, y);
      advantage += x;
      if (x > 1.2 && t.fit > 0.78 && t.support > 4) clear = true;
    }
    return { turn, lo, hi, left, right, peak, labels, valid, advantage, clear, best: timeline[peak] };
  });
  // The terminal state was assumed by the reverse pass. Independently
  // require colour, shape and a settled observation after the last cut.
  const start = states[0],
    end = states[states.length - 1];
  if (states.some((s) => deficiencies(s.best, s.labels, s.valid, s.left, s.right, s === start, s === end))) return;
  if (!raw.slice(end.lo + 1).some((f) => f.motion < 0.16)) return;
  if (states.length <= 3 && (fit < 0.9 || coverage < 0.9 || start.right < 2 || end.left < 2)) return;
  const steps = [];
  let strong = 0;
  for (let i = 1; i < states.length; i++) {
    const before = states[i - 1],
      after = states[i],
      turn = after.turn!;
    const weak = Math.min(before.right, after.left);
    if (weak < -0.32 || before.right + after.left < 0.68) return;
    if (weak > 0.24) strong++;
    // Never simplify a visible correction. A pair that could instead be
    // a whole-puzzle tumble needs stronger evidence or we abstain.
    if (turn.inverse === states[i + 1]?.turn?.token && (after.left < 2.5 || after.advantage < 4 || !after.clear))
      return;
    let motion = 0;
    for (let j = Math.max(before.lo, after.lo - 2); j < Math.min(after.hi, after.lo + 3); j++)
      motion = Math.max(motion, raw[j].motion);
    if (motion < 0.058) return;
    steps.push({
      turn,
      from: raw[after.lo - 1].index,
      to: raw[after.lo].index,
      gain: after.left,
      historyGain: before.right,
      inferredTiming: trace.small || weak <= 0.24,
      fit: after.best.fit,
    });
  }
  if (strong < 0.68 * steps.length) return;
  const views = timeline.map(({ pose, rotation, fit }) => {
    // The reported trajectory uses fixed UFR. Rotate each camera basis
    // back into those same axes before exposing the diagnostic overlay.
    const axes = bases[rotation];
    const local = (v: Vec3): Vec3 => [dot(v, axes[0]), dot(v, axes[1]), dot(v, axes[2])];
    const view = viewpoint({ ...pose, right: local(pose.right), up: local(pose.up), toward: local(pose.toward) });
    return { view, fit };
  });
  return { steps, coverage, fit, views, anchor: raw[end.peak].index, finishScore: end.best.fit };
}

// A distant outline can shift a boundary several frames. Once the
// physical order has passed every check, refit its timestamps without
// the previous timing prior. Keep the refit only if it still passes.
export function readSkewb(raw: SkewbFrame[], trace: SkewbTrace) {
  const checked = verify(raw, trace, false);
  if (!checked || !trace.small) return checked;
  return verify(raw, trace, true) ?? checked;
}
