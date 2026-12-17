import { sliceReconstruction } from '@cuberoot/shared/timer/reconstruct/solve-metrics';
import type { SpeedAttempt } from '@cuberoot/shared/teaching';
import { copy } from '@cuberoot/shared/speed-training';

/** These are on-screen inputs. A pause may include time spent looking for a
 * button. Never convert it to a live solve time or a physical TPS estimate. */
export function inputRhythm(attempt: SpeedAttempt) {
  const { moves, moveTimes } = attempt;
  if (!moveTimes?.length) return null;
  const turns = moves.split(' ').map((m, i) => ({ m, ts: moveTimes[i] }));
  const slices = sliceReconstruction(turns, moveTimes[moveTimes.length - 1]);
  const at = turns.findIndex(({ ts }, i) => i > 0 && ts - turns[i - 1].ts === slices.longestPauseMs);
  return {
    ...slices, at, before: turns[at - 1]?.m, after: turns[at]?.m,
  };
}

const seconds = (ms: number) => (ms / 1000).toFixed(2);

export function rhythmText(attempt: SpeedAttempt) {
  const rhythm = inputRhythm(attempt);
  if (!rhythm) return null;
  const { at, before, after, firstMoveLatencyMs, longestPauseMs } = rhythm;
  const first = seconds(firstMoveLatencyMs);
  const gap = seconds(longestPauseMs);
  const method = attempt.blind ? copy('全程遮住魔方', 'Cube hidden throughout') : copy('屏幕练习', 'On screen');
  return copy(
    `${method.zh}，起手前用了 ${first} 秒。`
      + (at === -1 ? '' : `第 ${at} 步 ${before} 到第 ${at + 1} 步 ${after} 间隔最长，用了 ${gap} 秒。`),
    `${method.en}. First input at ${first} s.`
      + (at === -1 ? '' : ` Longest gap ${gap} s, after input ${at} (${before} to ${after}).`),
  );
}
