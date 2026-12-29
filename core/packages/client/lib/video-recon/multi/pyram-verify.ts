import { applyTurn, type Turn } from './geometry';
import type { Observation } from './pyram-observation';
import type { Context } from './pyram-search';
import type { Sequence } from './pyram-align';
import { angle, type Pose } from './pyram-pose';
import { tipValues } from './pyram-tips';

// A sudden orientation jump can substitute a 120-degree symmetry
// for a real layer turn. Flag an individual jump even in a smooth clip.
export const MAX_STEP_ANGLE = 1.32;
// A cut can jump from one resting position to another while the same
// face remains in shot. A tiny tip cannot explain a wholesale colour
// change between two otherwise stationary samples.
export function unexpectedJump(
  change: number[],
  steps: { index: number; token: string }[],
  start: number,
  end: number,
) {
  return change.some(
    (d, i, a) =>
      d > 0.56 &&
      i > start &&
      i < end &&
      a[i - 1] < 0.04 &&
      a[i + 1] < 0.04 &&
      !steps.some((s) => s.index === i && d < 0.86 && (s.token[0] < 'a' || d < 0.65)),
  );
}

// When an occluding hand leaves one cap visible, a pose estimate may
// jump away by a tetrahedral symmetry and then jump straight back.
// Require actual colour motion to support two opposite turns with
// such large simultaneous changes in apparent camera angle.
export function unstableCorrection(
  change: number[],
  a: { token: string; index: number; jump: number } | undefined,
  b: { token: string; index: number; jump: number } | undefined,
) {
  return (
    !!a &&
    !!b &&
    a.token[0] === b.token[0] &&
    a.token !== b.token &&
    Math.min(a.jump, b.jump) > 0.58 &&
    Math.max(change[a.index], change[b.index]) < 0.42
  );
}

interface Readout {
  value: Float32Array;
  mass: number;
  palette: number[];
}
function readUnused(p: Pose, frame: Observation, model: Context['model']): Readout {
  const { x, y, scale, cells } = p.seed,
    r = model.masks[p.spin];
  const { width: w, height: h, ink } = frame;
  const colors = new Float32Array(144);
  const palette = [0, 0, 0, 0];
  const toOriginal = new Uint8Array(36);
  for (let i = 0; i < 36; i++) toOriginal[r[i]] = i;
  let mass = 0;
  for (let i = 0; i < cells.length; i += 10) {
    const slot = toOriginal[cells[i]],
      amt = Math.min(1, cells[i + 1] * 1.35);
    const cx = cells[i + 2],
      cy = cells[i + 3];
    // Different subpoints from the seven proposal taps. Pixel quantisation
    // can still make neighbouring samples coincide on small stickers.
    for (let k = 0; k < 3; k++) {
      const j = i + 4 + k * 2,
        t = i + 4 + ((k + 1) % 3) * 2;
      const ax = cells[j],
        ay = cells[j + 1],
        bx = cells[t],
        by = cells[t + 1];
      for (let m = 0; m < 4; m++) {
        const a = m === 0 ? 0.57 : m === 1 ? 1.19 : m === 2 ? 0.75 : 0.31;
        const b = m < 2 ? 0 : m === 2 ? 0.31 : 0.75;
        const px = Math.floor(x + scale * (cx + (ax - cx) * a + (bx - cx) * b));
        const py = Math.floor(y + scale * (cy + (ay - cy) * a + (by - cy) * b));
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const v = ink[py * w + px];
        if (v < 32) continue;
        const q = (amt * (v >> 4)) / 180;
        colors[slot * 4 + (v & 15)] += q;
        palette[v & 15] += q;
        mass += q;
      }
    }
  }
  return { value: colors, mass, palette };
}
function match(obs: Readout, state: Uint8Array) {
  let score = 0;
  for (let i = 0; i < 36; i++) score += obs.value[4 * i + state[i]];
  return score;
}
function bodyMatch(obs: Readout, state: Uint8Array) {
  let score = 0;
  for (let i = 3; i < 24; i += 6) for (let j = i; j < i + 3; j++) score += obs.value[4 * j + state[j]];
  for (let i = 24; i < 36; i++) score += obs.value[4 * i + state[i]];
  return score;
}
function revert(s: Uint8Array, t: Turn): Uint8Array {
  return Uint8Array.from(t.to, (k) => s[k]);
}
// A blind result can always "explain" a missed move by changing the
// inferred setup. Transport the observed sticker colours through the
// chosen trajectory and check the alternative of an extra main turn.

