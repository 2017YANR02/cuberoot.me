import { VC_FACE_LETTER as faces } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { camera, viewpoint } from './camera-fit';
import { cubeGeometry, rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type Turn, type Vec3 } from './geometry';
import { angleLoss } from './grid-fit';
import { reframe, reorientTurns } from './grid-grip';
import { cross, normalize, type CameraPose } from './projection';
import { sameState } from './search';
import { referenceSource, type MultiResult, type VideoTurn } from './types';

type Trace = NonNullable<MultiResult['diagnostics']>;
type Sample = Trace['track'][number];
type Layer = { move: VideoTurn; first: number; last: number; basis: number; turn: Turn };
type Pose = { row: Sample; view: CameraPose };
type Change = { time: number; grip: number };

function geometry(order = 4) {
  const cube = cubeGeometry(order);
  const group = rigidOrientations(cube);
  const turns = new Map(cube.turns.map(t => [t.token, t]));
  const identity = group.findIndex(g => !g.token);
  const index = (t: Turn) => group.findIndex(g => t.to.every((v, i) => g.to[i] === v));
  // product[a][b] applies a, then b, in the simulator's convention.
  const product = group.map(a => group.map(b => group.findIndex(g => a.to.every((v, i) => g.to[i] === b.to[v]))));
  const inverse = product.map(row => row.indexOf(identity));
  const rewrite = group.map(g => reorientTurns(cube, g));
  const equivalents = new Map<Turn, { turn: Turn; shift: number }[]>();
  for (const t of turns.values()) {
    if (t.rotation) continue;
    const list = [{ turn: t, shift: identity }];
    const { axis, mask, quarters } = t.cube!;
    // For instance, Rw x' = Lw. Only permit complementary sweeps
    // with the same signed relative motion of all slices.
    const other = cube.turns.find(q => q.cube?.axis === axis && q.cube.mask === (((1 << order) - 1) ^ mask) &&
      q.cube.quarters === -quarters);
    if (other) {
      const shift = group.findIndex(h => t.to.every((v, i) => h.to[v] === other.to[i]));
      if (shift >= 0) list.push({ turn: other, shift });
    }
    equivalents.set(t, list);
  }
  return { cube, order, turns, group, identity, index, product, inverse, rewrite, equivalents };
}
type Geometry = ReturnType<typeof geometry>;
let model: Geometry | undefined;

function basis(row: Sample) {
  const [x, y, scale, yaw, pitch, roll, perspective] = row.pose;
  return camera({ x, y, scale, yaw, pitch, roll, perspective });
}

// The reader can change its coordinate system at the forward/backward join.
// Remove those jumps from both the layer names and the projection before
// inferring which rotations the solver actually made.
function fixedFrame(raw: VideoTurn[], track: Sample[], model: Geometry) {
  const { cube, identity, group, turns, rewrite, inverse, index, product } = model;
  const layers: Layer[] = [];
  let grip = identity, next = 0;
  const poses: Pose[] = [];
  function observe(until: number) {
    while (next < track.length && track[next].time < until - 1e-6) {
      const row = track[next++];
      poses.push({ row, view: reframe(basis(row), group[grip]) });
    }
  }
  for (const [i, move] of raw.entries()) {
    const t = turns.get(cube.parse(move.token)[0])!;
    if (t.rotation) {
      observe(move.end);
      grip = product[inverse[index(t)]][grip];
    } else {
      const turn = rewrite[grip](t.token);
      if (!turn) return;
      layers.push({ move, turn, first: i, last: i, basis: grip });
    }
  }
  observe(Infinity);
  return { poses, layers };
}

const table = camera({ x: 0, y: 0, scale: 1, perspective: 0, yaw: 0, pitch: .55, roll: 0 });
function average(rows: CameraPose[], key: 'right' | 'up'): Vec3 {
  return normalize(rows.reduce<Vec3>((a, p) =>
    [a[0] + p[key][0], a[1] + p[key][1], a[2] + p[key][2]], [0, 0, 0]));
}

