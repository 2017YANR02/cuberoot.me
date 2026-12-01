import { applyScramble, cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { CORNER_FACELET, EDGE_FACELET } from '@cuberoot/shared/cube-facelet';
import { DAISY_PRACTICE_TARGET } from '../daisy-practice';

const CORNER_TARGET = 5;
const EDGE_DISTANCE_TARGET = 3;
const faceTurns = Array.from('URFDLB', face => [face, `${face}'`, `${face}2`]).flat();

function whiteEdgeKey(state: string, matchSideColors: boolean): string {
  const stickers: string[] = [];
  for (const [a, b] of EDGE_FACELET) {
    if (state[a] === 'D') stickers.push(`${a}${matchSideColors ? state[b] : ''}`);
    else if (state[b] === 'D') stickers.push(`${b}${matchSideColors ? state[a] : ''}`);
  }
  return stickers.join(',');
}

/** Work backward from each goal and record only the white-edge pattern. */
function nearbyWhiteEdges(goal: string, matchSideColors: boolean): ReadonlyMap<string, number> {
  const distances = new Map<string, number>();
  let frontier = [goal];
  for (let distance = 0; distance < EDGE_DISTANCE_TARGET; distance++) {
    const next: string[] = [];
    for (const state of frontier) {
      const key = whiteEdgeKey(state, matchSideColors);
      if (distances.has(key)) continue;
      distances.set(key, distance);
      if (distance + 1 < EDGE_DISTANCE_TARGET) {
        for (const move of faceTurns) next.push(cubeMove(state, move));
      }
    }
    frontier = next;
  }
  return distances;
}

const nearDaisy = nearbyWhiteEdges(applyScramble(DAISY_PRACTICE_TARGET), false);
const nearCross = nearbyWhiteEdges(SOLVED_3X3, true);

/** Scores the live state in the teaching frame (white D, yellow U). */
export function daisyScramblePercent(state: string): number {
  if (state.length !== SOLVED_3X3.length) return 0;
  const displacedCorners = CORNER_FACELET.filter(slot => slot.some(i => state[i] !== SOLVED_3X3[i])).length;
  const edgeDistance = Math.min(
    nearDaisy.get(whiteEdgeKey(state, false)) ?? EDGE_DISTANCE_TARGET,
    nearCross.get(whiteEdgeKey(state, true)) ?? EDGE_DISTANCE_TARGET,
  );
  const corners = Math.min(displacedCorners / CORNER_TARGET, 1);
  return Math.round(50 * (corners + edgeDistance / EDGE_DISTANCE_TARGET));
}
