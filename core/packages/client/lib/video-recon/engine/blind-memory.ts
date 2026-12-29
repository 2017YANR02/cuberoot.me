import { CORNER_FACELET, EDGE_FACELET, cubieToFacelet, validateCubie, type CubieCube } from '@cuberoot/shared/cube-facelet';
import geometry from '../pose-fitter/tables/render-geometry.json';
import tables from '../pose-fitter/tables/move-tables.json';
import { buildColorTimeline } from './cube-colors';
import { fitMetrics, type BlindFrame } from './blind-execution';

const colors = ['white', 'red', 'green', 'yellow', 'orange', 'blue'];
const solved = tables.identity.map(i => tables.solved_colors[i]);
const rotations = (() => {
  const identity = solved.map((_, i) => i);
  const all = new Map([[identity.join(','), identity]]);
  for (const orientation of all.values()) {
    for (const indices of [tables.moves.x, tables.moves.y, tables.moves.z]) {
      const next = indices.map(i => orientation[i]);
      all.set(next.join(','), next);
    }
  }
  return [...all.values()];
})();

// Observation geometry is z-up with green at -y. Convert to the shared URFDLB
// facelet numbering before enforcing physical constraints.
const facelet = geometry.faces.map((face, i) => {
  const [x, y, z] = [0, 1, 2].map(axis =>
    Math.round(face.reduce((sum, vertex) => sum + vertex[axis], 0) / 4 / (geometry.cube_size / 3)));
  const axis = colors.indexOf(solved[i]);
  const [row, column] = [[-y, x], [-z, y], [-z, x], [y, x], [-z, -y], [-z, -x]][axis];
  return axis * 9 + 4 + row * 3 + column;
});
const centers = facelet.flatMap((slot, i) => slot % 9 === 4 ? [i] : []);

export async function observedOpening(frames: readonly BlindFrame[]): Promise<string | undefined> {
  const state = observedState(frames);
  if (!state) return;
  const { solve333 } = await import('../../kociemba/random_state');
  const scramble = await solve333(state);
  if (!scramble) return;
  const expected = cubieToFacelet(state);
  const actual = buildColorTimeline(scramble, []).initial;
  if (actual.every((color, i) => 'URFDLB'[colors.indexOf(color)] === expected[facelet[i]])) return scramble;
}

export function observedState(frames: readonly BlindFrame[]): CubieCube | undefined {
  const observations = frames.flatMap(frame => {
    const fit = frame.bank[0];
    if (!fit || frame.geometry_flagged || Math.max(...fit.angles.map(Math.abs)) >= 8 ||
      (fitMetrics(fit)?.robust_error ?? Infinity) > 0.08) return [];
    const view = new Map<number, number>();
    for (const [k, index] of fit.nearest.entries()) {
      const label = colors.indexOf(frame.colors[k]);
      if (!fit.valid[k] || label < 0 || index < 0 || index >= 54) continue;
      // Count a duplicate at most once and discard conflicting assignments.
      view.set(index, view.has(index) && view.get(index) !== label ? -1 : label);
    }
    for (const [i, label] of view) if (label < 0) view.delete(i);
    if (view.size < 6) return [];
    const options = rotations.filter(rot => centers.every(i => !view.has(i) || solved[rot[i]] === colors[view.get(i)!]));
    return options.length ? [{ view, options }] : [];
  });
  const votes = solved.map(() => colors.map(() => 0));
  const add = (view: Map<number, number>, rot: number[]) => {
    for (const [i, label] of view) votes[facelet[rot[i]]][label]++;
  };
  const seeds = observations.filter(row => row.options.length === 1);
  if (seeds.length < 8) return;
  for (const { view, options } of seeds) add(view, options[0]);
  // Resolve partial views against fixed center-anchored evidence. Never allow
  // an uncertain orientation to reinforce itself in a later vote.
  const anchors = votes.map(counts => {
    const [best, next] = [...counts].sort((a, b) => b - a);
    return best - next >= 3 ? counts.indexOf(best) : -1;
  });
  for (const { view, options } of observations) {
    if (options.length < 2) continue;
    const ranked = options.map(rot => {
      let score = 0;
      for (const [i, label] of view) {
        const anchor = anchors[facelet[rot[i]]];
        if (anchor >= 0 && !centers.includes(i)) score += anchor === label ? 1 : -1;
      }
      return { rot, score };
    }).sort((a, b) => b.score - a.score);
    if (ranked[0].score >= 4 && ranked[0].score - ranked[1].score >= 3) add(view, ranked[0].rot);
  }
  const stickers = votes.filter((_, i) => i % 9 !== 4);
  const total = stickers.flat().reduce((sum, n) => sum + n, 0);
  const matching = stickers.reduce((sum, row) => sum + Math.max(...row), 0);
  if (total < 180 || matching < total * 0.9 || stickers.filter(row => row.some(Boolean)).length < 42) return;
  return uniquePosition(votes);
}

function uniquePosition(votes: number[][]): CubieCube | undefined {
  const orbit = (slots: readonly (readonly number[])[]) => {
    const base = slots[0].length;
    const options = slots.map(location => slots.flatMap((piece, p) => piece.flatMap((_, o) => {
      const agrees = piece.every((sticker, k) => {
        const row = votes[location[(k + o) % base]];
        return row[Math.floor(sticker / 9)] === Math.max(...row);
      });
      return agrees ? [{ p, o }] : [];
    })));
    const solutions: { pieces: number[]; orientations: number[] }[][] = [[], []];
    let visits = 0;
    function visit(pieces: number[], orientations: number[], used: number, twist: number, parity: number) {
      if (++visits > 10000) return;
      if (pieces.length === slots.length) {
        if (!twist && solutions[parity].length < 2) solutions[parity].push({ pieces, orientations });
        return;
      }
      for (const { p, o } of options[pieces.length]) {
        if (used & (1 << p)) continue;
        const inversions = pieces.filter(piece => piece > p).length;
        visit([...pieces, p], [...orientations, o], used | (1 << p), (twist + o) % base, parity ^ (inversions % 2));
      }
    }
    visit([], [], 0, 0, 0);
    return visits <= 10000 ? solutions : undefined;
  };
  const corners = orbit(CORNER_FACELET);
  const edges = orbit(EDGE_FACELET);
  if (!corners || !edges) return;
  const candidates = corners.flatMap((set, parity) => set.flatMap(c => edges[parity].map(e =>
    ({ cp: c.pieces, co: c.orientations, ep: e.pieces, eo: e.orientations }))));
  if (candidates.length === 1 && !validateCubie(candidates[0])) return candidates[0];
}
