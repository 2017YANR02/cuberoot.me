import { applyTurn } from './geometry';
import { composeGrip, ftoActions, ftoGrips, relativeAction, undoAction, undoGrip } from './fto-actions';
import { ftoBeam, type FtoNode } from './fto-beam';
import { ftoLinks, type FtoLink } from './fto-links';
import { clamp, fto } from './fto-observation';
import { ftoStates, reliability, type FtoPause } from './fto-states';
import type { FtoTrack } from './fto-trajectory';

const home = ftoGrips.map(rotation => applyTurn(fto.solved, rotation));

/** A missing path alone is inconclusive. Only suppress fallbacks if
 * consistently legible frames show one arrangement, allowing a rigid
 * regrip of a solved or user-specified state. Never discard a brief
 * observed intermediate state merely because the endpoints are equal. */
export function sameFtoState(track: FtoTrack[], opening?: Uint8Array) {
  const quality = track.map(r => r.fit).sort((a, b) => a-b);
  const threshold = Math.max(.28, .75 * quality[Math.floor(.7 * quality.length)]);
  const clear = track.filter(row => row.fit >= threshold && row.total >= 10);
  if (clear.length < Math.max(5, .72 * track.length)) return false;
  const counts = new Float32Array(72 * 8), pooled = new Uint8Array(72);
  for (const row of clear) for (let k = 0; k < 72; k++) {
    const v = counts[8*k + row.ink[k]] += row.weight[k];
    if (v > counts[8*k + pooled[k]]) pooled[k] = row.ink[k];
  }
  function explains(states: Uint8Array[]) {
    let sum = 0;
    for (const row of clear) {
      let best = row.total;
      for (const state of states) {
        let loss = 0;
        for (let k = 0; k < 72 && loss < best; k++) if (row.ink[k] !== state[k]) loss += row.weight[k];
        best = Math.min(best, loss);
        if (!best) break;
      }
      if (best > .065 * row.total) return false;
      sum += best / row.total;
    }
    return sum < .008 * clear.length;
  }
  return explains([pooled]) || explains(home) || !!opening && explains(ftoGrips.map(g => applyTurn(opening, g)));
}

/** A conjugated move sequence names the layers in the user's setup frame.
 * At the solved end, the corresponding real sticker colour is the one
 * reached by rotating that labelled face into the camera's physical frame. */
export const observedPalette = ftoGrips.map(grip => fto.palette.map((_, colour) =>
  fto.solved[grip.to[fto.solved.indexOf(colour)]]));

/** A reverse search assumes a solved end, so separately check how many
 * visible triangles actually match a single rigidly oriented solved FTO. */
export function endpoint(ink: Uint8Array, weight: Float32Array) {
  const hits = new Float32Array(8), matched = new Float32Array(8);
  let total = 0;
  for (let k = 0; k < 72; k++) {
    total += weight[k];
    hits[fto.solved[k]] += weight[k];
  }
  let max = -1, grip = 0, faces = 0;
  for (const [i, state] of home.entries()) {
    let sum = 0;
    matched.fill(0);
    for (let k = 0; k < 72; k++) if (ink[k] === state[k]) {
      sum += weight[k];
      matched[fto.solved[k]] += weight[k];
    }
    if (sum <= max) continue;
    max = sum;
    grip = i;
    faces = matched.filter((v, j) => v >= 3 && v > hits[j] * .8).length;
  }
  const score = max / Math.max(1, total);
  return { score, grip, faces, total, visible: score >= .8 && faces >= 2 && total > 9 };
}

/** Name the sequence in the user's grip only if one fixed rotation makes
 * every turn replay to the solved state. Do not choose a different grip
 * per action or insert any moves just to close the puzzle. */
export function matchSetup(moves: number[], opening: Uint8Array) {
  if (opening.length !== fto.solved.length) return;
  // Reverse once. Conjugating the moves rotates both sticker slots and
  // their solved colour names. Test the same rotation on all 72 labels.
  let observed = fto.solved;
  for (let i = moves.length - 1; i >= 0; i--) {
    if (moves[i]) observed = applyTurn(observed, ftoActions[undoAction[moves[i]]]);
  }
  // A solved FTO may finish in any physical grip. Prefer a match in the
  // submitted grip. Otherwise move that final rigid rotation to the start
  // and conjugate the actions, so replay still ends in canonical colours.
  const matches = (mapping: number, positions: number) => {
    const to = ftoGrips[positions].to, colors = observedPalette[mapping];
    for (let k = 0; k < opening.length; k++) if (observed[to[k]] !== colors[opening[k]]) return false;
    return true;
  };
  for (let i = 0; i < ftoGrips.length; i++) {
    if (matches(i, i)) return { mapping: i, initialGrip: undefined };
  }
  for (const [g, grip] of ftoGrips.entries()) {
    if (!g) continue;
    for (let i = 0; i < ftoGrips.length; i++) {
      if (matches(i, composeGrip[g][i])) return { mapping: i, initialGrip: grip.token };
    }
  }
}

