import { decodeMbldFields, isMbldEvent } from '@/lib/mbf-average';
import type { ResultChange } from '@/lib/result-watch-api';
import type { WcaResultRow } from '@/lib/wca-person-api';
import { correctedRow } from './use-person-rankings';

function axisValue(value: number, event: string, single: boolean) {
  if (value <= 0) return null;
  if (isMbldEvent(event)) return 99 - decodeMbldFields(value).dd;
  return event === '333fm' && single ? value : value / 100;
}

// Both MBLD encodings occur in historical results. Compare the fields, not
// the plotted score, so a faster time or fewer misses can improve a record.
function improves(value: number, previous: number, event: string) {
  if (value <= 0) return false;
  if (!previous || !isMbldEvent(event)) return !previous || value < previous;
  const a = decodeMbldFields(value), b = decodeMbldFields(previous);
  return (a.dd - b.dd || a.seconds - b.seconds || a.missed - b.missed) < 0;
}

/** One event in chronological order, using the same approved values as the table. */
export function resultTrend(rows: WcaResultRow[], changes: ReadonlyMap<string, ResultChange[]>) {
  let best = 0, average = 0;
  return rows.map(row => {
    const r = correctedRow(row, changes);
    const sAxis = axisValue(r.best, r.event_id, true);
    const aAxis = axisValue(r.average, r.event_id, false);
    const prS = improves(r.best, best, r.event_id);
    const prA = improves(r.average, average, r.event_id);
    if (prS) best = r.best;
    if (prA) average = r.average;
    return { r, sAxis, aAxis, prS, prA };
  }).filter(p => p.sAxis !== null || p.aAxis !== null);
}
