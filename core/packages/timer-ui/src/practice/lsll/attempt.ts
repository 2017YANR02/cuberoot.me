import { prepareTrainingReconstruction } from '@cuberoot/shared/timer/reconstruct/recon-text';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { applyAlg, extractLsll, isSolved, solvedCube } from './cube333';
import { canonicalKey } from './model';
import type { Pair } from './chain';

export type Turn = { m: string; ts: number };
export type ChainAttempt = { target?: Pair; moves?: Turn[]; actual?: number; missed?: boolean };

export function practiceTurn(move: string, orientation: string, elapsed: number) {
  const m = normalizeWcaScramble(invertMoveString(orientation) + ' ' + move);
  return m ? { m, ts: Math.max(0, elapsed) } : null;
}

// Use the same gesture boundaries and AUF-aware recognition time as random CFZB.
export function replayChain(scramble: string, moves: Turn[], timeMs: number) {
  if (!moves.length) return null;
  try {
    const setup = normalizeWcaScramble(scramble);
    if (!setup) return null;
    const report = prepareTrainingReconstruction({ event: 'cfzb', scramble: setup, moves, timeMs }, 'en');
    const split = report.stages[0].toIdx + 1;
    if (!split) return null;
    const alg = (a: Turn[]) => a.map(t => t.m).join(' ');
    const middle = applyAlg(solvedCube(), setup + ' ' + alg(moves.slice(0, split)));
    const mid = extractLsll(middle);
    if ('broken' in mid || mid.state.cp[4] !== 4 || mid.state.co[4] || mid.state.ep[4] !== 4 || mid.state.eo.some(Boolean)) return null;
    if (!isSolved(applyAlg(middle, alg(moves.slice(split))))) return null;
    return { actual: canonicalKey(mid.state), middle, stages: report.stages, lines: report.recon.lines };
  } catch { return null; }
}
