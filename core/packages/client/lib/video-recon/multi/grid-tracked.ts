import { SIZE, STICKER_INNER } from '@cuberoot/puzzle-render-core/engine/define';
import { camera, type Viewpoint } from './camera-fit';
import { rigidOrientations } from './cube-geometry';
import { samplingCaps, spanEvidence, turnGain } from './evidence';
import { applyTurn, playTurns, type PuzzleGeometry, type Slot, type Turn, type Vec3 } from './geometry';
import { steadyCamera, traceVideo, type Track } from './motion';
import { imageChange, type Observation } from './pixels';
import { facing, project, rotate, type CameraPose } from './projection';
import { sameState } from './search';
import { mixedOpening } from './verification';
import type { MultiResult, VideoEvent } from './types';

function samplePoint({ center, vertices }: Slot, u: number, v: number): Vec3 {
  const coord = (i: number) =>
    center[i] + u * 0.5 * (vertices[1][i] - vertices[0][i]) + v * 0.5 * (vertices[3][i] - vertices[0][i]);
  return [coord(0), coord(1), coord(2)];
}

/** A fraction of a pixel shifts an oblique sticker across a seam on the
 * smaller grids. Refine the solved pose by comparing the coloured cap to
 * its border. Work in units of one sticker pitch for all cube orders. */
