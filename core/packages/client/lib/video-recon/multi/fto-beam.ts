import { applyTurn } from './geometry';
import { composeGrip, ftoActions, ftoGrips, relativeAction, undoGrip } from './fto-actions';
import { fto } from './fto-observation';
import type { FtoPause } from './fto-states';
import type { FtoLink } from './fto-links';

export interface FtoNode {
  state: Uint8Array;
  /** A missing confidence array denotes a fully known physical state. */
  weight?: Float32Array;
  score: number;
  grip: number;
  loss: number;
  overlap: number;
  move: number;
  lastMove?: number;
  lastTime?: number;
  prior?: FtoNode;
  link?: FtoLink;
}

function mismatch(row: FtoPause, state: Uint8Array) {
  let loss = 0;
  for (let i = 0; i < 72; i++) if (row.ink[i] !== state[i]) loss += row.weight[i];
  return loss;
}

type Option = Omit<FtoNode, 'state' | 'weight' | 'link' | 'prior'> & { prior: FtoNode; link: FtoLink };

/** With neither endpoint known, move the accumulated votes with the actual
 * pieces. A temporarily hidden sticker can reappear on a different face. */
function propagate(option: Option, row: FtoPause, reverse: boolean): FtoNode {
  const { prior, link } = option;
  const src = reverse ? link.to : link.inverse;
  const state = new Uint8Array(72);
  if (!prior.weight) {
    for (let k = 0; k < 72; k++) state[k] = prior.state[src[k]];
    return { ...option, state };
  }
  const weight = new Float32Array(72);
  for (let k = 0; k < 72; k++) {
    const j = src[k], x = prior.weight[j], y = row.weight[k];
    const a = prior.state[j], b = row.ink[k];
    state[k] = x > y ? a : b;
    weight[k] = a === b ? Math.min(1.2, x + y) : Math.max(x, y) - .8 * Math.min(x, y);
  }
  return { ...option, state, weight };
}

/** Separate physical grip from observed sticker state. A supplied opening
 * and a solved ending are both possible anchors. With no anchor, leave
 * unknown colours unconstrained and resolve the naming frame afterwards. */
export function ftoBeam(pauses: FtoPause[], links: FtoLink[][], reverse: boolean,
  initial: Uint8Array | null = fto.solved, width = initial ? 120 : 160) {
  const first = reverse ? pauses.length - 1 : 0, origin = pauses[first];
  let nodes: FtoNode[] = initial ? ftoGrips.map((rotation, grip) => {
    const state = applyTurn(initial, rotation), loss = mismatch(origin, state);
    return { state, grip, loss, overlap: origin.total, move: 0, score: -loss };
  }) : [{ state: origin.ink, weight: origin.weight, grip: 0, score: 0, loss: 0, overlap: 0, move: 0 }];
  let count = 0;
  for (let step = 1; step < pauses.length; step++) {
    const i = reverse ? first - step : step;
    const row = pauses[i], options: Option[] = [];
    const edge = reverse ? i : i - 1;
    const time = .5 * (pauses[edge].endTime + pauses[edge+1].startTime);
    const seen: number[] = [];
    for (let k = 0; k < 72; k++) if (row.weight[k]) seen.push(k);
    let max = -Infinity;
    for (const prior of nodes) for (const link of links[edge]) {
      const grip = composeGrip[prior.grip][reverse ? undoGrip[link.grip] : link.grip];
      const move = relativeAction[reverse ? grip : prior.grip][link.action];
      const src = reverse ? link.to : link.inverse;
      const directUndo = move && prior.move && ftoActions[move].inverse === ftoActions[prior.move].token;
      // Two same-direction 120-degree turns and one inverse turn share an
      // endpoint. Demand stronger evidence for a brief intermediate pause
      // without collapsing an observed repeat or a real undo.
      const dt = move && prior.lastTime !== undefined ? Math.abs(time - prior.lastTime) : Infinity;
      const timing = 4 * Math.max(0, 1 - 10 * dt);
      // With no anchor, previously unseen sticker colours are still being
      // inferred. Defer the repeat cost to the complete timeline there.
      const repeat = initial && move === prior.lastMove ? 2 * Math.min(1, .35 / dt) : 0;
      let loss = 0, overlap = 0;
      for (const k of seen) {
        const j = src[k];
        const w = prior.weight ? Math.min(row.weight[k], prior.weight[j]) : row.weight[k];
        overlap += w;
        if (row.ink[k] !== prior.state[j]) loss += w;
      }
      const local = initial ? .45 * (.17 * link.overlap - link.loss) : .17 * overlap;
      const score = prior.score - loss + local - (initial ? .75 : .68) * link.angle * link.angle
        - (move ? .68 : 0) - (directUndo ? .5 : 0) - timing - repeat;
      if (score < max - (initial ? 8 : 6)) continue;
      if (score > max) max = score;
      options.push({ prior, link, score, loss, overlap, move, grip,
        lastMove: move || prior.lastMove, lastTime: move ? time : prior.lastTime });
    }
    count += options.length;
    options.sort((a, b) => b.score - a.score);
    nodes = [];
    const keys = new Set<string>();
    for (const option of options) {
      const next = propagate(option, row, reverse);
      if (initial) {
        const key = next.grip + ':' + String.fromCharCode(...next.state);
        if (keys.has(key)) continue;
        keys.add(key);
      }
      nodes.push(next);
      if (nodes.length >= width) break;
    }
  }
  function path(node: FtoNode) {
    const chain: FtoNode[] = [];
    for (let p: FtoNode | undefined = node; p; p = p.prior) chain.push(p);
    return reverse ? chain : chain.reverse();
  }
  return { count, nodes, path, best: path(nodes[0]) };
}
