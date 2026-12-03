import { invertAlg } from '@cuberoot/shared/alg-transform';
import { AutoRecapDismissGesture } from '@cuberoot/shared/timer/reconstruct/recap';

export const COMPETITION_REPLAY_FORWARD = "R U R' U'";
export const COMPETITION_REPLAY_REVERSE = invertAlg(COMPETITION_REPLAY_FORWARD);
const FACES_BY_OPPOSITE_PAIRS = 'URFDLB';
const MAX_GAP_MS = 1000;
const REPLAY_TURNS = `${COMPETITION_REPLAY_FORWARD} ${COMPETITION_REPLAY_REVERSE}`.split(' ');

function matchesReplay(turns: string[]): boolean {
  if (turns.length !== REPLAY_TURNS.length) return false;
  const [right, up] = turns;
  const rightIndex = FACES_BY_OPPOSITE_PAIRS.indexOf(right);
  const upIndex = FACES_BY_OPPOSITE_PAIRS.indexOf(up);
  // Any ordered pair of adjacent faces can be the right and upper face in the player's grip.
  if (right.length !== 1 || up.length !== 1 || rightIndex < 0 || upIndex < 0 || rightIndex % 3 === upIndex % 3) return false;
  return turns.every((turn, index) => turn === REPLAY_TURNS[index].replace(/^[RU]/, face => face === 'R' ? right : up));
}

export function competitionIntermissionGesture(allowNext: boolean) {
  const next = allowNext ? new AutoRecapDismissGesture() : null;
  const turns: string[] = [];
  let previousAt: number | undefined;
  function reset() {
    turns.length = 0;
    previousAt = undefined;
    next?.markDisplayed();
  }
  reset();
  return (move: string | null, at: number, solved: boolean): 'next' | 'replay' | null => {
    if (move === null || (previousAt !== undefined && (at < previousAt || at - previousAt > MAX_GAP_MS))) reset();
    if (move === null) return null;
    previousAt = at;
    turns.push(move);
    if (turns.length > REPLAY_TURNS.length) turns.shift();
    if (matchesReplay(turns)) {
      reset();
      return 'replay';
    }
    if (!next?.observe(move)) return null;
    // A pair within the replay gesture leaves the cube unsolved.
    if (!solved) {
      next.markDisplayed();
      return null;
    }
    reset();
    return 'next';
  };
}