interface Search {
  track: FtoTrack[];
  pauses: FtoPause[];
  links: FtoLink[][];
  opening?: Uint8Array;
}

function stepNodes(chain: FtoNode[], reverse: boolean) {
  return reverse ? chain.slice(0, -1) : chain.slice(1);
}

function evidence(q: FtoLink, links: FtoLink[]) {
  let rival = -Infinity, hold = -Infinity;
  for (const option of links) {
    if (option.action !== q.action) rival = Math.max(rival, option.score);
    if (!option.action) hold = Math.max(hold, option.score);
  }
  return {
    action: q.action, grip: q.grip, overlap: q.overlap, margin: q.score - rival,
    gain: q.score - hold, fit: 1 - q.loss / Math.max(1, q.overlap),
  };
}

/** Score every segmentation on exactly the same frames, including short
 * intervals rejected while finding pauses. With neither endpoint known,
 * carry observations back along the proposed sticker permutations. Each
 * physical sticker has just one colour throughout the video. */
function timelineCost({ track, pauses }: Search, path: FtoNode[], edges: FtoNode[], unknown: boolean) {
  const votes = unknown ? new Float32Array(72 * 8) : undefined;
  let origin = Uint8Array.from({ length: 72 }, (_, i) => i);
  let from = 0, loss = 0, support = 0, last = 0;
  for (const [i, node] of path.entries()) {
    if (i) {
      const { move, link } = edges[i - 1];
      if (votes) origin = origin.map((_, k) => origin[link!.inverse[k]]);
      if (move) {
        // A second turn of the same layer can also be a single turn in
        // the opposite direction. Require visible intermediate support.
        loss += .32 + (move === last ? .4 : ftoActions[move].inverse === ftoActions[last].token ? .16 : 0);
        last = move;
      }
    }
    const to = i + 1 === path.length ? track.length : Math.ceil((pauses[i].end + pauses[i + 1].start) / 2);
    for (; from < to; from++) {
      const row = track[from], w = reliability(row);
      support += w;
      const factor = w / Math.max(1, row.total);
      for (let k = 0; k < 72; k++) {
        const v = factor * row.weight[k];
        if (votes) votes[origin[k] * 8 + row.ink[k]] += v;
        else if (row.ink[k] !== node.state[k]) loss += v;
      }
    }
  }
  if (votes) for (let i = 0; i < votes.length; i += 8) {
    let best = 0;
    for (let c = i; c < i + 8; c++) {
      loss += votes[c];
      best = Math.max(best, votes[c]);
    }
    loss -= best;
  }
  return loss / Math.max(1, support);
}

function candidate(s: Search, reverse: boolean, initial: Uint8Array | null) {
  const { pauses, links, opening } = s;
  const beam = ftoBeam(pauses, links, reverse, initial);
  let best = beam.best;
  const indices = (path: FtoNode[]) => stepNodes(path, reverse).map(p => p.move);
  const unknown = !initial;
  let mapping = 0, joined = false, initialGrip: string | undefined;
  if (unknown) {
    // Pick a stable naming frame without requiring a solved cube.
    const observed = beam.nodes[0];
    mapping = composeGrip[endpoint(observed.state, observed.weight!).grip][undoGrip[observed.grip]];
  } else if (opening) {
    const m = matchSetup(indices(best), opening);
    if (m) { joined = true; ({ mapping, initialGrip } = m); }
    // An exact setup may resolve a near tie occluded by a hand. Do not
    // rescue a path that has weak image evidence.
    for (let i = 1; !joined && i < beam.nodes.length; i++) {
      if (beam.nodes[i].score < beam.nodes[0].score - 2) break;
      const other = beam.path(beam.nodes[i]);
      const m = matchSetup(indices(other), opening);
      if (m) { best = other; ({ mapping, initialGrip } = m); joined = true; }
    }
  }
  const sequence = indices(best);
  let margin = Infinity;
  for (const n of beam.nodes) {
    const steps = indices(beam.path(n));
    if (steps.some((m, i) => m !== sequence[i])) {
      margin = Math.max(0, beam.nodes[0].score - n.score);
      break;
    }
  }
  const orientation = best.map(p => composeGrip[mapping][p.grip]);
  const paletteOrder = joined && mapping ? observedPalette[mapping] : undefined;
  const edges = stepNodes(best, reverse);
  const steps = edges.map(({ move, link }, i) => ({
    move: relativeAction[mapping][move], ...evidence(link!, links[i]),
  }));
  const count = steps.filter(p => p.move).length;
  let loss = 0, total = 0;
  for (const p of best) {
    loss += p.loss;
    total += p.overlap;
  }
  const agreement = 1 - loss / Math.max(1, total);
  const cost = timelineCost(s, best, edges, unknown);
  return { count, steps, orientation, paletteOrder, initialGrip, reverse, joined, unknown, cost, agreement, margin, candidates: beam.count };
}

