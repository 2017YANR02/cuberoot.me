import { timerPracticeContents as sharedPracticeContents } from '@cuberoot/shared/timer/practice-navigation';
export { selectedTimerPracticeContent, type TimerPracticeContent } from '@cuberoot/shared/timer/practice-navigation';

export const TIMER_PRACTICE_SCRAMBLE_PARAM = 'practiceScramble';

/** A link can preload one 3×3 scramble without changing the timer's scramble source. */
export function parseTimerPracticeScramble(value: string | null): string | null {
  const scramble = value?.trim();
  if (!scramble || scramble.length > 300) return null;
  const move = /^(?:(?:2?[URFDLB]w|[URFDLBurfdlbMESxyz])(?:2'?|')?)$/;
  return scramble.split(/\s+/).every(token => move.test(token)) ? scramble : null;
}

export function timerPracticeContents(event: string) {
  return sharedPracticeContents(event, { pllChain: true });
}