function findMissing(
  ctx: Context,
  reads: Readout[],
  states: Uint8Array[],
  schedule: Turn[][],
  prefix: number,
) {
  const { frames } = ctx;
  const history = new Float32Array(144),
    scratch = new Float32Array(144);
  const recent = new Float32Array(144);
  const main = ctx.puzzle.turns.filter((t) => !t.rotation && !t.setupOnly && t.token[0] < 'a');
  let missing: { turn: Turn; index: number; gain: number } | undefined;
  for (let k = 0; k + 1 < reads.length; k++) {
    for (const op of schedule[k]) {
      for (const a of [history, recent]) {
        for (let j = 0; j < 36; j++) for (let c = 0; c < 4; c++) scratch[op.to[j] * 4 + c] = a[j * 4 + c];
        a.set(scratch);
      }
    }
    const decay = k ? Math.exp((frames[prefix + k - 1].time - frames[prefix + k].time) / 0.19) : 1;
    for (let j = 0; j < 144; j++) {
      history[j] += reads[k].value[j];
      recent[j] = recent[j] * decay + reads[k].value[j];
    }
    if (schedule[k + 1].length) continue;
    const state = states[k];
    for (const turn of main) {
      let gain = 0,
        local = 0;
      for (const j of turn.spins[0].slots) {
        const pos = 4 * j + state[j],
          alt = 4 * j + state[turn.to[j]];
        gain += history[alt] - history[pos];
        local += recent[alt] - recent[pos];
      }
      gain = Math.min(gain, local);
      if (gain > 0.5 && gain > (missing?.gain ?? 0)) missing = { turn, index: prefix + k + 1, gain };
    }
  }

  return missing;
}
// A hidden tip can turn before its first clear view. When the input
// supplies no setup, require evidence of each unchanged offset before
// its own main layer moves. Require at least a glimpse during the opening
// and use the first few turns to confirm it before a layer hides it.

function missingOpeningTip(
  frames: Observation[],
  rows: Sequence['rows'],
  reads: Readout[],
  steps: { token: string; index: number; center: number }[],
  prefix: number,
) {
  const firstMain = steps.find((s) => s.token[0] < 'a');
  const tip = new Float32Array(12);
  for (let axis = 0; axis < 4; axis++) {
    if (steps.some((s) => s.token[0] === 'ulrb'[axis])) continue;
    const bound = steps.find((s) => s.token[0] === 'ULRB'[axis])?.index ?? Infinity;
    const until = firstMain ? firstMain.center + 0.4 : (steps[0]?.center ?? frames[prefix].time);
    const k = axis * 3;
    let aligned = 0,
      left = 0,
      right = 0,
      conflict = 0;
    let glimpses = 0,
      clearBeforeMain = false;
    for (let i = 0; i < reads.length && prefix + i < bound && frames[prefix + i].time < until; i++) {
      tipValues(reads[i].value, rows[i].state, axis, tip);
      // One stray pixel or a different colour on this tip cannot
      // establish its early orientation. Require a clear sample or
      // repeats at distinct times, then confirm the offset below.
      if ((!firstMain || prefix + i < firstMain.index) && tip[k] > 0) {
        glimpses++;
        if (tip[k] > 0.1) clearBeforeMain = true;
      }
      aligned += tip[k];
      left += tip[k + 1];
      right += tip[k + 2];
      conflict = Math.max(conflict, Math.max(left, right) - aligned);
    }
    if (
      (!clearBeforeMain && glimpses < 2) ||
      aligned < 0.4 ||
      aligned < 1.35 * Math.max(left, right) ||
      conflict > 0.33
    )
      return true;
  }

  return false;
}

/** Score the replay at twelve additional cap positions. For each turn,
 * propagate both a missing turn and its opposite through the surrounding
 * frames on both sides. These margins compare physical colour evidence,
 * not just whether applying the proposed turns happens to finish solved. */
