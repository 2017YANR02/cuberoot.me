import { CORNER_FACELET, EDGE_FACELET } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { smartCubeTargetFacelets } from '../smart_cube/cubie';
import { stepSolvedInFrame } from './reconstruct/steps';
import { timerSmartCubeTrainingComplete, trainingCornerPermutationSolved } from './smart-cube-training';

/** Candidate provider keys; filtering is shared by random and seeded workers. */
export const TIMER_TRAINING_STATE_KEYS = {
  f2l: 'f2l',
  cll: 'll', ell: 'ell', eocp: 'll', '2gll': '2gll',
  ollcp: 'll', zzll: 'zzll', zbls: 'zbls', cfzb: 'zbls', lse: 'roux-lse', l10p: 'roux-l10p',
} as const;
export type TimerTrainingStateEvent = keyof typeof TIMER_TRAINING_STATE_KEYS;
export function isTimerTrainingStateEvent(event: string): event is TimerTrainingStateEvent {
  return Object.prototype.hasOwnProperty.call(TIMER_TRAINING_STATE_KEYS, event);
}

// DFR, DLF, DBL, DRB with their matching middle-layer edges.
export const TRAINING_F2L_SLOTS = [8, 9, 10, 11].map((edge, index) =>
  [...CORNER_FACELET[index + 4], ...EDGE_FACELET[edge]]);

export function trainingStickersHome(state: string, stickers: readonly number[]): boolean {
  return stickers.every(i => state[i] === state[9 * Math.floor(i / 9) + 4]);
}

function onlyAufLeft(state: string): boolean {
  return stepSolvedInFrame('oll', state) && [9, 18, 36, 45].every(i =>
    state[i] === state[i + 1] && state[i] === state[i + 2]);
}

/** Evaluate the source state before colour-neutral rotation, in its own grip. */
export function timerTrainingStartValid(event: TimerTrainingStateEvent, state: string): boolean {
  if (state.length !== 54 || stepSolvedInFrame('solved', state)) return false;
  switch (event) {
    case 'f2l':
      return stepSolvedInFrame('cross', state) && !TRAINING_F2L_SLOTS.some(slot => trainingStickersHome(state, slot));
    case 'lse':
      return stepSolvedInFrame('sb', state) && CORNER_FACELET.every(corner => trainingStickersHome(state, corner));
    case 'l10p':
      return stepSolvedInFrame('sb', state) && !stepSolvedInFrame('cmll', state);
    case '2gll':
      return stepSolvedInFrame('eoll', state) && trainingCornerPermutationSolved(state) && !onlyAufLeft(state);
    case 'zzll': {
      // Phasing survives a U adjustment: opposite top edges carry opposite side colours.
      const front = state[EDGE_FACELET[1][1]], back = state[EDGE_FACELET[3][1]];
      const phased = [[13, 40], [22, 49]].some(pair => pair.every(i => state[i] === front || state[i] === back));
      return stepSolvedInFrame('eoll', state) && phased && !onlyAufLeft(state);
    }
    case 'cll': case 'ollcp': case 'eocp':
      return stepSolvedInFrame('f2l', state) && !stepSolvedInFrame(event === 'eocp' ? 'eoll' : 'oll', state)
        && !timerSmartCubeTrainingComplete(event, state, '');
    case 'ell': return stepSolvedInFrame('cll', state) && !onlyAufLeft(state);
    case 'cfzb': case 'zbls':
      return stepSolvedInFrame('cross', state) && !stepSolvedInFrame('f2l', state);
  }
}

export function generateTimerTrainingStateScramble(
  event: TimerTrainingStateEvent,
  generate: (key: string, attempt: number) => string,
): string {
  for (let attempt = 0; attempt < 64; attempt++) {
    const scramble = generate(TIMER_TRAINING_STATE_KEYS[event], attempt);
    // A random state may be solved; redraw instead of surfacing an empty scramble.
    if (!scramble.trim()) continue;
    const facelets = smartCubeTargetFacelets(scramble);
    if (!facelets) throw new Error(`Invalid training scramble: ${event}`);
    if (timerTrainingStartValid(event, facelets)) return scramble;
  }
  throw new Error(`Training generator could not produce an unfinished case: ${event}`);
}
