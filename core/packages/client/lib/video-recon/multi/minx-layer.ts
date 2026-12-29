import type { Observation } from './pixels';
import { applyTurn } from './geometry';
import { diameter } from './minx-camera';
import { realign } from './minx-continuation';
import { path, actions, type Node } from './minx-track';
import { alignLayer, inverse, layerLibrary, type Mark } from './minx-closure';
import { readCaps, pairMargins, spans } from './minx-evidence';
import { rough, type PathResult } from './minx-sequence';
import { precedingPairs } from './minx-pair';

function agree(a: Mark[], b: Mark[], frames: Observation[]) {
  return (
    a.length === b.length &&
    a.every((m, i) => m.turn === b[i].turn && Math.abs(frames[m.k].time - frames[b[i].k].time) < 0.135)
  );
}

/** Rows are ordered from the end of the video towards the start. A mark
 * timestamps the later frame of a visible transition. */
function replay(nodes: Node[], marks: Mark[]) {
  const turns = new Map(marks.map((m) => [m.k - 1, inverse(m.turn)]));
  let state = nodes[0].state;
  return nodes.map((n) => {
    const action = turns.get(n.k) ?? actions[0];
    if (action.token) state = applyTurn(state, action);
    return { ...n, state, action };
  });
}

/** Look backwards from an observed last-layer state for one more
 * interval. Re-estimate the camera, then independently read the other
 * sample points in forward order, with no target state supplied. */
function previousInterval(
  frames: Observation[],
  anchor: Node,
  library: NonNullable<ReturnType<typeof layerLibrary>>,
  scale: number,
  outer: boolean,
  window: number,
) {
  const oldest = Math.max(0, anchor.k - window);
  if (anchor.k - oldest < 16) return;
  const nodes = path(rough(frames, anchor, oldest, scale, anchor.state)[0]);
  const sample = (row: Node) => ({ k: row.k, votes: readCaps(row.pose, frames[row.k], outer).votes });
  const first = alignLayer(nodes.map(sample), anchor.state, library);
  if (!first || (first.score < 18 && first.margin < 1.5)) return;
  const size = anchor.pose.scale * diameter * scale;
  const adjusted = replay(nodes, first.marks).map((n) => realign(n, frames[n.k], size, 0.8));
  const refined = alignLayer(adjusted.map(sample), anchor.state, library);
  if (
    !refined ||
    refined.margin < 1.25 ||
    refined.score < Math.min(18, window * 0.7) ||
    !agree(first.marks, refined.marks, frames)
  )
    return;
  const start = refined.marks[0].k - Math.min(5, Math.floor(window / 6));
  if (start < oldest || anchor.k - refined.marks.at(-1)!.k < 2) return;
  const clip = adjusted.slice(0, anchor.k - start + 1);
  const chain = replay(clip, refined.marks);
  const read = chain.map((n) => readCaps(n.pose, frames[n.k], !outer));
  const evidence = spans(chain, read, { window: 75, decay: 30 });
  const { moves, metrics } = evidence;
  if (
    moves.length !== refined.marks.length ||
    metrics.reduce((s, m) => s + m.fraction, 0) < 0.76 * metrics.length ||
    moves.some(
      (m) =>
        m.fit < 0.56 ||
        m.coverage < 0.24 ||
        m.localGain < 0.16 ||
        m.historyGain < Math.min(2.4, chain.length * 0.06),
    ) ||
    pairMargins(chain, read).some((v) => v < 0.5)
  )
    return;
  const forward = alignLayer(
    chain.map((n, i) => ({ k: n.k, votes: read[i].votes })).reverse(),
    refined.inferred,
    library,
  );
  if (
    !forward ||
    forward.score < 12 ||
    forward.margin < 1.25 ||
    !forward.inferred.every((v, i) => v === anchor.state[i])
  )
    return;
  const marks = forward.marks.reverse().map((m) => ({ k: m.k + 1, turn: inverse(m.turn) }));
  if (!agree(refined.marks, marks, frames)) return;
  return { marks: refined.marks, chain, read, probes: first.probes + refined.probes + forward.probes };
}

function extendOnce(frames: Observation[], track: PathResult, window: number): PathResult | undefined {
  const anchor = track.chain.at(-1)!;
  if (anchor.k < 16 || track.evidence.moves.length < 4) return;
  const library = layerLibrary(anchor.state);
  if (!library) return;
  const first = previousInterval(frames, anchor, library, 0.93, true, window);
  if (!first) return;
  const other = previousInterval(frames, anchor, library, 0.96, false, window);
  if (!other || !agree(first.marks, other.marks, frames)) return;
  const chain = track.chain.concat(first.chain.slice(1));
  const read = track.read.concat(first.read.slice(1));
  return {
    chain,
    read,
    probes: track.probes + first.probes + other.probes,
    evidence: spans(chain, read, { window: 100, decay: 38 }),
    flanks: false,
  };
}

/** The first window allows an inspection pause before the verified
 * tail. Between successive intervals, try a shorter continuous burst. */
export function extendLastLayer(frames: Observation[], track: PathResult): PathResult[] {
  const first = extendOnce(frames, track, 36);
  const next = first && extendOnce(frames, first, 18);
  const list = first ? (next ? [next, first] : [first]) : [];
  const pairs = precedingPairs(frames, next ?? first ?? track);
  if (pairs) list.unshift(pairs);
  return list;
}
