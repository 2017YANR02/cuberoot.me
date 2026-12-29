import type { EventId } from '@cuberoot/shared/timer';
import { encodeTimerPracticeSearch } from './timer-practice-url';
import { timerPracticeContents as sharedPracticeContents, timerBattleTrainingQuery, type TimerPracticeContent } from '@cuberoot/shared/timer/practice-navigation';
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

/** Enter a solo activity from either battle mode. Start fresh so a room or
 * player count cannot disable random draws or reopen a battle on exit. */
export function battlePracticeHref(pathname: string, content: TimerPracticeContent, event: EventId) {
  const params = content.timer ? new URLSearchParams({ event: content.timer.event, source: 'random' })
    : timerBattleTrainingQuery(content, event);
  if (!params) return null;
  if (content.timer?.type222) params.set('scramble222', content.timer.type222);
  return `${pathname}?${encodeTimerPracticeSearch(params)}`;
}
