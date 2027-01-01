import type { MultiResult } from './types';
import { imageChange, type Observation, type Region } from './pixels';
import { playTurns } from './geometry';
import { viewpoint, type Viewpoint } from './camera-fit';
import { area } from './minx-observation';
import { diameter, imageAt, locateState, puzzle } from './minx-camera';
import { agreement, pairMargins, readCaps, spans, type CapRead } from './minx-evidence';
import { alignCenters, groupFifths } from './minx-notation';
import { rotate } from './projection';
import { rough, sequence } from './minx-sequence';
import { path, type Node } from './minx-track';
import { continuation, realign } from './minx-continuation';

const maxBytes = 16 * 1024 * 1024;
type Window = {
  time: number;
  region: Region;
  motion: number;
  x: number;
  y: number;
  w: number;
  h: number;
  ink: Uint8Array;
  light: Uint8Array;
};

/** Retain two quantised channels in a square around the puzzle. While it
 * rests on the mat only the most recent pause is needed. A shared scratch
 * surface restores source coordinates for independent camera trials. */
export function openingBuffer() {
  const rows: Window[] = [];
  let previous: Observation | undefined, scratch: Observation | undefined;
  let bytes = 0,
    active = false,
    done = false;
  function add(obs: Observation) {
    if (done) return;
    const region = area(obs);
    const motion = previous ? imageChange(obs, previous, { ...region, size: region.size * 1.22 }) : 0;
    previous = obs;
    const radius = Math.min(135, Math.max(58, Math.ceil(region.size)));
    const cx = Math.round(region.x),
      cy = Math.round(region.y);
    const x = Math.max(0, cx - radius),
      y = Math.max(0, cy - radius);
    const w = Math.min(obs.width, cx + radius) - x,
      h = Math.min(obs.height, cy + radius) - y;
    if (rows.length >= 240 || bytes + 2 * w * h > maxBytes) {
      done = true;
      return;
    }
    const ink = new Uint8Array(w * h),
      light = new Uint8Array(ink.length);
    for (let j = 0; j < h; j++) {
      const offset = (y + j) * obs.width + x;
      ink.set(obs.ink.subarray(offset, offset + w), j * w);
      light.set(obs.light.subarray(offset, offset + w), j * w);
    }
    rows.push({ time: obs.time, region, motion, x, y, w, h, ink, light });
    bytes += 2 * w * h;
    if (!active && rows.length > 3 && rows.slice(-4).filter((r) => r.motion > 0.31).length >= 2) active = true;
    if (!active && rows.length > 22) bytes -= 2 * rows.shift()!.ink.length;
  }
  function read(k: number) {
    const { width, height } = previous!;
    const { x, y, w, h, ink, light, time } = rows[k];
    scratch ??= {
      width,
      height,
      time,
      ink: new Uint8Array(width * height),
      light: new Uint8Array(width * height),
    };
    scratch.time = time;
    scratch.ink.fill(15);
    scratch.light.fill(0);
    for (let j = 0; j < h; j++) {
      const offset = (y + j) * width + x;
      scratch.ink.set(ink.subarray(j * w, (j + 1) * w), offset);
      scratch.light.set(light.subarray(j * w, (j + 1) * w), offset);
    }
    return scratch;
  }
  return {
    rows,
    read,
    add,
    get done() {
      return done;
    },
    clear() {
      rows.length = 0;
      previous = scratch = undefined;
      done = true;
    },
  };
}
type Input = ReturnType<typeof openingBuffer>;

