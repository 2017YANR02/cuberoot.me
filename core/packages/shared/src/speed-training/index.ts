import type { SpeedTrack, SpeedAttempt } from '../teaching';
import { checkTurns } from './judge';
import { CROSS_QUESTIONS } from './cross';
import { OLL_QUESTIONS } from './oll';
import { RECON_QUESTIONS } from './reconstruction';
import { SLOT_QUESTIONS } from './slots';
import type { Question } from './question';
import { PAIR_QUESTIONS } from './pairs';

export const LESSONS: Record<SpeedTrack, Question[]> = {
  cross: CROSS_QUESTIONS, slot: SLOT_QUESTIONS, recon: RECON_QUESTIONS,
  pairs: PAIR_QUESTIONS, oll: OLL_QUESTIONS,
};

export { checkTurns, earlierFinish, canTurn, MAX_MOVES } from './judge';
export { copy, solution, turnGoal, type Copy, type Question } from './question';
export { GENG_FIRST, GENG_OFFSET, GENG_SCRAMBLE, GENG_XC } from './reconstruction';

/** Validate the claimed outcome again on the server against the same position.
 * Hints and device timings remain self-reported. */
export function matchesClassroomResult(attempt: SpeedAttempt): boolean {
  const q = LESSONS[attempt.speedTrack].find(item => item.id === attempt.questionId);
  if (!q) return false;
  const correct = attempt.choice === null ? checkTurns(q, attempt.moves).correct : attempt.choice === 0;
  return attempt.correct === correct;
}
