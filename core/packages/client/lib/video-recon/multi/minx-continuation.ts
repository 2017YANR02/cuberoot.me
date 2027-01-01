import type { Observation } from './pixels';
import { dot, facing, project, type CameraPose } from './projection';
import {
  slots,
  puzzle,
  imageAt,
  fieldAt,
  toImage,
  fromImage,
  diameter,
  target,
  change,
  improve,
  stateScore,
} from './minx-camera';
import { capScore, outlineScore } from './minx-outline';
import { agreement, readCaps, spans, type CapRead } from './minx-evidence';
import { rough, sequence } from './minx-sequence';
import { actions, cost, path, type Node } from './minx-track';

// For each possible first face, find the pieces untouched by all turns in
// the opposite hemisphere. This gives five star edges and five corner/edge
// pairs. A completed base is checked after the search, with no preferred
// face or order of insertion.
const faces = actions.filter((t) => t.token && !/[2']/.test(t.token));
const bases = faces.map((t) => {
  const mask = new Uint8Array(slots.length).fill(1, 12);
  for (const other of faces) {
    if (dot(t.spins[0].axis, other.spins[0].axis) >= 0) continue;
    for (const id of other.spins[0].slots) mask[id] = 0;
  }
  return slots.flatMap((_, i) => (mask[i] ? [i] : []));
});
export function completedBase(state: Uint8Array) {
  return bases.findIndex((ids) => ids.every((i) => state[i] === puzzle.solved[i]));
}

/** Shadowed caps near the rim can be confused with the centre of the
 * next face. Lower their weight only when proposing turns. The final
 * evidence is recomputed from the original samples on both tracks. */
function proposal(node: Node, image: Observation, outer: boolean) {
  const { pose } = node;
  const read = readCaps(pose, image, outer);
  for (let i = 0; i < slots.length; i++) {
    if (!read.support[i]) continue;
    const { center, normal } = slots[i];
    const incidence = facing(pose, center, normal);
    const [x, y] = project(pose, center);
    const light = image.light[Math.floor(y) * image.width + Math.floor(x)] ?? 100;
    const exposure = Math.max(0.15, Math.min(1, (light - 15) / 56));
    const keep = exposure * Math.min(1, Math.max(0, (incidence - (outer ? 0.1 : 0.11)) / 0.19));
    if (keep < 1) for (let j = 0; j < 12; j++) read.votes[12 * i + j] *= keep;
  }
  return read;
}
const offsets = [
  [0, 0, 0],
  [0, 0.19, 0],
  [0, -0.19, 0],
  [0.18, 0, 0],
  [-0.18, 0, 0],
  [0, 0, 0.18],
  [0, 0, -0.18],
];

/** Refit the projected seams after the first permutation pass. During a
 * regrip, consider coupled rotations and translations as well. */
export function realign(node: Node, image: Observation, size: number, retryBelow = 0.73) {
  const img = imageAt(image, { x: node.pose.x, y: node.pose.y, size, confidence: 1 });
  const broad = fieldAt(img, 2, 0.38),
    fine = fieldAt(img, 1, 0.44);
  const last = toImage(node.pose, img),
    { state } = node;
  const prior = (p: CameraPose) => 0.105 * cost(p, last) + 0.11 * (p.scale - target / diameter) ** 2;
  const measure = (p: CameraPose) => capScore(p, fine, state) + 0.48 * outlineScore(p, fine, state) - prior(p);
  const warm = (p: CameraPose) => stateScore(p, broad, state, 0.21) - prior(p);
  const score = measure(last);
  let best = { score, pose: last };
  const count = agreement(state, readCaps(node.pose, image)).fraction < retryBelow ? offsets.length : 1;
  for (let i = 0; i < count; i++) {
    const [dx, dy, roll] = offsets[i];
    const start = change(change(change(last, 3, dx), 4, dy), 5, roll);
    start.x -= dx * last.scale;
    start.y += dy * last.scale;
    const init = improve(start, warm, [2, 1.25, 0.7]);
    const candidate = improve(init.pose, measure, [1.5, 1, 0.7, 0.45, 0.3]);
    if (candidate.score > best.score) best = candidate;
  }
  if (best.score < score + 0.08) return node;
  return { ...node, pose: fromImage(best.pose, img) };
}

interface Trial {
  input: { rows: { time: number }[]; read: (k: number) => Observation };
  nodes: Node[];
  reads: CapRead[];
  evidence: ReturnType<typeof spans>;
  alternative: boolean;
  probes: number;
}
/** Re-seed with the last confirmed state. The fitted cap interior can
 * underestimate the outer diameter, so test two slightly larger scales.
 * Keep the confirmed prefix fixed. Two consecutive fits must agree
 * through the completed base, including the timing of each turn. */
export function continuation<T extends Trial>(trial: T, count: number) {
  const { input, nodes, alternative: outer } = trial;
  const offset = trial.evidence.moves[count - 1].i;
  const start = nodes[offset],
    last = Math.min(start.k + 92, input.rows.length - 1);
  if (last - start.k < 10 || completedBase(start.state) >= 0) return;
  const scale = outer ? 1.07 : 1.04;
  const size = start.pose.scale * diameter * scale;
  const seed = realign(start, input.read(start.k), size);
  const tail = path(rough(input.read, seed, last, scale, start.state)[0]);
  const fit = (rows: Node[]) =>
    sequence(
      rows,
      rows.map((n) => proposal(n, input.read(n.k), outer)),
      {
        cost: outer ? 2.1 : 1.75,
        beam: outer ? 380 : 360,
        look: 0.6,
      },
    );
  let prior = fit(tail);
  let probes = trial.probes + prior.probes;
  // A small drift can introduce a spurious pair of opposite turns on
  // the far side. Allow one more refinement if the first two disagree.
  for (let pass = 0; pass < 2; pass++) {
    const before = prior.nodes.filter((n) => n.action.token);
    if (!before.some((n) => completedBase(n.state) >= 0)) return;
    const next = fit(prior.nodes.map((n, i) => (i ? realign(n, input.read(n.k), size) : n)));
    probes += next.probes;
    const after = next.nodes.filter((n) => n.action.token);
    const base = after.findIndex((n) => completedBase(n.state) >= 0);
    if (base < 0) return;
    const stable = after.slice(0, base + 1).every(
      (n, i) =>
        n.action === before[i]?.action &&
        Math.abs(input.rows[n.k].time - input.rows[before[i].k].time) < 0.13,
    );
    if (stable) {
      const added = next.nodes.slice(1);
      const joined = nodes.slice(0, offset + 1).concat(added);
      const reads = trial.reads
        .slice(0, offset + 1)
        .concat(added.map((n) => readCaps(n.pose, input.read(n.k), outer)));
      const evidence = spans(joined, reads, { window: 100, decay: 38 });
      return { ...trial, nodes: joined, reads, evidence, baseCount: count + base + 1, probes };
    }
    prior = next;
  }
}