function initial(input: Input, state: Uint8Array, k: number) {
  const obs = input.read(k);
  const best = locateState(imageAt(obs, input.rows[k].region), state)[0];
  const stats = agreement(state, readCaps(best.pose, obs));
  if (
    best.pose.scale * diameter < 44 ||
    best.score < 5 ||
    stats.fraction < 0.78 ||
    stats.score < 7 ||
    stats.visible < 17 ||
    stats.coverage < 0.53
  )
    return;
  return { k, pose: best.pose, stats };
}
function anchors(input: Input, state: Uint8Array) {
  const { rows } = input;
  const peak = rows.findIndex(
    (r, i) => r.motion > 0.31 && rows.slice(i, i + 4).filter((x) => x.motion > 0.31).length >= 2,
  );
  if (peak < 0 || peak >= rows.length - 7) return;
  const k = Math.max(0, peak - 2);
  const first = initial(input, state, k);
  if (!first) return;
  const second = initial(input, state, k >= 3 ? k - 3 : k + 2);
  if (!second || Math.abs(Math.log(second.pose.scale / first.pose.scale)) > 0.14) return;
  return [first, second];
}
type Anchor = NonNullable<ReturnType<typeof initial>>;

function lostView(stats: ReturnType<typeof agreement>) {
  return stats.fraction < 0.48 || stats.visible < 10;
}

function candidate(input: Input, state: Uint8Array, anchor: Anchor, alternative: boolean) {
  const last = Math.min(input.rows.length - 1, anchor.k + 205);
  let lost = 0;
  const paths = rough(input.read, anchor, last, alternative ? 0.95 : 1, state, (best, obs) => {
    const stats = agreement(best.state, readCaps(best.pose, obs));
    lost = lostView(stats) ? lost + 1 : Math.max(0, lost - 1);
    return lost >= 13;
  });
  const full = path(paths[0]);
  const nodes = lost >= 13 ? full.slice(0, -(lost - 3)) : full;
  const reads = nodes.map((n) => readCaps(n.pose, input.read(n.k), alternative));
  return decodeOpening(input, nodes, reads, alternative);
}

function decodeOpening(input: Input, nodes: Node[], reads: CapRead[], alternative: boolean) {
  const found = sequence(nodes, reads, { cost: alternative ? 2.4 : 1.75, beam: 260, look: 0.6 });
  // At the start, sticker colours are known on the entire puzzle. An
  // edge hidden at the back can be re-identified after a change of grip.
  const evidence = spans(found.nodes, reads, { window: 100, decay: 38 });
  return { ...found, reads, evidence, alternative, input };
}
type Trial = ReturnType<typeof candidate>;
type TurnEvidence = Trial['evidence']['moves'][number];

// A missed reorientation can leave the next detected turn far away.
// Its intervening untracked frames must not vote against the preceding
// turn. Decode again up to the first sustained loss, removing those
// frames from the beam's lookahead and all subsequent sticker votes.
function beforeLoss(trial: Trial) {
  const { metrics, moves } = trial.evidence;
  const end = metrics.findIndex((stats, i) =>
    i + 2 < metrics.length && lostView(stats) && lostView(metrics[i + 1]) && lostView(metrics[i + 2]),
  );
  if (end <= 0 || !moves[2] || moves[2].i >= end) return;
  const { input, nodes, reads, alternative } = trial;
  const shorter = decodeOpening(input, nodes.slice(0, end), reads.slice(0, end), alternative);
  shorter.probes += trial.probes;
  return shorter;
}

function strong(m: TurnEvidence) {
  return (
    (m.fit >= 0.62 || (m.fit >= 0.57 && m.margin > 9)) &&
    m.coverage >= 0.3 &&
    m.margin > 1 &&
    m.historyGain > 2.6
  );
}

/** At an oblique angle, an edge strip can pass behind the puzzle
 * before completing a turn. Demand motion in the predicted direction
 * as well as the later reappearance of the affected stickers. Rotate
 * the camera basis for just the moving slots to sample a partial turn. */
