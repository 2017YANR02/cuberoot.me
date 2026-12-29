import type { Observation } from './pixels';
import { puzzle } from './minx-camera';
import { actions, path } from './minx-track';
import { agreement, readCaps, spans } from './minx-evidence';
import { rough, sequence, summarize, type Anchor, type PathResult } from './minx-sequence';

const layers = actions
  .filter((a) => a.token && !/[2']/.test(a.token))
  .map((a) => {
    const mask = new Uint8Array(132);
    for (const id of a.spins[0].slots) mask[id] = 1;
    return { turn: a, mask };
  });
/** Test the state reached by the observed turns. This check neither
 * fills in unseen stickers nor imposes a solved layer during search. */
export function remainingLayers(state: Uint8Array) {
  const changed: number[] = [];
  for (let i = 0; i < state.length; i++) if (state[i] !== puzzle.solved[i]) changed.push(i);
  return changed.length >= 4 ? layers.filter(({ mask }) => changed.every((i) => mask[i])) : [];
}

/** A rolling or partly off-screen finish can leave no usable final
 * picture. Look for a verified interval starting with just the last layer
 * unsolved, ending at the pair of solved views before the release. */
export function lastLayer(frames: Observation[], anchor: Anchor, scale: number) {
  let lost = 0;
  const nodes = path(
    rough(frames, anchor, Math.max(0, anchor.k - 108), scale, puzzle.solved, (best, obs) => {
      const frame = agreement(best.state, readCaps(best.pose, obs));
      lost = frame.fraction < 0.48 || frame.visible < 10 ? lost + 1 : Math.max(0, lost - 1);
      return lost >= 12;
    })[0],
  );
  if (lost >= 12) nodes.splice(-10);
  if (nodes.length < 14) return;
  // During release, the edges of the moving strips often remain in
  // view after their centres disappear. Reserve centres for verification.
  const caps = nodes.map((n) => readCaps(n.pose, frames[n.k], true));
  const found = sequence(nodes, caps, { cost: 1.75, beam: 260, look: 0.6 });
  const steps = found.nodes.flatMap((n, i) => (n.action.token ? [i] : []));
  if ((steps[0] ?? 0) < 2) return;
  const tracks: PathResult[] = [];
  for (let j = steps.length - 1; j >= 5; j--) {
    const from = steps[j];
    const until = steps[j + 1] ?? nodes.length;
    const state = found.nodes[from].state;
    if (until - from < 5 || !remainingLayers(state).length) continue;
    const size = Math.min(until, from + 7);
    const chain = found.nodes.slice(0, size),
      read = caps.slice(0, size);
    const evidence = spans(chain, read, { window: 100, decay: 38 });
    const track = { chain, read, evidence, probes: found.probes, flanks: true };
    const stats = summarize(track);
    if (stats.fit < 0.74 || stats.coverage < 0.56 || stats.strength < 0.74 || stats.cross < 1.4) continue;
    if (evidence.moves.some((m) => m.historyGain < 2.7 || m.fit < 0.54 || m.coverage < 0.33)) continue;
    // Require clearly observed, non-solved colours across the entry pose.
    const support = evidence.metrics
      .slice(from)
      .filter((m, i) => m.fraction > 0.68 && m.score - agreement(puzzle.solved, read[from + i]).score > 1.2);
    if (support.length < 3) continue;
    tracks.push(track);
  }
  return tracks;
}
