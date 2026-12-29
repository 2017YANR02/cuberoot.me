import type { Observation } from './pixels';
import { puzzle, diameter } from './minx-camera';
import { path, actions, type Node } from './minx-track';
import { realign } from './minx-continuation';
import { remainingLayers } from './minx-phase';
import { inverse, type Mark } from './minx-closure';
import { rough, sequence, type PathResult } from './minx-sequence';
import { readCaps, spans, pairMargins } from './minx-evidence';

// Stickers on a piece are moved by exactly the same face turns. Each
// edge has two faces, each corner three. Their bit masks let us check
// the relation without depending on any colour, pose or solving order.
const faces = actions.filter((t) => t.token && !/[2']/.test(t.token));
const masks = Array.from(puzzle.solved, (_, id) =>
  faces.reduce((mask, t, i) => (t.to[id] !== id ? mask | (1 << i) : mask), 0),
);
const pieces = [...new Set(masks)]
  .filter(Boolean)
  .map((mask) => ({ mask, ids: masks.flatMap((v, i) => (v === mask ? [i] : [])) }));
const belongs = (edge: number, corner: number) => (edge & corner) === edge;

function pairCheckpoint(mask: Uint8Array) {
  const outside = pieces.filter((p) => !mask[p.ids[0]]);
  return (state: Uint8Array) => {
    const edges: number[] = [],
      corners: number[] = [];
    for (const piece of outside) {
      if (piece.ids.every((i) => state[i] === puzzle.solved[i])) continue;
      const group = piece.ids.length === 2 ? edges : corners;
      group.push(piece.mask);
      if (group.length > 2) return false;
    }
    if (!edges.length || edges.length !== corners.length) return false;
    if (edges.length === 1) return belongs(edges[0], corners[0]);
    return (
      (belongs(edges[0], corners[0]) && belongs(edges[1], corners[1])) ||
      (belongs(edges[0], corners[1]) && belongs(edges[1], corners[0]))
    );
  };
}

function sameMarks(a: Mark[], b: Mark[], frames: Observation[]) {
  return (
    a.length === b.length &&
    a.every((m, i) => m.turn === b[i].turn && Math.abs(frames[m.k].time - frames[b[i].k].time) < 0.135)
  );
}

/** Try an interval ending in a verified last-layer state. The
 * checkpoint only selects among paths close to the best visual score.
 * Re-estimate the camera and require an unconstrained forward search
 * from the inferred positions to recover both turns and endpoint. */
function insertion(
  frames: Observation[],
  anchor: Node,
  first: number,
  checkpoint: (state: Uint8Array) => boolean,
  scale: number,
  outer: boolean,
) {
  const size = anchor.pose.scale * diameter * scale;
  const roughPath = path(rough(frames, anchor, first, scale, anchor.state)[0]);
  const setting = { beam: 196, cost: 1.2, look: 0.6 };
  const pass = (nodes: Node[], limit: number) =>
    sequence(
      nodes,
      nodes.map((n) => readCaps(n.pose, frames[n.k], outer)),
      { ...setting, checkpoint, limit },
    );
  const initial = pass(roughPath, 4);
  if (!checkpoint(initial.nodes.at(-1)!.state)) return;
  const refined = pass(
    initial.nodes.map((n, i) => (i ? realign(n, frames[n.k], size, 0.76) : n)),
    1.6,
  );
  const chain = refined.nodes;
  if (!checkpoint(chain.at(-1)!.state)) return;
  const read = chain.map((n) => readCaps(n.pose, frames[n.k], !outer));
  const evidence = spans(chain, read, { window: 100, decay: 36 });
  const { moves, metrics } = evidence;
  if (
    moves.length < 3 ||
    moves.at(-1)!.step <= first ||
    metrics.reduce((s, m) => s + m.fraction, 0) < 0.75 * metrics.length ||
    moves.some(
      (m) => m.fit < 0.58 || m.coverage < 0.3 || m.localGain < -0.5 || m.historyGain < 1 || m.margin < -0.7,
    ) ||
    pairMargins(chain, read).some((x) => x < 1)
  )
    return;
  const forward = sequence([...chain].reverse(), [...read].reverse(), setting);
  if (!forward.nodes.at(-1)!.state.every((v, i) => v === anchor.state[i])) return;
  const marks = moves.map((m) => ({ k: m.step + 1, turn: inverse(m.turn) })).reverse();
  const front = forward.nodes.flatMap((n) => (n.action.token ? [{ k: n.k, turn: n.action }] : []));
  if (!sameMarks(marks, front, frames)) return;
  return { chain, read, marks, moves, probes: initial.probes + refined.probes + forward.probes };
}

export function precedingPairs(frames: Observation[], track: PathResult): PathResult | undefined {
  const anchor = track.chain.at(-1)!;
  const layers = remainingLayers(anchor.state);
  if (layers.length !== 1 || anchor.k < 14) return;
  let first = anchor.k - 1;
  while (first > 0 && anchor.k - first < 36 && frames[anchor.k].time - frames[first].time < 0.99) first--;
  if (anchor.k - first < 14) return;
  const checkpoint = pairCheckpoint(layers[0].mask);
  const main = insertion(frames, anchor, first, checkpoint, 1, true);
  if (!main) return;
  const other = insertion(frames, anchor, first, checkpoint, 1.04, false);
  if (!other || !sameMarks(main.marks, other.marks, frames)) return;
  if (
    main.moves.some(
      (m, i) => m.margin + other.moves[i].margin < 0.3 || m.historyGain + other.moves[i].historyGain < 3,
    )
  )
    return;
  const chain = track.chain.concat(main.chain.slice(1));
  const read = track.read.concat(main.read.slice(1));
  return {
    chain,
    read,
    evidence: spans(chain, read, { window: 100, decay: 38 }),
    flanks: false,
    probes: track.probes + main.probes + other.probes,
  };
}