function refineSolvedGrid(puzzle: PuzzleGeometry, row: Track) {
  const {
    frame: { width, height, ink, light },
  } = row;
  const samples: { cap: Vec3; edge: Vec3; core?: Vec3; color: number }[] = [];
  const order = Number(puzzle.id[0]);
  const pitch = 3 / order;
  for (const [i, slot] of puzzle.slots.entries()) {
    if (facing(row.pose, slot.center, slot.normal) < 0.075) continue;
    for (const u of [-1, 1])
      for (const v of [-0.52, 0, 0.52]) {
        for (const [a, b] of [
          [u, v],
          [v, u],
        ]) {
          const point = (s: number) => samplePoint(slot, a * s, b * s);
          samples.push({
            cap: point(order < 5 ? 0.7 : 0.76),
            edge: point(SIZE / STICKER_INNER),
            core: order < 5 ? point(0.28) : undefined,
            color: puzzle.solved[i],
          });
        }
      }
  }
  // Bilinear interpolation lets a narrow sticker contribute to a pose
  // update even if none of its corners cross a pixel boundary.
  function sample(x: number, y: number, c: number) {
    x -= 0.5;
    y -= 0.5;
    const j = Math.floor(x),
      k = Math.floor(y);
    if (j < 0 || j >= width - 1 || k < 0 || k >= height - 1) return 0;
    const p = j + k * width;
    const gx = x - j,
      gy = y - k;
    const val = (t: number) => ((ink[t] & 15) === c ? 1 : (ink[t] & 15) < 6 ? -0.8 : 0) + light[t] / 720;
    return (
      (1 - gy) * ((1 - gx) * val(p) + gx * val(p + 1)) + gy * ((1 - gx) * val(p + width) + gx * val(p + width + 1))
    );
  }
  const score = (view: Viewpoint) => {
    const pose = camera(view);
    let total = 0;
    for (const { cap, edge, core, color } of samples) {
      const [x, y] = project(pose, cap),
        [u, v] = project(pose, edge);

      total += sample(x, y, color) - 0.72 * sample(u, v, color);
      if (core) {
        const [i, j] = project(pose, core);
        total += sample(i, j, color) * 0.85;
      }
    }
    return total;
  };
  let view = row.view,
    quality = score(view);
  if (order <= 4) {
    const candidates = [-1, 0, 1];
    for (const a of candidates)
      for (const b of candidates)
        for (const c of candidates)
          for (const size of candidates) {
            const test = {
              ...row.view,
              yaw: row.view.yaw + a * 0.046,
              pitch: row.view.pitch + b * 0.032,
              roll: row.view.roll + c * 0.04,
              scale: row.view.scale * (1 + 0.025 * size),
            };
            const value = score(test);
            if (value > quality) {
              quality = value;
              view = test;
            }
          }
  }
  const size = view.scale * pitch;
  const fields = ['x', 'y', 'yaw', 'pitch', 'roll', 'scale', 'perspective'] as const;
  for (let round = 0; round < 6; round++) {
    const step = 0.58 ** round;
    for (let pass = 0; pass < 2; pass++) {
      let changed = false;
      for (const field of fields) {
        const jump =
          (field === 'perspective'
            ? 0.009
            : field === 'scale'
              ? view.scale * 0.02
              : field === 'x' || field === 'y'
                ? size * 0.075
                : 0.027) * step;
        const base = view;
        for (const sign of [-1, 1]) {
          const proposal = { ...base, [field]: base[field] + sign * jump };
          const value = score(proposal);
          if (value > quality) {
            view = proposal;
            quality = value;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
  }
  return { ...row, view, pose: camera(view) };
}

interface Field {
  index: number;
  points: number[];
}

// Subsampled chroma can smear yellow onto a neighbouring white cap.
// Learn brightness separately on each plane, using only unambiguous
// observations from this clip. Never rely on an absolute white point.
function calibrateBrightness(track: Track[], puzzle: PuzzleGeometry, order: number) {
  const bins: number[][] = Array.from({ length: 36 }, () => []);
  const group = (f: Field, c: number) => Math.floor(f.index / (order * order)) * 6 + c;
  const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  for (let i = 0; i < track.length; i += Math.max(1, Math.floor(track.length / 64))) {
    const { ink, light } = track[i].frame;
    for (const f of visibleFields(puzzle, track[i]) ?? []) {
      const c = ink[f.points[4]] & 15;
      if (c !== 0 && c !== 3) continue;
      const valid = f.points.filter((p) => (ink[p] & 15) === c && ink[p] >= 160);
      if (valid.length >= 7) bins[group(f, c)].push(median(valid.map((p) => light[p])));
    }
  }
  const calibration = bins.map((values) => {
    if (values.length < 10) return;
    const l = median(values),
      mad = median(values.map((x) => Math.abs(x - l)));
    return { l, mad };
  });
  return (frame: Track['frame'], field: Field, expected: number, actual: number) => {
    if ((expected !== 0 || actual !== 3) && (expected !== 3 || actual !== 0)) return false;
    const a = calibration[group(field, expected)],
      b = calibration[group(field, actual)];
    if (!a || !b || Math.abs(a.l - b.l) < Math.max(12, 3 * (a.mad + b.mad))) return false;
    const l = median(field.points.map((p) => frame.light[p]));
    return Math.abs(l - a.l) <= Math.max(5, 2 * a.mad) && Math.abs(l - b.l) > Math.abs(l - a.l) + 8;
  };
}

interface Plateau {
  first: number;
  last: number;
  colors: Uint8Array;
}

/** Only usable when all visible stickers remain on the same three visible faces.
 * Sample the centre and inner part of the actual cap, never neighbouring
 * squares. An edge-on, cropped or hidden face makes this route inapplicable. */
function visibleFields(puzzle: PuzzleGeometry, row: Track, radius = 0.3) {
  const {
    pose,
    frame: { width, height },
  } = row;
  const fields: Field[] = [];
  for (const [index, slot] of puzzle.slots.entries()) {
    if (facing(pose, slot.center, slot.normal) < 0.095) continue;
    const points = [];
    for (const u of [-radius, 0, radius])
      for (const v of [-radius, 0, radius]) {
        const corner = samplePoint(slot, u, v);
        const [x, y] = project(pose, corner);
        if (x < 1 || x >= width - 1 || y < 1 || y >= height - 1) return;
        points.push(Math.floor(x) + Math.floor(y) * width);
      }
    fields.push({ index, points });
  }
  if (fields.length * 2 === puzzle.slots.length) return fields;
}

function observe(ink: Uint8Array, fields: Field[]) {
  const colors = new Uint8Array(fields.length);
  const counts = new Uint8Array(6);
  let good = 0,
    worst = 9;
  for (let j = 0; j < fields.length; j++) {
    counts.fill(0);
    let best = 0;
    for (const pt of fields[j].points) {
      const c = ink[pt] & 15;
      if (c < 6 && ++counts[c] > counts[best]) best = c;
    }
    colors[j] = best;
    good += counts[best];
    worst = Math.min(worst, counts[best]);
  }
  return { colors, agreement: good / (9 * fields.length), worst };
}

interface Step {
  from: number;
  to: number;
  turn: Turn;
  before: Uint8Array;
  margin: number;
  gain: number;
}

// A single observation at exactly 90 degrees can be the middle of a
// continuous half turn. Retain two actions when there was a pause. The
// full sweep still has to match the intervening pixels after joining.
function halfSweep(a: Step, b: Step, track: Track[], turns: readonly Turn[]) {
  if (a.to !== b.from || a.turn !== b.turn || Math.abs(a.turn.spins[0].radians) > 2) return;
  const duration = track[b.to].frame.time - track[a.from].frame.time;
  const t = (track[a.to].frame.time - track[a.from].frame.time) / duration;
  if (Math.abs(t - 0.5) > 0.1 || duration > 0.6) return;
  const moving = a.turn.spins[0];
  return turns.find((d) => {
    const spin = d.spins[0];
    return (
      spin.radians === 2 * moving.radians &&
      spin.axis.every((c, i) => c === moving.axis[i]) &&
      d.to.every((j, i) => j === a.turn.to[a.turn.to[i]])
    );
  });
}

/** A pair of endpoints could also result from an edit across a missing
 * sequence. Look for moving stickers in the original intervening frames.
 * Require a visible sweep, not just the net permutation of a layer. */
function corroborate(puzzle: PuzzleGeometry, frames: Track[], step: Step) {
  const { from, to, turn, before } = step;
  const spin = turn.spins[0];
  const start = frames[from].frame.time,
    duration = frames[to].frame.time - start;
  const axis = spin.axis.findIndex((v) => v !== 0);
  const order = Number(puzzle.id[0]),
    pitch = 3 / order;
  const depths = spin.slots.map((i) =>
    Math.max(0, Math.min(order - 1, Math.floor((puzzle.slots[i].center[axis] + 1.5) / pitch))),
  );
  const lo = Math.min(...depths) * pitch - 1.5,
    hi = (Math.max(...depths) + 1) * pitch - 1.5;
  // Intersect the ray to the lens with the stationary part of the cube.
  // Under oblique views the nearer slabs cover some of the moving caps.
  function hidden(point: Vec3, pose: CameraPose) {
    let enter = 0,
      exit = Infinity;
    for (let k = 0; k < 3; k++) {
      const v = pose.toward[k] - point[k] * pose.perspective;
      if (Math.abs(v) < 1e-7) {
        if (Math.abs(point[k]) > 1.53) return false;
        continue;
      }
      const a = (-1.53 - point[k]) / v,
        b = (1.53 - point[k]) / v;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    }
    if (exit < enter) return false;
    const depth = point[axis] + exit * (pose.toward[axis] - point[axis] * pose.perspective);
    return (depth < lo - 0.005 && lo > -1.49) || (depth > hi + 0.005 && hi < 1.49);
  }
  let agreement = 0;
  for (let n = from + 1; n < to; n++) {
    const { pose } = frames[n];
    const { time, width, height, ink } = frames[n].frame;
    const u = (time - start) / duration;
    const angle = spin.radians * u * u * (3 - 2 * u);
    const view: CameraPose = {
      ...pose,
      right: rotate(pose.right, spin.axis, -angle),
      up: rotate(pose.up, spin.axis, -angle),
      toward: rotate(pose.toward, spin.axis, -angle),
    };
    let visible = 0,
      hit = 0;
    for (const j of spin.slots) {
      const { center, normal } = puzzle.slots[j];
      if (facing(view, center, normal) < 0.155 || hidden(rotate(center, spin.axis, angle), pose)) continue;
      const [x, y] = project(view, center);
      if (x < 1 || x >= width - 1 || y < 1 || y >= height - 1) return 0;
      const point = Math.floor(x) + Math.floor(y) * width;
      if ((ink[point] & 15) === before[j]) hit++;
      else if ([point - 1, point + 1, point - width, point + width].some((p) => (ink[p] & 15) === before[j]))
        hit += 0.7;
      visible++;
    }
    if (visible < 2 || hit < 0.55 * visible) return 0;
    agreement += hit / visible;
  }
  return agreement / (to - from - 1);
}

/** Solve highly legible videos using discrete, complete observations of
 * three faces. Use the tracked poses calibrated against the solved end.
 * At every earlier rest all three faces must match an exact predecessor.
 * There is no search over a library, speed, action count or known timings. */
export function readTrackedGrid(
  puzzle: PuzzleGeometry,
  event: VideoEvent,
  frames: Observation[],
  scramble: string,
  opening?: Uint8Array,
  measured?: ReturnType<typeof traceVideo>,
): MultiResult | undefined {
  if (!/^(444|555|666|777)$/.test(puzzle.id) || frames.length < 12) return;
  if (frames.some((f, i) => i > 0 && (f.time <= frames[i - 1].time || f.time - frames[i - 1].time > 0.15))) return;
  const started = performance.now(),
    anchor = frames.length - 1;
  // Reuse motion tracking. Stabilize a private copy so a rejected grid
  // cannot change the poses used by the general search.
  const tail = measured ?? traceVideo(puzzle, frames.map(f => ({ ...f })), () => {});
  const { finishScore } = tail;
  // The final sensor frame can be a hand-occluded shoulder even when the
  // preceding frame is a stable solved view. Keep the verified tail anchor
  // if it is at most one frame behind the end. The final colour and plateau
  // checks below still have to pass, so this does not accept a stale solve.
  if (tail.anchor < tail.track.length - 2 || finishScore < 0.83) return;
  const track = tail.track.map(row => ({ ...row }));
  steadyCamera(track);
  const terminal = track[tail.anchor];
  const last = refineSolvedGrid(puzzle, terminal);
  const fields = visibleFields(puzzle, last);
  if (!fields) return;
  const final = observe(last.frame.ink, fields);
  if (final.agreement < 0.96 || final.worst < 4 || fields.some((f, j) => puzzle.solved[f.index] !== final.colors[j]))
    return;
  const reads: ReturnType<typeof observe>[] = [];
  for (const [i, row] of track.entries()) {
    // Carry only the calibration offset. Every frame keeps its measured
    // translation, scale and orientation, including during a turn.
    const view = { ...row.view };
    for (const key of ['x', 'y', 'yaw', 'pitch', 'roll', 'perspective'] as const)
      view[key] += last.view[key] - terminal.view[key];
    view.scale *= last.view.scale / terminal.view.scale;
    const area = { x: view.x, y: view.y, size: view.scale * 4.8, confidence: 1 };
    track[i] = { ...row, view, pose: camera(view), motion: i ? imageChange(frames[i - 1], row.frame, area) * .28 : 0 };
    const projected = visibleFields(puzzle, track[i]);
    if (!projected || projected.some((f, j) => f.index !== fields[j].index)) return;
    reads.push(observe(row.frame.ink, projected));
  }
  const first = reads[0];
  if (first.agreement < 0.96 || first.worst < 4 || sameState(first.colors, final.colors)) return;
  const plateaus: Plateau[] = [];
  const threshold = Math.max(0.965, Math.min(first.agreement, final.agreement) - 0.012);
  const held = track.map((r, i) => r.motion < 0.007 || (track[i + 1]?.motion ?? 0) < 0.007);
  for (const [i, row] of track.entries()) {
    const { colors, agreement, worst } = reads[i];
    row.fit = agreement;
    if (!held[i]) {
      // A single frame between two flicks can be a genuine observation
      // at rest. Exclude near-rest shoulders unless a separate motion
      // can be seen on each side, then look for local maxima in agreement.
      if (held[i - 1] || held[i + 1]) continue;
      const shoulder = (delta: number) => held[i - 2 * delta] && !held[i + 2 * delta] && !held[i + 3 * delta];
      const around = Math.max(reads[i - 1].agreement, reads[i + 1].agreement);
      // Consecutive flicks need not pause for a full frame. Distinguish a
      // brief, sharp return to the grid from a gradual easing in or out.
      if ((shoulder(1) || shoulder(-1)) && agreement < around + 0.02) continue;
      if (!(held[i - 2] && held[i + 2]) && around > agreement + 0.004) continue;
    }
    if (agreement < (held[i] ? 0.958 : threshold) || worst < (fields.length >= 100 ? 1 : 3)) continue;
    const prior = plateaus.at(-1);
    if (prior && i === prior.last + 1 && held[i] && held[prior.last] && row.motion < 0.007) {
      if (track[prior.last].fit < agreement) prior.colors = colors;
      prior.last = i;
    } else if (prior && sameState(prior.colors, colors)) {
      // A return to the same state after an obscured motion could hide
      // a cancellation. Do not silently bridge such a gap.
      if (i - prior.last > 2 || (i - prior.last === 2 && track[i - 1].fit < 0.85)) return;
      prior.last = i;
    } else plateaus.push({ first: i, last: i, colors });
  }
  // A shallow start or end can leave the sticker centres unchanged.
  // Motion between adjacent frames distinguishes it from a rest.
  for (const p of plateaus) {
    while (p.first > 0 && p.first < p.last && track[p.first + 1].motion > 0.007) p.first++;
    while (p.last < anchor && p.last > p.first && track[p.last].motion > 0.007) p.last--;
  }

  if (
    plateaus.length < 3 ||
    plateaus.length > 1201 ||
    plateaus[0].first !== 0 ||
    plateaus.at(-1)!.last !== anchor ||
    plateaus[0].last < 1 ||
    plateaus.at(-1)!.first === anchor
  )
    return;
  const caps = samplingCaps(puzzle);
  const reverse: Step[] = [];
  const fine = fields.length >= 100;
  const byLuma = calibrateBrightness(track, puzzle, Number(puzzle.id[0]));
  let candidates = 0,
    state = puzzle.solved;
  for (let i = plateaus.length - 2; i >= 0; i--) {
    const { last: from, colors } = plateaus[i],
      to = plateaus[i + 1].first;
    if (frames[to].time - frames[from].time > 0.65) return;
    // On heavily subsampled grids a near-edge cap can be just two
    // pixels wide. Require independent support inside that sticker for
    // each exception. The initial and final colours must agree exactly.
    const frame = frames[from];
    const projected = visibleFields(puzzle, track[from])!;
    const wide = fine ? visibleFields(puzzle, track[from], 0.72) : undefined;
    const choices = puzzle.turns.filter((t) => {
      let split = 0;
      for (let j = 0; j < fields.length; j++) {
        const field = projected[j],
          expected = state[t.to[field.index]];
        if (expected === colors[j]) continue;
        if (split >= Math.ceil(fields.length / 68) || i === 0) return false;
        let votes = 0;
        for (const k of field.points) if ((frame.ink[k] & 15) === expected) votes++;
        if (
          votes < (fine ? 1 : 2) &&
          !byLuma(frame, field, expected, colors[j]) &&
          !wide?.[j].points.some((k) => frame.ink[k] >= 128 && (frame.ink[k] & 15) === expected)
        )
          return false;
        split++;
      }
      return true;
    });
    if (!choices.length) return;
    candidates += puzzle.turns.length;
    // Use the intervening pixels to choose a sweep direction, including
    // the signed 180 degree arcs which have identical final permutations.
    const span = spanEvidence(puzzle, caps, track, { from, to, peak: to }, choices);
    const ranked = span.choices
      .map((t) => ({ turn: t.turn, gain: turnGain(t, state, 6, true) }))
      .sort((a, b) => b.gain - a.gain);
    const { turn, gain } = ranked[0];
    const other = ranked.find((c) => !c.turn.to.every((n, j) => n === turn.to[j]));
    const margin = gain - Math.max(0, other?.gain ?? 0);

    if (margin < 0.45) return;
    state = Uint8Array.from(turn.to, (j) => state[j]);
    reverse.push({ from, to, turn, before: state, gain, margin });
  }
  if (!mixedOpening(puzzle, state)) return;
  const grip = opening && rigidOrientations(puzzle).find((g) => sameState(applyTurn(opening, g), state));
  if (opening && !grip) return;
  const steps = reverse.reverse();
  const actions: Step[] = [];
  for (let i = 0; i < steps.length; i++) {
    const a = steps[i],
      b = steps[i + 1];
    const turn = b && halfSweep(a, b, track, puzzle.turns);
    if (turn) {
      const joined = { ...a, to: b.to, turn, margin: Math.min(a.margin, b.margin), gain: a.gain + b.gain };
      // Two flicks can meet at a single frame without a visible hold.
      // Compare the actual intervening stickers under one sweep and two
      // independent sweeps. A net permutation cannot settle that question.
      if (a.to - a.from > 1 && b.to - b.from > 1) {
        const first = corroborate(puzzle, track, a),
          second = corroborate(puzzle, track, b);
        const single = corroborate(puzzle, track, joined);
        if (Math.min(first, second) >= 0.65 && (first + second) / 2 > single + 0.025) {
          actions.push(a, b);
          i++;
          continue;
        }
      }
      actions.push(joined);
      i++;
    } else actions.push(a);
  }
  if (actions.some((t) => t.to - t.from < 2) || !actions.some((t) => !t.turn.rotation)) return;
  const fits = actions.map((step) => corroborate(puzzle, track, step));
  const matchFraction = fits.reduce((s, x) => s + x, 0) / fits.length;

  if (matchFraction < 0.88 || fits.some((v) => v < 0.65)) return;
  const setup = opening
    ? scramble
    : actions
        .map((a) => a.turn.inverse)
        .reverse()
        .join(' ');
  const start = playTurns(puzzle, puzzle.parse([setup, grip?.token].join(' ')));
  if (!sameState(start, state)) return;
  const replay = playTurns(
    puzzle,
    actions.map((a) => a.turn.token),
    start,
  );
  if (!sameState(replay, puzzle.solved)) return;
  const moves = actions.map(({ from, to, turn }) => ({
    token: turn.token,
    start: frames[from].time,
    end: frames[to].time,
    uncertain: false,
  }));
  return {
    event,
    puzzle: puzzle.id,
    status: opening ? 'matched' : 'inferred',
    scramble: setup,
    initialGrip: grip?.token,
    moves,
    frames: frames.length,
    coverage: 1,
    elapsedMs: performance.now() - started,
    diagnostics: {
      version: 'sticker-projection-grid-1',
      width: last.frame.width,
      height: last.frame.height,
      anchor,
      finishScore,
      candidates,
      matchFraction,
      track: track.map((r) => ({
        time: r.frame.time,
        pose: [r.view.x, r.view.y, r.view.scale, r.view.yaw, r.view.pitch, r.view.roll, r.view.perspective],
        motion: r.motion,
        fit: r.fit,
      })),
      intervals: actions.map(({ from, to, turn, margin, gain }, i) => ({
        from,
        to,
        peak: Math.round((from + to) / 2),
        token: turn.token,
        margin,
        gain,
        fit: fits[i],
      })),
    },
  };
}