// Estimate a common viewing angle modulo the cube's 24 symmetries. Using
// the whole clip prevents one tilted grip from defining the camera.
function calibration(poses: Pose[], { group }: Geometry) {
  const stride = Math.max(1, Math.floor(poses.length / 100));
  const views = poses.filter(({row}, i) => row.fit >= .5 && i % stride === 0)
    .map(({view}) => group.map(g => reframe(view, g)));
  if (views.length < 4) return;
  let center = table;
  for (let i = 0; i < 12; i++) {
    const closest = views.map(variants =>
      variants.reduce((a, b) => angleLoss(center, a) < angleLoss(center, b) ? a : b));
    const right = average(closest, 'right');
    const toward = normalize(cross(right, average(closest, 'up')));
    const next = { ...table, right, toward, up: cross(toward, right) };
    if (angleLoss(next, center) < 1e-6) break;
    center = next;
  }
  return center;
}

// A coordinate jump in the middle of a flick can disguise a single half
// turn as two differently named quarters. Keep pauses and independent
// repeated turns. The signed layer, motion and permutation must all agree.
function joinAcrossBasis(layers: Layer[], raw: VideoTurn[], poses: Pose[], { turns }: Geometry) {
  const out: Layer[] = [];
  for (const b of layers) {
    const a = out.at(-1);
    const elapsed = a && b.move.end - a.move.end;
    if (a && a.turn === b.turn && Math.abs(a.turn.cube!.quarters) === 1 &&
        b.first === a.last + 2 && raw[a.last + 1].inferredTiming && !raw[a.last + 1].uncertain &&
        !a.move.uncertain && !b.move.uncertain && elapsed && elapsed > 0 && elapsed <= .2 + 1e-6) {
      const mid = poses.filter(({ row }) => row.time >= a.move.end - 1e-6 && row.time <= b.move.end + 1e-6 &&
        row.fit >= .5);
      const half = turns.get(a.turn.token.replace(/('?)$/, '2$1'))!;
      const moving = mid.length >= 3 && mid[0].row.time <= a.move.end + 1e-6 &&
        mid.at(-1)!.row.time >= b.move.end - 1e-6 &&
        mid.every((p, i) => !i || (p.row.time - mid[i - 1].row.time <= .08 &&
          (i === mid.length - 1 || angleLoss(p.view, mid[i - 1].view) > .01))) &&
        angleLoss(mid[0].view, mid.at(-1)!.view) > 1;
      if (moving && a.turn.to.every((v, i) => b.turn.to[v] === half.to[i])) {
        out[out.length - 1] = {
          turn: half, first: a.first, last: b.last, basis: b.basis,
          move: { ...a.move, end: b.move.end, inferredTiming: true },
        };
        continue;
      }
    }
    out.push(b);
  }
  return out;
}

type Choice = { pre: number; post: number; turn: Turn };
type Node = Choice & { cost: number; previous?: Node };

// Rotation and hand preferences break ambiguities; a real B can still win.
// A whole-cube gesture is more expensive than an isolated back turn.
function handCost(token: string) {
  const face = token.match(/[URFDLB]/)?.[0];
  const weight = face === 'B' ? .8 : face === 'D' ? .24 : face === 'L' ? .15 : face === 'F' ? .12 : 0;
  return weight + (token.startsWith('3') ? .4 : 0) + (token.includes('Bw') ? .65 : 0);
}

// When building the four remaining centres in Yau, a group of three
// cross edges generally stays in one hand. Prefer the complementary
// sweep if it keeps that face stationary. Derive the holding side from
// solved pieces, independently of their colours and the camera angle.
function structure(state: Uint8Array, order: number) {
  const square = order * order;
  const middle = Array.from({ length: order - 2 }, (_, i) => i + 1);
  const inner = middle.flatMap(y => middle.map(x => order * y + x));
  const centers = faces.map((_, f) => {
    const offset = f * square;
    return inner.every(j => state[offset + j] === state[offset + inner[0]]);
  });
  const wings = [middle, middle.map(i => order * i), middle.map(i => order * i + order - 1),
    middle.map(i => square - order + i)];
  const complete = centers.every(Boolean);
  const paired = complete && faces.every((_, f) => wings.every(edge =>
    edge.every(j => state[f * square + j] === state[f * square + edge[0]])));
  const side = complete ? -1 : centers.findIndex((done, f) => done && centers[(f + 3) % 6] &&
    wings.filter(edge => edge.every(j => state[f * square + j] === state[f * square + inner[0]])).length === 3);
  return { side, paired, centers: centers.map((done, f) => done ? state[f * square + inner[0]] : -1) };
}

// Follow the colour of the completed three-edge block backwards to
// the two-centre stage, even when the tracker changed coordinates.
function phases(layers: Layer[], setup: string, { cube, order }: Geometry) {
  let state = playTurns(cube, cube.parse(setup));
  const rows = layers.map(({ turn }) => {
    const row = structure(state, order);
    state = applyTurn(state, turn);
    return row;
  });
  const block = rows.findIndex(row => row.side >= 0);
  if (block >= 0) {
    const { centers, side } = rows[block];
    for (let i = block - 1; i >= 0; i--) {
      const f = rows[i].centers.indexOf(centers[side]);
      if (f < 0 || rows[i].centers[(f + 3) % 6] !== centers[(side + 3) % 6]) break;
      rows[i].side = f;
    }
  }
  return rows;
}

function viewCost(samples: Pose[], center: CameraPose, { group }: Geometry) {
  const support = samples.filter(({ row }) => row.fit >= .5);
  const stable = support.length > 1 && support.every(p => angleLoss(p.view, support[0].view) < .2);
  return group.map(g => {
    let cost = 0, mass = 0;
    for (const { row, view } of samples) {
      const w = Math.max(0, row.fit - .32);
      cost += w * Math.min(1.8, angleLoss(center, reframe(view, g)));
      mass += w;
    }
    // A long stable grip is better evidence than a single blurry frame.
    return cost / Math.max(.4, mass) * (stable ? Math.min(3, Math.max(1, mass)) : 1);
  });
}

// Shortest path over 24 possible grips. A layer can be expressed using
// the opposite hand only when the following camera basis changes with it.
// Time on both sides of the turn makes a sustained rotation distinguishable
// from a wrist tilt that immediately returns to the old grip.
function estimate(layers: Layer[], poses: Pose[], center: CameraPose, model: Geometry, setup: string,
  avoidWideBack = false) {
  const { group, product, inverse, rewrite, equivalents, order } = model;
  const square = order * order;
  const costs = group.map(g => !g.token ? 0 :
    g.token.split(' ').reduce((sum, w) => sum + (w.startsWith('y') ? 1 : 1.35) + (w.includes('2') ? .25 : 0), 0));
  let nodes: Node[] = [];
  const progress = phases(layers, setup, model);
  let reduced = false;
  for (const [i, layer] of layers.entries()) {
    const { start, end } = layer.move;
    const { side, paired } = progress[i];
    reduced ||= paired;

    const prior = layers[i - 1]?.move.end ?? -Infinity;
    const next = layers[i + 1]?.move.end ?? Infinity;
    const before = viewCost(poses.filter(p => p.row.time >= Math.max(prior, start - .2) &&
      p.row.time < end - 1e-6 && p.row.time <= start + 1e-6), center, model);
    const after = viewCost(poses.filter(p => p.row.time >= end - 1e-6 &&
      p.row.time <= end + .05 && p.row.time < next - 1e-6), center, model);
    const best: Node[] = [];
    const gap = start - prior;
    const rotationCost = Math.max(.32, 1 - gap * 2);
    for (const pre of group.keys()) {
      let cost = i ? Infinity : costs[pre] * .12;
      let previous: Node | undefined;
      for (const candidate of nodes) {
        const shift = product[inverse[candidate.post]][pre];
        const value = candidate.cost + costs[shift] * rotationCost;
        if (value < cost) {
          cost = value;
          previous = candidate;
        }
      }
      const direct = rewrite[pre](layer.turn.token)!;
      for (const { turn, shift } of equivalents.get(direct)!) {
        // Equivalent sweeps preserve the state only with their matching grip change.
        if (avoidWideBack && turn.token.includes('Bw')) continue;
        const post = product[pre][shift];
        const held = reduced || side < 0 ? '' : faces[Math.floor(group[pre].to[side * square] / square)];
        const disrupt = (held === 'L' || held === 'R') && (turn.cube?.root === held || turn.cube?.root === held + 'w');
        const wide = /^(\d+)?[URFDLB]w/.exec(turn.token);
        const overwide = order === 4 ? reduced && /^3[UDFB]w/.test(turn.token) :
          !!wide && Number(wide[1] || 2) > Math.ceil(order / 2);
        // On large puzzles a whole cube gesture holding one outer face
        // is usually a single outer turn. Keep the exact next orientation.
        const lastLayer = order > 4 && wide && Number(wide[1] || 2) === order - 1;
        const total = cost + before[pre] * .5 + after[post] * .5 + handCost(turn.token)
          + (disrupt ? 2 : 0) + (lastLayer ? 4 : overwide ? 1 : 0);
        if (!best[post] || total < best[post].cost) best[post] = { cost: total, previous, pre, post, turn };
      }
    }
    nodes = avoidWideBack ? best.filter(Boolean) : best;
  }
  const choices: Node[] = [];
  let tail: Node | undefined = nodes.reduce((a, b) => a.cost < b.cost ? a : b);
  while (tail) {
    choices.push(tail);
    tail = tail.previous;
  }
  return choices.reverse();
}

function render(result: MultiResult, layers: Layer[], poses: Pose[], path: Choice[], model: Geometry) {
  const { cube, group, inverse, product, turns } = model;
  const data = result.diagnostics!;
  const initialGrip = group[path[0].pre].token;
  const changes: Change[] = [{ time: -Infinity, grip: path[0].pre }];
  const moves: VideoTurn[] = [], intervals: Trace['intervals'] = [];
  // 7x7 has 294 distinct labels. A single byte aliases 256..293 to 0..37.
  const labels = Uint8Array.from(cube.solved.keys());
  const planes: Uint8Array[] = [labels];
  if (labels.length > 256) planes.push(Uint8Array.from(cube.solved.keys(), i => i >>> 8));
  let raw = planes, player = planes.map(p => applyTurn(p, group[path[0].pre]));
  let previous = path[0].pre, interval = 0, sourceIndex = 0;
  for (const [i, { pre, post, turn }] of path.entries()) {
    const { move, first, last } = layers[i];
    const rotation = group[product[inverse[previous]][pre]];
    if (rotation.token) {
      const from = Math.max(layers[i - 1].move.end, move.start - .18);
      const tokens = cube.parse(rotation.token);
      let start = from, grip = previous;
      for (const [j, token] of tokens.entries()) {
        const end = from + (move.start - from) * ((j + 1) / tokens.length);
        moves.push({ token, start, end, uncertain: false, inferredTiming: true });
        grip = product[grip][model.index(turns.get(token)!)];
        changes.push({ time: end, grip });
        start = end;
      }
      player = player.map(p => applyTurn(p, rotation));
    }
    // Compare against the original observations, including basis jumps.
    // Checking the rewritten path against itself could hide a bad conversion.
    while (sourceIndex <= last) {
      const source = result.moves[sourceIndex++];
      const original = turns.get(cube.parse(source.token)[0])!;
      raw = raw.map(p => applyTurn(p, original));
    }
    player = player.map(p => applyTurn(p, turn));
    const alignment = product[layers[i].basis][post];
    if (!player.every((p, k) => sameState(p, applyTurn(raw[k], group[alignment])))) return result;
    moves.push({ ...move, token: turn.token });
    if (post !== pre) changes.push({ time: move.end, grip: post });
    const src = data.intervals[interval];
    interval += first === last ? 1 : 2;
    const end = data.intervals[interval - 1];
    if (src && end) intervals.push({ ...end, from: src.from, token: turn.token });
    previous = post;
  }
  const solved = playTurns(cube, cube.parse(result.scramble + ' ' + initialGrip + ' ' + moves.map(m => m.token).join(' ')));
  const finish = group.find(g => sameState(solved, applyTurn(cube.solved, g)));
  if (!finish) return result;
  let j = 0;
  const track = poses.map(({ row, view }): Sample => {
    while (j + 1 < changes.length && changes[j + 1].time <= row.time + 1e-6) j++;
    const p = viewpoint(reframe(view, group[changes[j].grip]));
    return { ...row, pose: [p.x, p.y, p.scale, p.yaw, p.pitch, p.roll, p.perspective] };
  });
  const last = data.finishView;
  if (last && last.time >= moves.at(-1)!.end) {
    const p = viewpoint(reframe(last.pose, finish));
    const at = track.findIndex(row => row.time >= last.time);
    track.splice(at === -1 ? track.length : at, track[at]?.time === last.time ? 1 : 0, {
      time: last.time, fit: last.fit, motion: 0,
      pose: [p.x, p.y, p.scale, p.yaw, p.pitch, p.roll, p.perspective],
    });
  }
  return {
    ...result, initialGrip: initialGrip || undefined, moves,
    diagnostics: { ...data, track, intervals, playerView: {
      version: 1, sourceMoves: result.moves, combined: layers.filter(l => l.first !== l.last).map(l => [l.first, l.last]),
    } },
  } satisfies MultiResult;
}

export function orientFourReplay(result: MultiResult): MultiResult {
  const data = result.diagnostics;
  if (result.puzzle !== '444' || result.event !== '444' || result.initialGrip || result.segment ||
      data?.version !== 'four-local-v1' || data.playerView || !data.track.length || !result.moves.length ||
      (result.status !== 'matched' && result.status !== 'inferred') || referenceSource(result)) return result;
  const geo = model ??= geometry();
  return orientReplay(result, geo);
}

/** Same physical grip inference for the local 4x4–7x7 reader. Keep the
 * existing 4x4 pipeline and public single-grid reader on their own guards. */
export function orientNxNReplay(result: MultiResult): MultiResult {
  if (!['444', '555', '666', '777'].includes(result.puzzle) || result.puzzle !== result.event ||
      result.initialGrip || result.segment || result.status !== 'matched' || referenceSource(result) ||
      result.diagnostics?.version !== 'nxn-local-v1' || !result.diagnostics.track.length ||
      result.diagnostics.playerView || !result.moves.length) return result;
  return orientReplay(result, geometry(Number(result.puzzle[0])));
}

function orientReplay(result: MultiResult, geo: Geometry) {
  const fixed = fixedFrame(result.moves, result.diagnostics!.track, geo);
  if (!fixed?.layers.length) return result;
  const center = calibration(fixed.poses, geo);
  if (!center) return result;
  const layers = joinAcrossBasis(fixed.layers, result.moves, fixed.poses, geo);
  let path = estimate(layers, fixed.poses, center, geo, result.scramble);
  // A table camera can face the solver. Calibration gives an angle modulo
  // the 24 cube orientations. Recheck that ambiguity only if NxN notation
  // still contains a wide back turn. Single-layer B stays available.
  if (result.diagnostics?.version === 'nxn-local-v1' && path.some(p => p.turn.token.includes('Bw'))) {
    path = geo.group.map(g => estimate(layers, fixed.poses, reframe(center, g), geo, result.scramble, true))
      .reduce((best, next) => next.at(-1)!.cost < best.at(-1)!.cost ? next : best);
  }
  return render(result, layers, fixed.poses, path, geo);
}