export function validation(ctx: Context, q: Sequence, blind: boolean) {
  const { rows, changes, start } = q;
  const { frames } = ctx;
  const reads = rows.map((r) => readUnused(r.pose, frames[r.index], ctx.model));
  const prefix = rows[0].index;
  const states: Uint8Array[] = [];
  const fit: number[] = [];
  const schedule = rows.map(() => [] as Turn[]);
  for (const { turn, index } of changes) schedule[index - prefix]?.push(turn);
  let current = start,
    correct = 0,
    total = 0,
    coverage = 0;
  for (let i = 0; i < rows.length; i++) {
    for (const t of schedule[i]) current = applyTurn(current, t);
    states.push(current);
    const r = reads[i];
    const m = match(r, current);
    fit.push(m / Math.max(0.1, r.mass));
    correct += m;
    total += r.mass;
    if (r.mass > 2 && fit[i] > 0.63) coverage++;
  }
  const missing = blind ? findMissing(ctx, reads, states, schedule, prefix) : undefined;
  const steps = changes.map(
    ({ turn, index, gain, ambiguous, visibleBefore = index - 1, visibleAfter = index }) => {
      const k = index - prefix;
      const earlier = index > prefix ? index - 1 : index;
      const center = (frames[index].time + frames[earlier].time) * 0.5;
      const advance = states[k],
        prior = states[Math.max(k - 1, 0)];
      let left = applyTurn(prior, turn),
        right = revert(advance, turn);
      let otherLeft = revert(prior, turn),
        otherRight = applyTurn(advance, turn);
      let bodyBefore = 0,
        bodyAfter = 0;
      let v1 = 0,
        v2 = 0,
        m1 = 0,
        m2 = 0,
        localHold = 0,
        localReverse = 0;
      for (let j = k - 1; j >= 0; j--) {
        const age = center - frames[prefix + j].time;
        if (age > 0.5) break;
        const r = reads[j],
          weight = Math.exp(-age / 0.19),
          trueMass = match(r, states[j]);
        if (turn.token[0] < 'a') bodyBefore += weight * (bodyMatch(r, states[j]) - bodyMatch(r, left));
        v1 += weight * (trueMass - match(r, left));
        m1 += weight * (trueMass - match(r, otherLeft));
        if (j === k - 1) {
          localHold = v1;
          localReverse = m1;
        }
        for (let s = schedule[j].length - 1; s >= 0; s--) {
          left = revert(left, schedule[j][s]);
          otherLeft = revert(otherLeft, schedule[j][s]);
        }
      }
      for (let j = k; j < rows.length; j++) {
        const age = frames[prefix + j].time - center;
        if (age > 0.5) break;
        const r = reads[j],
          weight = Math.exp(-age / 0.19),
          trueMass = match(r, states[j]);
        if (turn.token[0] < 'a') bodyAfter += weight * (bodyMatch(r, states[j]) - bodyMatch(r, right));
        v2 += weight * (trueMass - match(r, right));
        m2 += weight * (trueMass - match(r, otherRight));
        if (j === k) {
          localHold += v2;
          localReverse += m2;
        }
        for (const s of schedule[j + 1] ?? []) {
          right = applyTurn(right, s);
          otherRight = applyTurn(otherRight, s);
        }
      }
      const before = Math.max(0, k - 1),
        after = Math.min(rows.length - 1, k);
      const margin = Math.min(v1 + v2, m1 + m2);
      return {
        token: turn.token,
        ambiguous,
        visibleBefore,
        visibleAfter,
        span: frames[visibleAfter].time - frames[visibleBefore].time,
        index,
        gain,
        jump: angle(rows[before].pose.verts, rows[after].pose.verts, [0, 1, 2, 3]),
        margin,
        local: v1 + v2 <= m1 + m2 ? localHold : localReverse,
        bodyBefore,
        bodyAfter,
        before: v1,
        after: v2,
        fit: (fit[before] + fit[after]) * 0.5,
        center,
      };
    },
  );
  const missingTip = blind && missingOpeningTip(frames, rows, reads, steps, prefix);
  const terminal = reads.at(-1)!,
    first = reads[0];
  const visible = (r: Readout) => r.palette.filter((x) => x > 0.3).length;
  // Verify both ends over the observed hold, bounded by the nearest turn.
  // A dropped puzzle often shows two faces before coming to rest on one.
  const firstStep = (steps[0]?.index ?? prefix + 1) - prefix;
  const lastStep = (steps.at(-1)?.index ?? prefix + rows.length - 1) - prefix;
  let initial = 0,
    count = 0,
    lastColors = visible(terminal);
  for (let i = 0; i < firstStep && frames[prefix + i].time - frames[prefix].time <= 0.16; i++) {
    initial += fit[i] * reads[i].mass;
    count += reads[i].mass;
  }
  for (let i = lastStep; i < reads.length; i++) {
    if (fit[i] > 0.86 && reads[i].mass > 3) lastColors = Math.max(lastColors, visible(reads[i]));
  }
  const begin = Math.min(fit[0] + 0.06, initial / Math.max(0.1, count));
  const finish = fit.at(-1)!;
  const transitions = rows.slice(1).map((q, i) => angle(q.pose.verts, rows[i].pose.verts, [0, 1, 2, 3]));
  const angle95 = transitions.sort((a, b) => a - b)[Math.floor(0.95 * transitions.length)];
  return {
    steps,
    fit,
    overall: correct / Math.max(1, total),
    coverage: coverage / rows.length,
    begin,
    finish,
    startMass: first.mass,
    endMass: terminal.mass,
    firstColors: visible(first),
    lastColors,
    angle95,
    missingTip,
    missing,
  };
}
