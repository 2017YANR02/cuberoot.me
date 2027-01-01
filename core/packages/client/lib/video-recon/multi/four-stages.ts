import { VC_FACE_LETTER as faces } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { TIMER_COLOR_NAMES } from '@cuberoot/shared/timer/color-subsets';
import { isCross, isOll } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { isSlotSolved } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { solved } from '@cuberoot/shared/timer/reconstruct/state';
import { CUBE_COLOR_LETTER_FOR_FACE } from '../../cube-colors';
import { cubeGeometry, rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns } from './geometry';
import type { MultiResult } from './types';

function buildModel() {
  const cube = cubeGeometry(4);
  const turns = new Map(cube.turns.map(turn => [turn.token, turn]));
  const rotations = rigidOrientations(cube);
  // Two wing stickers on each side of the same edge. Group by physical
  // coordinates so no private sticker numbering leaks into the notation.
  const edges = new Map<string, number[]>();
  cube.slots.forEach(({ center }, i) => {
    const address = center.map(x => Math.abs(x) > 1 ? Math.sign(x) : 0);
    if (address.filter(Boolean).length !== 2) return;
    const key = address.join(',');
    if (!edges.has(key)) edges.set(key, []);
    edges.get(key)!.push(i);
  });
  const down = faces.map((_, i) => rotations.find(r => (r.to[i * 16] >> 4) === faces.indexOf('D'))!);
  return { cube, turns, edges: [...edges.values()], down };
}

let model: ReturnType<typeof buildModel> | undefined;
const color = (n: number) => CUBE_COLOR_LETTER_FOR_FACE[faces[n]];

function snapshot(state: Uint8Array, edges: number[][]) {
  const centers = faces.map((_, f) => {
    const start = 16 * f, c = state[start + 5];
    return [6, 9, 10].every(i => state[start + i] === c) ? c : -1;
  });
  const pieces = new Set<string>(centers.filter(c => c >= 0).map(color));
  for (const [a, b, c, d] of edges) {
    if (state[a] !== state[b] || state[c] !== state[d]) continue;
    const side = [state[a], state[c]].sort((x, y) => x % 3 - y % 3);
    pieces.add(color(side[0]) + color(side[1]));
  }
  return { state, centers, pieces, reduced: pieces.size === 18 };
}

type Snapshot = ReturnType<typeof snapshot>;

// After reduction, use exactly the same face order and CFOP predicates as
// the timer. Reorient each snapshot independently to follow whole-cube turns.
function cfop(row: Snapshot, bottom: number, { down }: ReturnType<typeof buildModel>) {
  if (!row.reduced) return;
  const state = applyTurn(row.state, down[row.centers.indexOf(bottom)]);
  const reduced = solved(3);
  faces.forEach((face, f) => {
    reduced[face] = [0, 1, 3, 4, 5, 7, 12, 13, 15].map(i => faces[state[f * 16 + i]]);
  });
  if (!isCross(reduced)) return;
  const slots = (['FR', 'FL', 'BL', 'BR'] as const).filter(id => isSlotSolved(reduced, id));
  const oriented = [1, 3, 5, 7].filter(i => reduced.U[i] === reduced.U[4]).length;
  const oll = slots.length === 4 && isOll(reduced);
  // After a normal PLL, a pair of exchanged edge groups can remain.
  // Allow any AUF by using the two corners on each side as the baseline.
  const sides = [reduced.F, reduced.R, reduced.B, reduced.L];
  const twoEdges = oll && sides.every(side => side[0] === side[2]) &&
    sides.filter(side => side[1] !== side[0]).length === 2;
  return { pairs: slots.length, oriented, oll, twoEdges };
}

const pairNames = ['1st pair', '2nd pair', '3rd pair', '4th pair'];

