import { cubeGeometry } from './cube-geometry';
import { fixedReadout, samplingCaps, type Readout } from './evidence';
import type { PuzzleGeometry, Turn } from './geometry';
import type { GridTrack } from './grid-trajectory';
import type { Track } from './motion';
import { viewpoint } from './camera-fit';
import { rotate } from './projection';

/** After reduction, the outer-layer action on each edge strip is exactly
 * the action on a single edge of a 3x3. Project the individual NxN stickers
 * first. The smaller search space is valid only while they stay together. */
export const reduced = cubeGeometry(3);
export const outerActions = reduced.turns.filter(t => /^[URFDLB]2?'?$/.test(t.token));
export const border = Array.from({ length: 54 }, (_, i) => i).filter(i => i % 9 !== 4);
export const rowSize = 54 * 6;

/** Map a full NxN turn onto the 3x3 boundary model used by the reduced
 * search. A candidate is kept only when every full sticker in one collapsed
 * group lands in the same collapsed destination group. This preserves the
 * exact boundary permutation while allowing wide and inner turns to compete
 * with ordinary outer turns. */
function collapseIndex(order: number) {
  const cell = (i: number) => i === 0 ? 0 : i === order - 1 ? 2 : 1;
  return Uint8Array.from({ length: 6 * order * order }, (_, i) =>
    Math.floor(i / (order * order)) * 9 + cell(i % order)
      + 3 * cell(Math.floor(i / order) % order));
}

function projectedTurn(turn: Turn, groups: Uint8Array) {
  const to = new Uint16Array(54).fill(0);
  const seen = new Uint8Array(54);
  for (let source = 0; source < groups.length; source++) {
    const from = groups[source], destination = groups[turn.to[source]];
    if (seen[from] && to[from] !== destination) return;
    seen[from] = 1;
    to[from] = destination;
  }
  if (seen.some(v => !v)) return;
  if (to.every((destination, source) => destination === source)) return;
  const slots: number[] = [];
  for (let source = 0; source < to.length; source++) if (to[source] !== source) slots.push(source);
  return { ...turn, to, spins: turn.spins.map(spin => ({ ...spin, slots })) };
}

const mappedActions = new Map<number, readonly Turn[]>();
export function outerActionsFor(order: number) {
  const cached = mappedActions.get(order);
  if (cached) return cached;
  if (order <= 3) {
    mappedActions.set(order, outerActions);
    return outerActions;
  }
  const groups = collapseIndex(order);
  const full = cubeGeometry(order);
  // Preserve both signed half turns. They have the same final permutation
  // but their intermediate sticker positions are different. A collapsed
  // outer turn also retains the rotating centre sample in the 3x3 model.
  const byName = new Map(full.turns.map(t => [t.token, t]));
  // Only the sticker samples are reduced. Layer masks must use the physical order.
  const result: Turn[] = outerActions.map(t => ({ ...t, cube: byName.get(t.token)!.cube }));
  const seen = new Set(result.map(t => t.to.join(',')));
  for (const turn of full.turns) {
    if (turn.rotation || turn.setupOnly) continue;
    const projected = projectedTurn(turn, groups);
    if (!projected) continue;
    const key = projected.to.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(projected);
    if (turn.token.endsWith('2')) {
      const inverse = byName.get(turn.inverse);
      const reverse = inverse && projectedTurn(inverse, groups);
      if (reverse) result.push(reverse);
    }
  }
  mappedActions.set(order, result);
  return result;
}

function collapse(order: number) {
  const index = collapseIndex(order);
  const mass = new Uint8Array(54);
  for (const i of index) mass[i]++;
  // Adjacent edge samples are highly correlated, particularly when a
  // thumb casts a shadow. A seven-layer edge cannot cast five full votes.
  const weights = Float32Array.from(index, i => Math.pow(mass[i], -.76));
  function values(read: Readout) {
    const output = new Float32Array(rowSize);
    for (let i = 0; i < index.length; i++) {
      const offset = 6 * index[i];
      for (let k = 0; k < 6; k++) output[offset + k] += weights[i] * read.values[6 * i + k];
    }
    return output;
  }
  function aggregate(src: Float32Array) {
    const out = new Float32Array(54);
    for (let i = 0; i < index.length; i++) out[index[i]] += weights[i] * src[i];
    return out;
  }
  return { values, aggregate };
}

export function observeGrid(puzzle: PuzzleGeometry, track: GridTrack[]) {
  const caps = samplingCaps(puzzle);
  const { values, aggregate } = collapse(Number(puzzle.id[0]));
  return track.map(({ pose, frame, mass, centerScore }) => {
    const row: Track = { pose, frame, view: viewpoint(pose), motion: 0, fit: pose.score };
    const read = fixedReadout(puzzle, caps, row);
    const fixed = values(read);
    const cache = new Map<number, Float32Array>();
    const transition = (turn: Turn, phase: number) => {
      const { axis, radians } = turn.spins[0];
      const angle = Math.round(8 * (1 - phase) * radians / Math.PI);
      if (!angle) return fixed;
      const key = axis.findIndex(v => v !== 0) * 20 + angle;
      const hit = cache.get(key);
      if (hit) return hit;
      // Reverse time. Colours refer to the state *after* this transition.
      const adjust = (v: typeof axis) => rotate(v, axis, angle * Math.PI / 8);
      const rotated = { ...pose, right: adjust(pose.right), up: adjust(pose.up), toward: adjust(pose.toward) };
      const out = values(fixedReadout(puzzle, caps, { ...row, pose: rotated }));
      cache.set(key, out);
      return out;
    };
    return {
      ...row, centerScore, mass, fixed, transition,
      counts: aggregate(read.counts), visible: aggregate(read.visible),
      // Keep the uncollapsed readout for high-order alias disambiguation.
      // Existing reduced consumers continue to use fixed/counts/visible.
      fullValues: read.values, fullCounts: read.counts,
    };
  });
}
export type GridEvidence = ReturnType<typeof observeGrid>[number];

export function gridAgreement(row: GridEvidence, state: Uint8Array) {
  let hit = 0, mass = 0, visible = 0;
  let faces = 0, onFace = 0;
  for (let f = 0; f < 6; f++) {
    onFace = 0;
    for (let k = 0; k < 9; k++) {
      if (k === 4) continue;
      const i = 9 * f + k;
      const count = row.counts[i];
      visible += row.visible[i];
      mass += count;
      hit += Math.max(0, row.fixed[6 * i + state[i]] + .62 * count);
      onFace += count;
    }
    if (onFace >= 1.25) faces++;
  }
  return { fit: hit / Math.max(.01, mass), coverage: mass / Math.max(.01, visible), mass, faces };
}
