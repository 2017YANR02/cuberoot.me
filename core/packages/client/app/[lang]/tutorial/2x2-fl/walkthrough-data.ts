import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { conjugateSequence, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { TWO_BY_TWO_ORIENTATION } from '../lib/2x2-state';
import { FL_CASES, FL_EXAMPLE, FL_WGO_HOME, FL_WRG_HOME, flCornerLayer } from './lesson-data';
import { FL_LEFT_BACK, FL_LEFT_FRONT, flCornerPairState, flCornerPlacements, solveFlLeftPair } from './left-pair';

const join = (...moves: string[]) => moves.filter(Boolean).join(' ');
const turns = (moves: string) => moves.split(' ').filter(Boolean);
const upTurns = ['', 'U', "U'", 'U2'];
const rightTurns = ['', 'R', "R'", 'R2'];

function rightPair(corners: ReturnType<typeof flCornerPlacements>) {
  return flCornerPairState(corners[FL_WRG_HOME], corners[FL_WGO_HOME]);
}

const solvedPair = rightPair(flCornerPlacements(''));
const casesByPair = new Map(Object.values(FL_CASES).flat().map(item => [rightPair(flCornerPlacements(item.setup)), item]));

// Express the original sample's moves in the common white-up, green-front scramble frame.
export const FL_WALKTHROUGH_SCRAMBLE = conjugateSequence(
  FL_EXAMPLE.setup, facePermFor(invertMoveString(TWO_BY_TWO_ORIENTATION)),
)!;

export function buildFlWalkthrough(scramble: string, orientation: string) {
  // Relabel the physical scramble for the catalog's fixed bottom and front colors.
  const start = join(invertMoveString(orientation), scramble, orientation);
  const corners = flCornerPlacements(start);
  const leftPair = scramble === FL_WALKTHROUGH_SCRAMBLE && orientation === TWO_BY_TWO_ORIENTATION
    ? turns(FL_EXAMPLE.leftPairMoves)
    : solveFlLeftPair(flCornerPairState(corners[FL_LEFT_BACK], corners[FL_LEFT_FRONT]));
  const leftPairTurns = [...turns(orientation), ...leftPair];
  const paired = join(start, ...leftPair);
  const thirdOnTop = flCornerLayer(flCornerPlacements(paired)[FL_WRG_HOME].positionIndex) === 'U';
  const thirdMove = (thirdOnTop ? upTurns : rightTurns).find(move =>
    flCornerPlacements(join(paired, move))[FL_WRG_HOME].positionIndex === (thirdOnTop ? 6 : 5));
  if (thirdMove === undefined) throw new Error('No placement for FL corner 3');

  // U preserves a bottom third corner, and R preserves a top front-left one.
  for (const fourthMove of thirdOnTop ? rightTurns : upTurns) {
    const aligned = flCornerPlacements(join(paired, thirdMove, fourthMove));
    const state = rightPair(aligned);
    const item = casesByPair.get(state);
    if (item || state === solvedPair) {
      return {
        leftPairTurns, thirdOnTop, alignmentTurns: [thirdMove, fourthMove].filter(Boolean),
        item, fourthStickerFace: aligned[FL_WGO_HOME].face, formulaTurns: item ? turns(item.algs[0]) : [],
      };
    }
  }
  throw new Error('No matching FL case after placing corners 3 and 4');
}

export async function randomFlWalkthroughScramble(previous: string, rng = Math.random) {
  const { wcaPocketScramble } = await import('@/lib/pocket-scramble');
  for (let attempt = 0; attempt < 3; attempt++) {
    const scramble = wcaPocketScramble(rng);
    if (scramble !== previous) return scramble;
  }
  throw new Error('Could not generate a different FL scramble');
}