type Path = ReturnType<typeof candidate>;

function compare(a: Path, b: Path) {
  let common = 0, turns = 0;
  for (let i = 0; i < a.steps.length; i++) {
    const p = a.steps[i], q = b.steps[i];
    if (!p.move && !q.move) continue;
    if (p.action === q.action && p.grip === q.grip) common++;
    turns++;
  }
  return common / Math.max(1, turns);
}

function search(s: Search, unknown: boolean) {
  const { pauses, opening } = s;
  const first = pauses[0], last = pauses[pauses.length - 1];
  const start = endpoint(first.ink, first.weight), finish = endpoint(last.ink, last.weight);
  const paths: Path[] = [];
  if (unknown) paths.push(candidate(s, false, null), candidate(s, true, null));
  else {
    if (finish.visible) paths.push(candidate(s, true, fto.solved));
    if (opening || start.visible) paths.push(candidate(s, false, opening ?? fto.solved));
  }
  const options = paths.filter(p => p.count && p.agreement >= (unknown ? .82 : .76));
  options.sort((a, b) => Number(b.joined) - Number(a.joined) || a.cost - b.cost);
  const chosen = options[0];
  if (!chosen) return;
  const other = options.find(p => p !== chosen);
  return { ...chosen, start, finish, pauses, mutual: other ? compare(chosen, other) : undefined,
    candidates: paths.reduce((n, p) => n + p.candidates, 0) };
}

export function readFtoPath(track: FtoTrack[], opening?: Uint8Array) {
  const duration = track[track.length - 1].time - track[0].time;
  const fps = clamp((track.length - 1) / duration, 1, 30);
  const partitions: Search[] = [];
  const states = ftoStates(track);
  const seen = new Set<string>(), cached = new Map<string, FtoLink[]>();
  // Coarse intervals tolerate finger motion. Finer intervals distinguish
  // successive fast turns even when the camera only records a few frames
  // per action. Reuse the same pair of observations across partitions.
  for (const boundary of [Math.min(9, .36 * fps), Math.min(6, .24 * fps),
    Math.min(3.5, .16 * fps), Math.min(2, .1 * fps), Math.min(1, .05 * fps)]) {
    const pauses = states.partition(boundary);
    if (pauses.length < 2 || pauses.length > 120) continue;
    const spans = pauses.map(p => p.start + '-' + p.end), key = spans.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    const links = pauses.slice(1).map((b, i) => {
      const id = spans[i] + ':' + spans[i + 1], hit = cached.get(id);
      if (hit) return hit;
      const options = ftoLinks(track, pauses[i], b);
      cached.set(id, options);
      return options;
    });
    partitions.push({ track, pauses, links, opening });
  }
  let candidates = 0;
  for (const unknown of [false, true]) {
    let best: ReturnType<typeof search>;
    for (const partition of partitions) {
      const result = search(partition, unknown);
      if (!result) continue;
      candidates += result.candidates;
      if (unknown && (result.mutual ?? 0) < .78) continue;
      if (!best || (result.joined !== best.joined ? result.joined : result.cost + .0003 < best.cost)) best = result;
    }
    if (!best) continue;
    // Merge consecutive observations of the very same state. A short
    // occluded interval can otherwise dominate the local confidence even
    // when the same pieces are clear on both sides. Keep all regrips.
    const pauses: FtoPause[] = [], orientation: number[] = [], steps: Path['steps'] = [];
    let start = best.pauses[0].start;
    for (const [i, pause] of best.pauses.entries()) {
      const step = best.steps[i];
      if (step && !step.action && !step.grip) continue;
      pauses.push(start === pause.start ? pause : states.pause(start, pause.end + 1));
      orientation.push(best.orientation[i]);
      if (!step) break;
      steps.push(step);
      start = best.pauses[i+1].start;
    }
    if (steps.length !== best.steps.length) for (const [i, step] of steps.entries()) {
      const links = ftoLinks(track, pauses[i], pauses[i+1]);
      const link = links.find(q => q.action === step.action && q.grip === step.grip);
      if (link) steps[i] = { move: step.move, ...evidence(link, links) };
    }
    const first = pauses[0], last = pauses[pauses.length - 1];
    return { ...best, pauses, steps, orientation, candidates,
      start: endpoint(first.ink, first.weight), finish: endpoint(last.ink, last.weight) };
  }
}
