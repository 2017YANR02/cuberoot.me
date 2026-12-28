import type { CubeFace } from '@/lib/cube-colors';
import { invertAlg, rotateAlg, simplifyAlg } from '@/lib/cube3';
import { applyAlg, solvedCube, toFacelets, cornerFaceletIdx, edgeFaceletIdx, CORNER_COLORS, EDGE_COLORS, type Cube333 } from '@/lib/lsll/cube333';
import { buildFaceletMap } from '@/components/sim-embed/faceletMap';
import { F2L_SLOTS, PSF2L_SLOT_PAIRS, type Psf2lSlotPair, type F2LSlot } from '@/lib/f2l-slots';
import { FM_DIM, FM_OUTLINE, FM_REGULAR, stickeringMaskFn, type StickeringMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import practice from '../../tutorial/f2l/data/practice-algs.json';
import { FACE_LETTERS, pieceFacelets, sample } from './challenge';
import type { PredictBoardChallenge } from './puzzle_challenge';

export const PAIR_COUNTS = [2, 3, 4] as const;
export type PairCount = typeof PAIR_COUNTS[number];
const SLOTS = F2L_SLOTS.map((_, i) => i);
export const ADJACENT = PSF2L_SLOT_PAIRS.filter(pair => {
  const [a, b] = pair.split('+');
  return a[0] === b[0] || a[1] === b[1];
});
export const DIAGONAL = PSF2L_SLOT_PAIRS.filter(pair => !ADJACENT.includes(pair));

export function freeSlots(filled: Psf2lSlotPair, first: F2LSlot | null) {
  const open = F2L_SLOTS.filter(slot => !filled.includes(slot));
  if (first === open[1]) open.reverse();
  return open;
}
const addresses = buildFaceletMap(3);
export const crossMask = stickeringMaskFn(3, 'Cross')!;

// The tutorial's 41 FR cases. Use a face-turn solution in the original grip.
// A final y only changes the grip after insertion.
export const insertions = practice.cases.map(({ name, algs }) => {
  const moves = algs.map(a => a.alg.replace(/ y[2']?$/, '')).find(a => /^[URFDLB2' ]+$/.test(a));
  if (!moves) throw new Error('No face-turn insertion for ' + name);
  return moves;
});

function pairAt(state: Cube333, slot: number) {
  return {
    corner: pieceFacelets(state, 'corner', slot + 4),
    edge: pieceFacelets(state, 'edge', slot + 8),
  };
}

type Pair = ReturnType<typeof pairAt>;
export function stickers(pair: Pair) {
  return [...pair.corner, ...pair.edge];
}

export interface PairQuiz {
  first: F2LSlot;
  target: F2LSlot;
  colors: CubeFace[];
  options: Pair[];
  correct: number;
  baseMask: StickeringMaskFn;
  mask: StickeringMaskFn;
}

/** Every choice triggers the replay, but only a correct first answer advances. */
export function canAdvancePair(quiz: PairQuiz | undefined, selected: number | null, reviewingHistory: boolean) {
  return !reviewingHistory && quiz !== undefined && selected === quiz.correct;
}

export type Prediction = PredictBoardChallenge & { quiz?: PairQuiz };

function questionMask(start: Cube333, slots: number[]) {
  // The board paints the starting position onto its home pieces, then animates it.
  const pairs = new Map<number, number>();
  slots.forEach((slot, index) => {
    for (const i of stickers(pairAt(start, slot))) pairs.set(addresses[i].cube, index);
  });
  // A solved slot is fixed in the starting frame. Keep it visible as a dim
  // reference in both the question and all four options.
  const filled = new Set(SLOTS.filter(i => !slots.includes(i)).flatMap(i => [
    addresses[cornerFaceletIdx(i + 4)[0]].cube, addresses[edgeFaceletIdx(i + 8)[0]].cube,
  ]));
  const baseMask: StickeringMaskFn = (piece, face) => filled.has(piece) ? FM_DIM : crossMask(piece, face);
  const mask: StickeringMaskFn = (piece, face) => {
    const index = pairs.get(piece);
    if (index === undefined) return baseMask(piece, face);
    return index === 1 ? FM_OUTLINE : FM_REGULAR;
  };
  return { baseMask, mask };
}

// Give each corner and edge exactly two appearances. Frequency alone cannot
// identify the correct pair. Keep the cyclic order of the physical stickers.
function alternative(indices: number[], random: () => number) {
  const top = indices.findIndex(i => i < 9);
  if (top === -1 || random() < 0.4) {
    const offset = 1 + Math.floor(random() * (indices.length - 1));
    return indices.slice(offset).concat(indices.slice(0, offset));
  }
  const slot = indices.length === 3 ? cornerFaceletIdx : edgeFaceletIdx;
  const positions = [0, 1, 2, 3].map(slot).filter(p => p[0] !== indices[top]);
  const other = positions[Math.floor(random() * positions.length)];
  return indices.map((_, i) => other[(i - top + indices.length) % indices.length]);
}

export function generatePairQuiz(count: PairCount, filled: Psf2lSlotPair, leading: F2LSlot | null, random = Math.random) {
  const fixed = freeSlots(filled, leading).map(name => F2L_SLOTS.indexOf(name));
  // Undo later insertions first. Each insertion preserves the other three slots.
  // Exclude a stationary target and answers hidden entirely behind the BL slot.
  for (let attempt = 0; attempt <= 12; attempt++) {
    const fallback = attempt === 12;
    const slots = count === 2 ? fixed : fallback ? SLOTS.slice(0, count) : sample(SLOTS, count, random);
    const [first, target] = slots;
    const solutions = slots.map(slot => {
      const alg = fallback ? "R U R'" : insertions[Math.floor(random() * insertions.length)];
      const auf = fallback ? '' : ['', 'U', 'U2', "U'"][Math.floor(random() * 4)];
      return simplifyAlg(auf + ' ' + rotateAlg(alg, 'y', slot));
    });
    const placement = invertAlg(solutions.join(' '));
    const start = applyAlg(solvedCube(), placement);
    const end = applyAlg(start, solutions[0]);
    const answer = pairAt(end, target);
    const before = stickers(pairAt(start, target));
    if (stickers(answer).every((i, k) => i === before[k])) continue;
    if (F2L_SLOTS[target] === 'BL' && (!answer.corner.some(i => i < 9) || !answer.edge.some(i => i < 9))) continue;

    const corner = alternative(answer.corner, random);
    const edge = alternative(answer.edge, random);
    const options = sample([answer, { ...answer, corner }, { ...answer, edge }, { corner, edge }], 4, random);
    const quiz: PairQuiz = {
      first: F2L_SLOTS[first], target: F2L_SLOTS[target],
      colors: [...CORNER_COLORS[target + 4], ...EDGE_COLORS[target + 8]].map(i => FACE_LETTERS[i]),
      options, correct: options.indexOf(answer), ...questionMask(start, slots),
    };
    return {
      moves: solutions[0].split(' '), placement, slots, quiz, targets: [],
      startColors: [...toFacelets(start).toUpperCase()], startFacelets: [],
    };
  }
  throw new Error('F+F fallback must move the target pair');
}
