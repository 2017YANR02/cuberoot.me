import { invertMoveString, mergeAdjacentMoves } from '@cuberoot/shared/alg-notation';
import { findPhotoAlg } from '@cuberoot/shared/cube-photo/lookup';
import { pllCommentName } from '@cuberoot/shared/recon/alg-case-display';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import type { AlgFile } from '@cuberoot/shared/alg';
import { loadLibrarySource } from '@/lib/alg-library-cache';
import { preferredAlgSlot, readPreferredAlgItems, sortPreferredAlgs } from '@/lib/alg-preferred-algs';
import { practiceTextFromLink } from '@/lib/echo-phrase';
import type { Position } from './positions';

// A finishing U adjustment and a y rotation commute. Keep the player's
// execution intact and combine only the trailing setup adjustments.
function finishInFrame(alg: string, rotation: string) {
  const moves = [alg, rotation].join(' ').trim().split(/\s+/);
  const tail = moves.splice(moves.findLastIndex(move => !/^[Uy]2?'?$/.test(move)) + 1);
  return mergeAdjacentMoves([...moves, ...tail.filter(m => m[0] === 'U'), ...tail.filter(m => m[0] === 'y')].join(' '));
}

// A library solution may finish with the entire cube rotated. Echo builds its
// setup by inverting the moves, so we must reproduce centers as well as PLL.
export function alignedSolution(current: Position, file: AlgFile, preferences: Readonly<Record<string, string>>) {
  if (file.puzzle !== '3x3' || file.set !== 'pll') return null;
  const entry = file.cases.find(c => pllCommentName(c.name) === pllCommentName(current.name));
  if (!entry) return null;
  const preference = preferences[preferredAlgSlot(entry)];
  const ordered = sortPreferredAlgs(entry.algs[0] ?? [], preference).map(row => row.entry);
  const item = { ...entry, algs: [ordered, ...entry.algs.slice(1)] };
  const expected = toFaceletString(applyScramble(3, current.setup));
  const match = findPhotoAlg(expected, 'pll', { ...file, cases: [item] });
  if (!match?.caseId) return null;
  for (const { value } of CUBE_ORIENTATIONS) {
    const text = practiceTextFromLink(finishInFrame(match.alg, value));
    if (text && toFaceletString(applyScramble(3, invertMoveString(text))) === expected) {
      return { text, href: match.href };
    }
  }
  return null;
}

export async function solutionFor(current: Position) {
  const file = await loadLibrarySource('3x3', 'pll');
  return alignedSolution(current, file, readPreferredAlgItems('3x3', 'pll'));
}
