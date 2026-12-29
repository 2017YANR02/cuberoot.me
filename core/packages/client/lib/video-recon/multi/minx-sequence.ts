import type { Observation, Region } from './pixels';
import { dot, type CameraPose } from './projection';
import { applyTurn, type Turn } from './geometry';
import {
  imageAt,
  puzzle,
  locateState,
  diameter,
  fieldAt,
  improve,
  change,
  stateScore,
  fromImage,
  toImage,
  angleBetween,
} from './minx-camera';
import { seed, advance, cost as poseCost, actions, type Node } from './minx-track';
import { area } from './minx-observation';
import { refineSolved, capScore, centerField, outlineScore } from './minx-outline';
import { readCaps, agreement, spans, type CapRead } from './minx-evidence';

// A second beam uses the estimated camera path. Its much larger set of
// states can retain a partly obscured layer until more bands become visible.
interface Setting {
  beam: number;
  cost: number;
  look: number;
  checkpoint?: (state: Uint8Array) => boolean;
  limit?: number;
}
const groups = actions.map((turn) => turn.token.replace(/['2]/g, ''));
type FrameNode = {
  before?: FrameNode;
  step: number;
  state: Uint8Array;
  action: number;
  score: number;
  last: number;
  when: number;
};
const doubles = actions.map((turn) => turn.token.includes('2'));
const sources = actions.map((turn) => Uint8Array.from(turn.spins[0]?.slots ?? []));
const deltaScore = (state: Uint8Array, a: number, votes: Float32Array) => {
  const turn = actions[a],
    idx = sources[a];
  let gain = 0;
  for (let l = 0; l < idx.length; l++) {
    const j = idx[l],
      k = turn.to[j];
    gain += votes[k * 12 + state[j]] - votes[k * 12 + state[k]];
  }
  return gain;
};
const absolute = (state: Uint8Array, votes: Float32Array) => {
  let gain = 0;
  for (let k = 0; k < 132; k++) gain += votes[k * 12 + state[k]];
  return gain;
};
function cost(prev: FrameNode, a: number, step: number, rate: number) {
  if (!a) return 0;
  let penalty = rate + (doubles[a] ? 0.34 : 0);
  const gap = step - prev.when;
  if (groups[a] === groups[prev.last] && gap <= 5) {
    const opposite = actions[a].inverse === actions[prev.last].token;
    penalty += opposite ? 4 : 2.3;
  }
  if (gap <= 1) penalty += 0.35;
  return penalty;
}
export function sequence(nodes: Node[], reads: CapRead[], option: Setting) {
  const { beam, look } = option;
  const start: FrameNode = { step: 0, state: nodes[0].state, score: 0, action: 0, last: 0, when: -20 };
  let current = [start];
  let probes = 0;
  for (let step = 1; step < nodes.length; step++) {
    const view = nodes[step].pose;
    const { votes } = reads[step];
    const forecast = new Float32Array(votes.length);
    for (let j = step + 1; j < Math.min(nodes.length, step + 4); j++) {
      const weight = look / (j - step);
      const src = reads[j].votes;
      for (let k = 0; k < src.length; k++) forecast[k] += src[k] * weight;
    }
    const allowed = [0];
    for (let a = 1; a < actions.length; a++) {
      if (dot(view.toward, actions[a].spins[0].axis) > -0.675) allowed.push(a);
    }
    const trials: { before: FrameNode; action: number; score: number; priority: number }[] = [];
    let best = -Infinity;
    for (const prev of current) {
      const base = prev.score + absolute(prev.state, votes);
      const future = absolute(prev.state, forecast);
      for (const a of allowed) {
        const gain = deltaScore(prev.state, a, votes);
        const penalty = cost(prev, a, step, option.cost);
        const score = base + gain - penalty;
        const priority = score + future + deltaScore(prev.state, a, forecast);
        probes++;
        if (priority > best) best = priority;
        if (priority > best - 10) trials.push({ before: prev, action: a, score, priority });
      }
    }
    trials.sort((a, b) => b.priority - a.priority);
    current = [];
    const seen = new Set<string>();
    for (const trial of trials) {
      const { before, action, score } = trial;
      const state = action ? applyTurn(before.state, actions[action]) : before.state;
      const key = String.fromCharCode(...state);
      if (seen.has(key)) continue;
      seen.add(key);
      current.push({
        step,
        before,
        action,
        state,
        score,
        last: action || before.last,
        when: action ? step : before.when,
      });
      if (current.length >= beam) break;
    }
  }
  function reify(last: FrameNode) {
    const chain = [];
    for (let row: FrameNode | undefined = last; row; row = row.before) chain.push(row);
    const fixed: Node[] = [];
    for (const row of chain.reverse()) {
      const { step, action, state, score } = row;
      fixed.push({ ...nodes[step], state, action: actions[action], score, prev: fixed.at(-1) });
    }
    return fixed;
  }
  // At a phase boundary a nearly tied path can be tested against an
  // independently verifiable piece pattern. Never fabricate a new path.
  const { checkpoint, limit = 0 } = option;
  const selected =
    checkpoint && current.find((row) => row.score >= current[0].score - limit && checkpoint(row.state));
  return { nodes: reify(selected ?? current[0]), probes };
}

function cameraTrial(obs: Observation, anchor: CameraPose, size: number) {
  const img = imageAt(obs, { x: anchor.x, y: anchor.y, size, confidence: 1 });
  const initial = toImage(anchor, img);
  const ctr = centerField(img);
  const broad = fieldAt(img, 2, 0.37),
    fine = fieldAt(img, 1, 0.45);
  const prior = (p: CameraPose) =>
    poseCost(initial, p) * 0.1 + 0.14 * (p.scale - 20.8) ** 2 - 0.1 * ctr.score(p.x, p.y);
  function test(state: Uint8Array, guess?: CameraPose) {
    const stage = (p: CameraPose) => stateScore(p, broad, state, 0.16) - prior(p);
    const last = (p: CameraPose) => capScore(p, fine, state) + outlineScore(p, fine, state) * 0.6 - prior(p);
    const probes = [];
    if (guess) {
      probes.push({ pose: toImage(guess, img), score: 0 });
    } else {
      for (const dx of [-0.2, 0, 0.2])
        for (const dy of [-0.45, 0, 0.45])
          for (const roll of [-0.14, 0, 0.14]) {
            const p = change(change(change(initial, 3, dx), 4, dy), 5, roll);
            p.x -= 1.25 * dx * p.scale;
            p.y += 1.25 * dy * p.scale;
            const warm = improve(p, stage, [3, 2.5, 2, 1.5, 0.8]);
            probes.push({ pose: warm.pose, score: last(warm.pose) });
          }
      probes.push({ pose: initial, score: last(initial) });
      probes.sort((a, b) => b.score - a.score);
    }
    const seeds: CameraPose[] = [];
    for (const { pose } of probes) {
      if (seeds.some((q) => angleBetween(q, pose) < 0.09 && Math.hypot(q.x - pose.x, q.y - pose.y) < 3))
        continue;
      seeds.push(pose);
      if (seeds.length >= 7) break;
    }
    const best = seeds
      .map((p) => {
        const found = improve(p, last, [1.75, 1.25, 0.85, 0.55, 0.45, 0.25]);
        const pose = fromImage(found.pose, img);
        const read = readCaps(pose, obs);
        const stats = agreement(state, read);
        return { pose, read, stats, score: found.score + 0.41 * stats.score };
      })
      .sort((a, b) => b.score - a.score)[0];
    return best;
  }
  return test;
}

/** Re-evaluate the first visible turn at a pause with all four possible
 * amounts and a hold. Independent camera restarts distinguish a genuine
 * colour transition from a grey shirt just outside the puzzle. */
function refineStart(nodes: Node[], frames: Observation[]) {
  const size = nodes[0].pose.scale * diameter;
  let boundary = nodes.length - 1;
  while (boundary > 0 && !nodes[boundary].action.token) boundary--;
  if (boundary === 0 || nodes.length - boundary < 4) return;
  const index = Math.min(nodes.length - 2, boundary + 2);
  const a = nodes[boundary].action,
    before = nodes[boundary - 1].state;
  const face = (turn: Turn) => turn.token.replace(/['2]/g, '');
  const options = actions.filter((turn) => !turn.token || face(turn) === face(a));
  const initial = cameraTrial(frames[nodes[index].k], nodes[index].pose, size);
  const second = cameraTrial(frames[nodes[index + 1].k], nodes[index + 1].pose, size);
  const list = options
    .map((turn) => {
      const state = applyTurn(before, turn);
      const best = initial(state),
        after = second(state, best.pose);
      return { turn, best, after, state, score: 0.55 * best.score + 0.45 * after.score };
    })
    .sort((a, b) => b.score - a.score);
  const winner = list[0];
  const margin = winner.score - list[1].score;
  return { boundary, index, winner, margin };
}

export function terminal(obs: Observation, k: number) {
  const region = area(obs);
  const img = imageAt(obs, region);
  const base = locateState(img, puzzle.solved)[0];
  const best = refineSolved(base.pose, img)[0];
  const read = readCaps(best.pose, obs);
  const stats = agreement(puzzle.solved, read);
  return { k, pose: best.pose, score: best.score, stats };
}

export type Anchor = ReturnType<typeof terminal>;
export function rough(
  frames: Observation[] | ((k: number) => Observation),
  initial: Pick<Anchor, 'pose' | 'k'>,
  last: number,
  scale = 1,
  state = puzzle.solved,
  stop?: (best: Node, obs: Observation) => boolean,
) {
  const d = initial.pose.scale * diameter * scale;
  let paths = [seed(state, initial.pose, initial.k)];
  const direction = last > initial.k ? 1 : -1;
  let prev: Region | undefined;
  for (let k = initial.k; k * direction <= last * direction; k += direction) {
    const obs = typeof frames === 'function' ? frames(k) : frames[k];
    const r = area(obs, prev, d);
    r.size = d;
    prev = r;
    if (k === initial.k) continue;
    const img = imageAt(obs, r);
    const soft = fieldAt(img, 3, 0.38),
      fine = fieldAt(img, 1, 0.48);
    paths = advance(paths, k, { img, soft, fine });
    if (stop?.(paths[0], obs)) break;
  }
  return paths;
}

export function readSequence(frames: Observation[], nodes: Node[], opt: Setting) {
  const read = nodes.map((n) => readCaps(n.pose, frames[n.k]));
  const result = sequence(nodes, read, opt);
  const chain = result.nodes;
  const first = refineStart(chain, frames);
  if (first && first.margin > 0.95 && first.winner.turn.token) {
    const { boundary, index, winner } = first;
    const size = chain[0].pose.scale * diameter;
    let next = winner.best;
    for (let j = index; j < chain.length; j++) {
      const row = chain[j];
      if (j > index)
        next =
          j === index + 1 ? winner.after : cameraTrial(frames[row.k], row.pose, size)(winner.state, next.pose);
      row.state = winner.state;
      row.pose = next.pose;
      read[j] = next.read;
    }
    next = winner.best;
    for (let j = index - 1; j >= boundary; j--) {
      const row = chain[j];
      next = cameraTrial(frames[row.k], row.pose, size)(winner.state, next.pose);
      row.state = winner.state;
      row.pose = next.pose;
      read[j] = next.read;
    }
    chain[boundary].action = winner.turn;
  }
  const evidence = spans(chain, read);
  return { chain, read, evidence, probes: result.probes, flanks: false };
}
export type PathResult = ReturnType<typeof readSequence>;
export function summarize(track: PathResult) {
  const { chain, evidence } = track;
  const { metrics, moves } = evidence;
  const visible = metrics.filter((m) => m.visible >= 12 && m.fraction >= 0.73);
  const f = metrics.reduce((s, m) => s + m.fraction, 0) / metrics.length;
  const strength = moves.filter((x) => x.localGain > 0.35 && x.margin > 1).length / Math.max(1, moves.length);
  return {
    identity: chain.at(-1)!.state.filter((c, i) => c !== puzzle.solved[i]).length,
    fit: f,
    coverage: visible.length / metrics.length,
    strength,
    cross: Math.min(...moves.map((m) => m.margin)),
  };
}
