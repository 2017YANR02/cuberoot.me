import { loadScrambleStatistics, type ScrambleStatisticsData } from '@cuberoot/timer-ui/scramble-statistics-data';
import { fetchWcaScrambles } from '@/lib/wca-results-api';
export { findStatisticsScramble, type ScrambleStatisticsData } from '@cuberoot/timer-ui/scramble-statistics-data';

export function fetchScrambleStatistics(compId: string, scramble: string, resolveOriginal: boolean): Promise<ScrambleStatisticsData> {
  return loadScrambleStatistics(compId, scramble, resolveOriginal ? fetchWcaScrambles : undefined);
}
