import { parseSq1Algorithm } from '@cuberoot/shared/sq1-notation';
import { applySq1Move, isSlashValid, movesToString, solvedSq1, type Sq1Move } from './engine/sq1/sq1State';

/** Keep each box's grammar independent. In particular, a trailing // comment
 * in the setup must not swallow the inverse of an end-anchored solution. */
export function planSq1Playback(setupText: string, algText: string, endAnchor: boolean) {
  const setup = parseSq1Algorithm(setupText);
  const alg = parseSq1Algorithm(algText);
  const safe = (move: Sq1Move) => move.kind !== 'turn'
    || (Number.isSafeInteger(move.top) && Number.isSafeInteger(move.bot));
  let state = solvedSq1();
  // An unaligned layer is legal until a slash would split a corner. Validate
  // from the actual setup, including the grip after x2/y2/z2 reorientations.
  const blockedStep = (moves: Sq1Move[]) => {
    for (let i = 0; i < moves.length; i++) {
      if (moves[i].kind === 'slice' && !isSlashValid(state)) return i + 1;
      state = applySq1Move(state, moves[i]);
    }
    return 0;
  };
  const setupParsed = !setup.invalid.length && setup.tokens.every(safe);
  const setupBlocked = setupParsed ? blockedStep(setup.tokens) : 0;
  const setupValid = setupParsed && !setupBlocked;
  const algParsed = !alg.invalid.length && alg.tokens.every(safe);
  let effectiveSetup = setupText;
  let algBlocked = 0;
  if (setupValid && algParsed) {
    if (endAnchor) {
      const inverse = alg.tokens.slice().reverse().map((move): Sq1Move =>
        move.kind === 'turn' ? { kind: 'turn', top: -move.top, bot: -move.bot } : move);
      const blocked = blockedStep(inverse);
      if (blocked) algBlocked = inverse.length - blocked + 1;
      else effectiveSetup = movesToString([...setup.tokens, ...inverse]);
    }
    if (!algBlocked) algBlocked = blockedStep(alg.tokens);
  }
  const algValid = algParsed && !algBlocked;
  return {
    setupValid, setupBlocked, algValid, algBlocked, effectiveSetup,
    actions: setupValid && algValid ? alg.tokens : [],
  };
}

// Both renderers consume WCA grips. Only the Sarah editor needs relabeling,
// or a generated R (DRB) would be replayed as Sarah R (URB).
const SARAH_GRIP: Record<string, string> = { L: 'l', R: 'r', B: 'b', U: 'B' };
export function skewbScrambleToSarah(wca: string): string {
  return wca.replace(/\b[LRBU]\b/g, grip => SARAH_GRIP[grip]);
}
