'use client';

import { useMemo } from 'react';
import { effectiveMbldAverage } from '@/lib/mbf-average';
import { effectiveAttempts, effectiveFieldValue, rowChangeKey, type ResultChange } from '@/lib/result-watch-api';
import { wcaResultRowKey, type WcaCompetition, type WcaResultRow } from '@/lib/wca-person-api';
import { computePrRank } from './progress';

// Both tables must apply approved attempts before deriving the unofficial multi-blind mean.
// The effective field helpers already ignore pending and rejected proposals.
export function correctedRow(row: WcaResultRow, changeMap: ReadonlyMap<string, ResultChange[]>): WcaResultRow {
  const changes = changeMap.get(rowChangeKey(row.competition_id, row.event_id, row.round_type_id));
  const attempts = changes?.length ? effectiveAttempts(changes, row.attempts) : row.attempts;
  const average = effectiveMbldAverage({
    attempts,
    average: changes?.length ? effectiveFieldValue(changes, 'average', row.average) : row.average,
  }, row.event_id);
  if (!changes?.length) return average === row.average ? row : { ...row, average };
  return {
    ...row, attempts, average,
    best: effectiveFieldValue(changes, 'best', row.best),
    pos: effectiveFieldValue(changes, 'pos', row.pos),
  };
}

export function usePersonRankings(
  results: WcaResultRow[] | null, comps: WcaCompetition[] | null, changes: Map<string, ResultChange[]>,
) {
  return useMemo(() => {
    const effResultsForRank = (results ?? []).map(row => correctedRow(row, changes));
    const effectiveRows = new Map(effResultsForRank.map(row => [wcaResultRowKey(row), row]));
    // Only live rows compare against both timelines. Official PRs exclude live attempts.
    const hasLive = effResultsForRank.some(row => row.live);
    const official = hasLive ? effResultsForRank.filter(row => !row.live) : effResultsForRank;
    return {
      effResultsForRank, effectiveRows,
      prRank: computePrRank(official, comps ?? []),
      prRankLive: hasLive && comps ? computePrRank(effResultsForRank, comps) : null,
    };
  }, [results, comps, changes]);
}