function stages(states: Snapshot[], geometry: ReturnType<typeof buildModel>) {
  const end = states.length - 1;
  const first = states.findIndex(row => row.reduced);
  const reduction = first < 0 ? end : first;
  const labels = new Map<number, string[]>();
  const mark = (i: number, label: string) => {
    if (i > 0) labels.set(i, [...(labels.get(i) ?? []), label]);
  };
  const approaches = first < 0 ? [] : faces.map((_, color) => {
    const rows = states.slice(first).map(row => cfop(row, color, geometry));
    return { color, rows, cross: rows.findIndex(Boolean), f2l: rows.findIndex(row => row?.pairs === 4) };
  }).filter(a => a.cross >= 0 && a.f2l >= 0).sort((a, b) => a.cross - b.cross || a.f2l - b.f2l);
  const best = approaches[0];
  const completed = new Set<string>();
  const bottom = best && color(best.color);
  let centersDone = false;
  let crossPaired = false;
  for (let i = 0; i <= reduction; i++) {
    const row = states[i];
    const centersAligned = !row.centers.includes(-1);
    // A slice can temporarily break every side center and several pairs.
    // Record center milestones up to the first six, then compare paired
    // wings only at restored centers. Yau cross edges can precede that.
    for (const piece of row.pieces) {
      if (completed.has(piece)) continue;
      const center = piece.length === 1;
      if (!center) {
        const early = !centersDone && bottom && piece.includes(bottom);
        if (!centersAligned && (!early || !row.pieces.has(bottom) ||
          states.slice(i + 1, Math.min(reduction + 1, i + 4)).some(s => !s.pieces.has(piece)))) continue;
        if (centersAligned && bottom && (!crossPaired || !states[i - 1]?.centers.includes(-1)) &&
          !piece.includes(bottom) && i !== reduction) continue;
      }
      completed.add(piece);
      mark(i, center && labels.has(i) ? TIMER_COLOR_NAMES[piece as keyof typeof TIMER_COLOR_NAMES].en : piece);
    }
    centersDone ||= centersAligned;
    crossPaired ||= centersAligned && [...row.pieces].filter(p => p.length === 2 && p.includes(bottom)).length === 4;
  }
  if (!best || first + best.cross === end) return labels;
  const { rows, cross, f2l } = best;
  if (cross > 0) mark(first + cross, color(best.color) + ' cross');
  const oll = rows.findIndex(row => row?.oll);
  const pll = oll !== -1 && rows.length - oll > 2;
  for (let n = 1; n <= 4; n++) {
    const i = rows.findIndex(row => row && row.pairs >= n);
    if (i <= cross) continue;
    const eo = n === 4 && !pll && rows[i]!.oriented === 4 && rows[i - 1]?.oriented !== 4;
    mark(first + i, pairNames[n - 1] + (eo ? '/ZBLS' : ''));
  }
  const last = rows[f2l]!;
  const parity = last.oriented % 2 !== 0;
  if (parity) {
    const corrected = rows.findIndex((row, i) => i > f2l && row?.pairs === 4 && row.oriented % 2 === 0);
    if (corrected >= 0) mark(first + corrected, 'OLL parity');
  }
  // A final AUF belongs with the preceding last-layer algorithm.
  if (pll && oll > f2l && !labels.has(first + oll)) mark(first + oll, 'OLL');
  if (first + f2l < end && !labels.has(end)) {
    const swap = rows.findIndex(row => row?.twoEdges);
    if (swap >= 0 && states.slice(first + swap + 1).some(row => !row.reduced)) {
      if (swap > oll && !labels.has(first + swap)) mark(first + swap, 'PLL');
      mark(end, 'PLL parity');
    } else mark(end, pll ? 'PLL' : last.oriented === 4 ? 'ZBLL' : 'LL');
  }
  return labels;
}

/** Only the observed turns and their own setup decide the line boundaries.
 * Website solutions, expected step counts and elapsed times are never inputs. */
export function fourStageText(result: MultiResult): string {
  const geometry = model ??= buildModel();
  const { cube, turns, edges } = geometry;
  const { moves, initialGrip = '' } = result;
  const setup = [result.segment?.setup ?? result.scramble, initialGrip].join(' ');
  let state = playTurns(cube, cube.parse(setup));
  const states = [snapshot(state, edges)];
  for (const move of moves) {
    state = applyTurn(state, turns.get(cube.parse(move.token)[0])!);
    states.push(snapshot(state, edges));
  }
  const labels = stages(states, geometry);
  const lines = initialGrip ? [initialGrip + ' // inspection'] : [];
  let words: string[] = [];
  for (const [index, move] of moves.entries()) {
    // Preserve the explicit width of back turns, including legacy aliases.
    words.push(move.token.replace(/^(\d*)b(?=2?'?$)/, '$1Bw')
      .replace(/^(\d*)([URFDL])w/, (_, n, face) => n + face.toLowerCase()));
    const tags = labels.get(index + 1);
    if (tags || index === moves.length - 1) {
      lines.push(words.join(' ') + (tags ? ' // ' + tags.join('/') : ''));
      words = [];
    }
  }
  return lines.join('\n');
}