function movingStrip(trial: Trial, move: TurnEvidence, refine = false): boolean {
  if (move.margin < 4 || move.historyGain < 6 || move.fit < 0.65) return false;
  const { axis, radians, slots } = move.turn.spins[0];
  const fifth = Math.sign(radians) * Math.PI * 0.4;
  const state = trial.nodes[move.i - 1].state;
  for (let j = Math.max(1, move.i - 1); j <= Math.min(trial.nodes.length - 1, move.i + 1); j++) {
    const node = trial.nodes[j];
    const image = trial.input.read(node.k);
    const fitted = refine ? realign(node, image, node.pose.scale * diameter) : node;
    if (refine && fitted === node) continue;
    const { pose } = fitted;
    let predicted = 0,
      other = 0;
    for (const fraction of [0, -0.2, -0.3, -0.4, -0.5, -0.6, -0.8, -1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1]) {
      const angle = -fifth * fraction;
      const p = {
        ...pose,
        right: rotate(pose.right, axis, angle),
        up: rotate(pose.up, axis, angle),
        toward: rotate(pose.toward, axis, angle),
      };
      const { votes } = readCaps(p, image, trial.alternative);
      let score = 0;
      for (const id of slots) score += votes[id * 12 + state[id]];
      if (fraction > 0) predicted = Math.max(predicted, score);
      else other = Math.max(other, score);
    }
    if (predicted > other + 0.18) return true;
  }
  // Near the silhouette, a sub-sticker projection error can hide the
  // moving strip. Refit the seams once, keeping the direction test intact.
  return !refine && movingStrip(trial, move, true);
}

/** The setup fixes the starting sticker state only. Stop before the
 * first disagreement in direction, timing or visible evidence. A failed
 * later step may never be skipped to present a disconnected prefix. */
function corroborate(rows: Window[], a: Trial, b: Trial) {
  const main = a.evidence.moves;
  const peer = b.evidence.moves;
  let length = 0;
  while (length < main.length && length < peer.length) {
    const x = main[length],
      y = peer[length];
    if (x.turn !== y.turn || Math.abs(rows[x.step].time - rows[y.step].time) > 0.13 || !strong(x) || !strong(y))
      break;
    if (
      (x.localGain + y.localGain < 0.6 && (!movingStrip(a, x) || !movingStrip(b, y))) ||
      (length && x.turn.inverse === main[length - 1].turn.token && x.step - main[length - 1].step < 9)
    )
      break;
    length++;
  }
  function end(trial: Trial) {
    const { moves } = trial.evidence;
    return Math.min(moves[length]?.step ?? trial.nodes.at(-1)!.k + 1, moves[length - 1].step + 8) - 1;
  }
  function confirmed(trial: Trial, stop: number) {
    const n = stop - trial.nodes[0].k + 1;
    const final = trial.evidence.moves[length - 1];
    if (n <= 0 || n > trial.nodes.length || stop < final.step) return false;
    if (stop === final.step && (final.fit < 0.76 || final.localGain < 1 || final.margin < 4)) return false;
    const stats = trial.evidence.metrics.slice(0, n);
    if (stats.filter((r) => r.visible >= 12 && r.fraction >= 0.66).length < n * 0.83) return false;
    if (stats.reduce((s, r) => s + r.fraction, 0) < n * 0.765) return false;
    return pairMargins(trial.nodes.slice(0, n), trial.reads.slice(0, n)).every((m) => m > 0.12);
  }
  while (length >= 3) {
    const stop = Math.min(end(a), end(b));
    if (confirmed(a, stop) && confirmed(b, stop)) return { stop, moves: main.slice(0, length) };
    length--;
  }
}

