import { CORNER_FACELET, EDGE_FACELET } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { applyScramble, cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { normalizeWcaScramble } from '../normalize_wca_scramble';
import { simplifyAlg } from '../recon/cube3';
import { COLL_ALGS, OLL_ALGS, PLL_ALGS, ZBLL_ALGS } from './trainer-scramble';
import type { CnMode } from './color-neutral';
import { applyMoves, solved, toFaceletString } from './reconstruct/state';
import { stepSolvedInFrame } from './reconstruct/steps';
import { timerSmartCubeTrainingComplete, timerSmartCubeTrainingFrames, timerSmartCubeTrainingStep } from './smart-cube-training';
import { TRAINING_F2L_SLOTS, trainingStickersHome, timerTrainingStartValid } from './training-state-scramble';

export const TRAINING_GOALS = {
  f2l: { zh: '完成四组 F2L，保留底十字', en: 'Solve all four pairs and keep the cross' },
  cll: { zh: '复原四个顶角，顶棱不限', en: 'Solve the top corners, leaving edges free' },
  eocp: { zh: '顶棱定向、顶角归位，角块色向不限', en: 'Orient the edges and permute the corners' },
  '2gll': { zh: '用 R、U 复原顶层并对齐', en: 'Solve and align the last layer using R and U' },
  zzll: { zh: '从顶棱定向且对棱配对开始，复原并对齐', en: 'Solve and align the phased last layer' },
  lse: { zh: '复原最后六棱并对齐', en: 'Solve the last six edges and align the cube' },
  l10p: { zh: '先做 CMLL，再做 LSE 并对齐', en: 'Finish CMLL, then solve LSE and align' },
} as const;
export type TrainingSolutionEvent = keyof typeof TRAINING_GOALS;
export function hasTrainingSolution(event: string): event is TrainingSolutionEvent {
  return Object.hasOwn(TRAINING_GOALS, event);
}

export interface TrainingSolutionLine { stage: string; moves: string }

const U = ['U', "U'", 'U2'];
const sune = "R U R' U R U2 R'";
const tPerm = "R U R' U' R' F R2 U' R' U' R U R' F'";
const uPerm = "R U' R U R U R U' R' U' R2";
const edgeOrientation = "F R U R' U' F'";

function inverse(alg: string) {
  return alg.split(' ').reverse().map(m => m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'").join(' ');
}

// Derive each action from the same turns as playback, including moving M centres.
function action(alg: string) {
  const markers = solved(3);
  let i = 0;
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B'] as const) {
    markers[face] = markers[face].map(() => String.fromCharCode(i++) as typeof face);
  }
  const perm = Array.from(toFaceletString(applyMoves(markers, 3, parseScramble(alg))), c => c.charCodeAt(0));
  return (state: string) => {
    let out = '';
    for (const j of perm) out += state[j];
    return out;
  };
}

// Small bidirectional searches over complete triggers. Project out unconstrained
// pieces so the route ends at the training goal, even for a partial solve.
function route(start: string, targets: string[], generators: string[]): string | null {
  if (targets.includes(start)) return '';
  const actions = generators.map(alg => ({ alg, undo: inverse(alg), turn: action(alg) }));
  const front = new Map([[start, '']]);
  const back = new Map(targets.map(target => [target, '']));
  let left = [start], right = targets;
  while (left.length && right.length && front.size + back.size < 24000) {
    const forward = left.length <= right.length;
    const own = forward ? front : back, other = forward ? back : front;
    const next: string[] = [];
    for (const state of forward ? left : right) {
      const prefix = own.get(state)!;
      for (const { alg, undo, turn } of actions) {
        const child = turn(state);
        if (own.has(child)) continue;
        const path = forward ? (prefix + ' ' + alg).trim() : (undo + ' ' + prefix).trim();
        const rest = other.get(child);
        if (rest !== undefined) return (forward ? path + ' ' + rest : rest + ' ' + path).trim();
        own.set(child, path);
        next.push(child);
      }
    }
    if (forward) left = next;
    else right = next;
  }
  return null;
}

function solvePairs(scramble: string): TrainingSolutionLine[] | null {
  const lines: TrainingSolutionLine[] = [];
  const slots = TRAINING_F2L_SLOTS.map((stickers, i) => ({
    stickers, name: ['FR', 'FL', 'BL', 'BR'][i],
    triggers: [['R', "F'"], ["L'", 'F'], ['L', "B'"], ["R'", 'B']][i]
      .flatMap(turn => U.map(u => [turn, u, inverse(turn)].join(' '))),
  }));
  for (let n = 0; n < 4; n++) {
    const state = applyScramble(scramble);
    const open = slots.filter(slot => !trainingStickersHome(state, slot.stickers));
    if (!open.length) break;
    const moves = [...U, ...open.flatMap(slot => slot.triggers)];
    let best: TrainingSolutionLine | undefined;
    for (const { stickers, name } of open) {
      const mask = [...SOLVED_3X3].map((c, i) => stickers.includes(i) ? c : '-').join('');
      const path = route(applyScramble(scramble, mask), [mask], moves);
      if (path && (!best || path.split(' ').length < best.moves.split(' ').length)) best = { stage: name, moves: path };
    }
    if (!best) return null;
    lines.push(best);
    scramble += ' ' + best.moves;
  }
  return lines;
}

// Match the existing library in the projected state, allowing U adjustments
// on both sides. Compare the inverse case so an algorithm is parsed only once.
function libraryRoute(start: string, target: string, algorithms: readonly string[], twoGen = false) {
  const auf = ['', ...U];
  const starts = new Map(auf.map(u => [applyScramble(u, start), u]));
  const ends = auf.map(u => ({ state: applyScramble(u, target), adjustment: u && inverse(u) }));
  for (const alg of algorithms) {
    const turns = normalizeWcaScramble(alg.replace(/^y[2']?\s+/, ''));
    if (!turns || (twoGen && /[FLBD]/.test(turns))) continue;
    const setup = inverse(turns);
    for (const { state, adjustment } of ends) {
      const before = starts.get(applyScramble(setup, state));
      if (before !== undefined) return [before, turns, adjustment].filter(Boolean).join(' ');
    }
  }
  return null;
}

function solveInFrame(event: TrainingSolutionEvent, scramble: string): TrainingSolutionLine[] | null {
  if (event === 'f2l') return solvePairs(scramble);
  const lines: TrainingSolutionLine[] = [];
  if (event === 'cll' || event === 'l10p' || event === 'eocp') {
    const eo = event === 'eocp';
    const mask = Array<string>(54).fill('-');
    CORNER_FACELET.slice(0, 4).forEach((corner, i) => {
      for (const j of corner) mask[j] = eo ? String(i) : SOLVED_3X3[j];
    });
    if (eo) for (const [top] of EDGE_FACELET.slice(0, 4)) mask[top] = 'U';
    const target = mask.join('');
    const targets = event === 'l10p' ? [target] : [target, ...U.map(u => applyScramble(u, target))];
    const trigger = eo ? edgeOrientation : sune;
    const start = applyScramble(scramble, target);
    const moves = libraryRoute(start, target, eo ? OLL_ALGS : [...COLL_ALGS, ...PLL_ALGS])
      ?? route(start, targets, [...U, trigger, inverse(trigger), tPerm]);
    if (!moves) return null;
    lines.push({ stage: event === 'l10p' ? 'CMLL' : event.toUpperCase(), moves });
    if (event !== 'l10p') return lines;
    scramble += ' ' + moves;
  }
  const roux = event === 'lse' || event === 'l10p';
  const actions = roux ? [...U, 'M', "M'", 'M2'] : [...U, sune, inverse(sune), uPerm, inverse(uPerm)];
  if (event === 'zzll') actions.push(tPerm);
  const start = applyScramble(scramble);
  const moves = (roux ? null : libraryRoute(start, SOLVED_3X3, [...ZBLL_ALGS, ...PLL_ALGS], event === '2gll'))
    ?? route(start, [SOLVED_3X3], actions);
  if (moves === null) return null;
  if (moves) lines.push({ stage: roux ? 'LSE' : event.toUpperCase(), moves });
  return lines;
}

/** Moves are local to the displayed grip. A CN rotation, if needed, comes first. */
export function timerTrainingSolution(event: TrainingSolutionEvent, raw: string, mode: CnMode): TrainingSolutionLine[] | null {
  const scramble = normalizeWcaScramble(raw);
  if (!scramble) return null;
  const state = applyScramble(scramble);
  for (const frame of timerSmartCubeTrainingFrames(event, state, '', mode)) {
    const local = frame ? normalizeWcaScramble(inverse(frame) + ' ' + scramble) : scramble;
    if (!local || !timerTrainingStartValid(event, applyScramble(local))) continue;
    const lines = solveInFrame(event, local);
    if (!lines?.length) return null;
    for (const line of lines) line.moves = simplifyAlg(line.moves);
    // An exact library match may include an extra AUF. Stop the hint on
    // the very move that would stop the smart timer in this frame.
    if (timerSmartCubeTrainingStep(event)) {
      let current = applyScramble(local);
      outer: for (const [index, line] of lines.entries()) {
        const moves = line.moves.split(' ');
        for (const [i, move] of moves.entries()) {
          current = cubeMove(current, move);
          if (timerSmartCubeTrainingComplete(event, current, '')) {
            line.moves = moves.slice(0, i + 1).join(' ');
            lines.length = index + 1;
            break outer;
          }
        }
      }
    }
    if (frame) lines[0].moves = frame + ' ' + lines[0].moves;
    const result = normalizeWcaScramble(scramble + ' ' + lines.map(line => line.moves).join(' '));
    if (result === null) return null;
    const end = applyScramble(result);
    const done = timerSmartCubeTrainingStep(event) ? timerSmartCubeTrainingComplete(event, end, frame)
      : stepSolvedInFrame('solved', end);
    return done ? lines : null;
  }
  return null;
}
