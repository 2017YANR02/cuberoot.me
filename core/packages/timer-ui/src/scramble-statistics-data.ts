import { COMP_STEP_STAGES, compStepKey, fetchCompSteps, normScramble, type CompStepsVariant } from './comp-steps';
interface StatisticsScramble { scramble: string; optimal_scramble?: string | null }
export type LoadStatisticsScrambles = (compId: string) => Promise<readonly StatisticsScramble[] | null>;

export interface ScrambleStatisticsData {
  steps: Partial<Record<CompStepsVariant, number[]>>;
  optimalScramble?: string;
  pending?: boolean;
  failed: boolean;
}

/** Match the actual scramble, including the API's proven optimal equivalent.
 * Competition/round/attempt metadata alone is not evidence of the same state. */
export function findStatisticsScramble(rows: readonly StatisticsScramble[], scramble: string): StatisticsScramble | undefined {
  const key = normScramble(scramble);
  if (!key) return undefined;
  return rows.find(row => normScramble(row.scramble) === key
    || (row.optimal_scramble && normScramble(row.optimal_scramble) === key));
}

export async function loadScrambleStatistics(compId: string, scramble: string, loadOfficial?: LoadStatisticsScrambles): Promise<ScrambleStatisticsData> {
  const variants = Object.keys(COMP_STEP_STAGES) as CompStepsVariant[];
  const [tables, official] = await Promise.all([
    Promise.allSettled(variants.map(variant => fetchCompSteps(compId, variant))),
    loadOfficial ? loadOfficial(compId).catch(() => null) : Promise.resolve([]),
  ]);
  const match = findStatisticsScramble(official ?? [], scramble);
  let key = normScramble(match?.scramble ?? scramble);
  const steps: ScrambleStatisticsData['steps'] = {};
  tables.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value) {
      const found = compStepKey(result.value, key);
      if (found !== undefined) {
        key = found;
        steps[variants[index]] = result.value.get(found)!;
      }
    }
  });
  // Only a full set of 404s suggests an unpublished competition. Keep partial outages retryable.
  const pending = official !== null && tables.every(result => result.status === 'fulfilled' && result.value === null);
  return {
    steps,
    pending,
    optimalScramble: match?.optimal_scramble ?? undefined,
    failed: official === null || (!pending && tables.some((result, i) =>
      result.status === 'rejected' || (result.value === null && variants[i] !== 'half_xcross'))),
  };
}