export function reviewPrefix(
  input: Input,
  text: string,
  times: number[],
  started: number,
  progress: (fraction: number) => void,
): MultiResult | undefined {
  const { rows } = input;
  if (rows.length < 12 || !text || text.length > 12000) return;
  let aligned;
  try {
    const setup = puzzle.parse(text);
    if (!setup.length || setup.length > 2048) return;
    aligned = alignCenters(playTurns(puzzle, setup));
  } catch {
    return;
  }
  if (!aligned) return;
  const { state, grip } = aligned;
  const pair = anchors(input, state);
  if (!pair) return;
  progress(0.15);
  let a = candidate(input, state, pair[0], false);
  if (a.evidence.moves.length < 3) return;
  progress(0.52);
  let b = candidate(input, state, pair[1], true);
  let match = corroborate(rows, a, b);
  if (!match) {
    const first = beforeLoss(a);
    const second = first && beforeLoss(b);
    if (!first || !second) return;
    match = corroborate(rows, first, second);
    if (!match) return;
    a = first;
    b = second;
  }
  // A long, independently supported opening can provide a new reference
  // after camera drift. Keep the shorter result unless both continuations
  // reach the same completed base with a fully corroborated move history.
  if (match.moves.length >= 8 && match.stop + 8 < rows.length) {
    progress(0.76);
    const next = continuation(a, match.moves.length);
    if (next) {
      progress(0.88);
      const other = continuation(b, match.moves.length);
      if (other && other.baseCount === next.baseCount) {
        const extended = corroborate(rows, next, other);
        if (extended && extended.moves.length === next.baseCount) {
          a = next;
          b = other;
          match = extended;
        }
      }
    }
  }
  const { stop, moves: accepted } = match;
  const start = a.nodes[0].k;
  const firstTime = rows[start].time;
  const grouped = groupFifths(accepted, rows);
  const intervals = grouped.map(({ action, earliest, latest, fit, margin, localGain, historyGain }, i) => {
    const from = Math.max(start, earliest - 2),
      to = Math.min(stop, latest + 1);
    const pre = grouped[i - 1],
      next = grouped[i + 1];
    return {
      token: action.token,
      fit,
      margin,
      gain: localGain,
      historyGain,
      from: from - start,
      to: to - start,
      peak: Math.round((earliest + latest) / 2) - start,
      start: pre
        ? Math.max(rows[from].time, (rows[pre.latest].time + rows[earliest - 1].time) / 2)
        : rows[from].time,
      end: next
        ? Math.min(rows[to].time, (rows[latest].time + rows[next.earliest - 1].time) / 2)
        : rows[to].time,
    };
  });
  const moves = intervals.map(({ token, start, end }) => ({ token, start, end, uncertain: false }));
  const replay = playTurns(puzzle, puzzle.parse([text, grip, ...moves.map((m) => m.token)].join(' ')));
  const final = a.nodes[stop - start].state;
  if (!replay.every((c, i) => c === final[i])) return;
  let prior: Viewpoint | undefined;
  const track: NonNullable<MultiResult['diagnostics']>['track'] = a.nodes
    .slice(0, stop - start + 1)
    .map(({ k, pose }, i) => {
      const v = viewpoint(pose, prior);
      prior = v;
      return {
        time: rows[k].time,
        pose: [v.x, v.y, v.scale, v.yaw, v.pitch, v.roll, v.perspective],
        fit: a.evidence.metrics[i].fraction,
        motion: rows[k].motion,
      };
    });
  const { width, height } = input.read(start);
  progress(1);
  return {
    event: 'minx',
    puzzle: 'minx',
    status: 'partial',
    issue: 'ambiguous',
    scramble: text,
    initialGrip: grip || undefined,
    segment: { kind: 'prefix', start: firstTime, end: rows[stop].time, setup: text },
    moves,
    frames: times.length,
    frameTimes: times.slice(),
    elapsedMs: performance.now() - started,
    coverage: track.filter((x) => x.fit >= 0.66).length / times.length,
    diagnostics: {
      version: 'minx-opening-3',
      width,
      height,
      anchor: 0,
      finishScore: 0,
      track,
      intervals,
      candidates: a.probes + b.probes,
      alternatives: 2,
      matchFraction: track.reduce((s, r) => s + r.fit, 0) / track.length,
    },
  };
}
