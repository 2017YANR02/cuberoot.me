import { roundAttempts, type RoundConfig } from '@cuberoot/shared/timer';
import type { PracticeRound } from '@/lib/comp-sim';
import { tr } from '@/i18n/tr';

export class PracticePreparationError extends Error {}

export async function generateRound(
  eventId: string,
  config: RoundConfig,
  cancelled: () => boolean,
): Promise<PracticeRound | null> {
  const { pooledScramble } = await import('@/lib/cubing-scramble');
  const scrambles = [];
  for (let index = 0; index < roundAttempts(config.format); index++) {
    if (cancelled()) return null;
    const scramble = await pooledScramble(eventId);
    if (!scramble)
      throw new PracticePreparationError(
        tr({ zh: '打乱生成失败，请重试。', en: 'Scramble generation failed. Please try again.' }),
      );
    scrambles.push({
      event_id: eventId,
      round_type_id: '1',
      group_id: 'practice',
      is_extra: false,
      scramble_num: index + 1,
      scramble,
    });
  }
  const formats = { ao5: 'a', mo3: 'm', bo1: '1', bo2: '2', bo3: '3', bo5: '5' } as const;
  return {
    detail: {
      id: `${eventId}-r1`,
      format: formats[config.format],
      timeLimitCs: config.limitMs === null ? null : config.limitMs / 10,
      cumulative: config.cumulative,
      cumulativeRoundIds: [],
      cutoff:
        config.cutoffMs === null
          ? null
          : { numberOfAttempts: config.cutoffAttempts, attemptResult: config.cutoffMs / 10 },
      advancementCondition: null,
    },
    config,
    roundTypeId: '1',
    officialRows: [],
    group: { groupId: 'practice', scrambles, extras: [] },
  };
}
