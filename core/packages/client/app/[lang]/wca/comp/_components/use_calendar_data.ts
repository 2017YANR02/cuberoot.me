// Ported from packages/client-vite/src/pages/calendar/use_calendar_data.ts.
import { useWcaRetry } from '@/components/wca-stats/WcaLoadError';
import { useEffect, useState } from 'react';
import { fetchAllPastCompsJson, type PastCompRecord } from '@cuberoot/shared/wca-competition-data';
import { statsUrl } from '@/lib/stats-base';
import { userErrorMessage } from '@/lib/user-error';
import { toIsoDate } from '@/lib/wca-date';

export interface PastComp {
  id: string;
  name: string;
  city: string;
  country: string;
  latitude_degrees?: number | null;
  longitude_degrees?: number | null;
  start_date: string;
  end_date: string;
  events: string[];
}

export interface CompRecordsSummary {
  [compId: string]: 'NR' | 'CR' | 'WR' | string;
}

let pastCache: PastComp[] | null = null;
let pastPromise: Promise<PastComp[]> | null = null;
let recordsCache: CompRecordsSummary | null = null;
let recordsPromise: Promise<CompRecordsSummary> | null = null;

export function resetCalendarDataCache(): void {
  pastCache = null;
  pastPromise = null;
  recordsCache = null;
  recordsPromise = null;
}

export function fetchPastComps(): Promise<PastComp[]> {
  if (pastCache) return Promise.resolve(pastCache);
  if (pastPromise) return pastPromise;
  const promise: Promise<PastComp[]> = fetchAllPastCompsJson()
    .then((data: PastCompRecord[]) => {
      pastCache = data;
      return data;
    })
    .catch((err) => {
      pastPromise = null;
      throw err;
    });
  pastPromise = promise;
  return promise;
}

export function fetchRecordsSummary(): Promise<CompRecordsSummary> {
  if (recordsCache) return Promise.resolve(recordsCache);
  if (recordsPromise) return recordsPromise;
  const promise: Promise<CompRecordsSummary> = fetch(statsUrl('/stats/comp_records_summary.json'))
    .then((r) => {
      if (!r.ok) throw new Error(`comp_records_summary HTTP ${r.status}`);
      return r.json() as Promise<CompRecordsSummary>;
    })
    .then((data: CompRecordsSummary) => {
      recordsCache = data;
      return data;
    })
    .catch((err) => {
      recordsPromise = null;
      throw err;
    });
  recordsPromise = promise;
  return promise;
}

export interface DayMatch {
  comp: PastComp;
  occurrenceYear: number;
  yearsAgo: number;
  isToday: boolean;
  recordTier: 'WR' | 'CR' | 'NR' | null;
}

function mmdd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

/**
 * Determine the calendar year in which a competition covered `target` (MM-DD),
 * handling cross-year competitions (e.g. 2025-12-30 ~ 2026-01-02) accurately.
 * Returns null if the competition did not span that MM-DD.
 */
function matchOccurrenceYear(comp: Pick<PastComp, 'start_date' | 'end_date'>, target: string): number | null {
  if (!comp.start_date || comp.start_date.length < 10) return null;
  const endDate = comp.end_date && comp.end_date.length >= 10 ? comp.end_date : comp.start_date;
  const startYear = Number(comp.start_date.slice(0, 4));
  const endYear = Number(endDate.slice(0, 4));
  const startMmdd = comp.start_date.slice(5, 10);
  const endMmdd = endDate.slice(5, 10);
  if (!Number.isFinite(startYear) || !Number.isFinite(endYear)) return null;
  if (endYear === startYear) {
    return target >= startMmdd && target <= endMmdd ? startYear : null;
  }
  // Cross-year competition: late-December dates belong to startYear, early-January dates to endYear.
  if (target >= startMmdd) return startYear;
  if (target <= endMmdd) return endYear;
  return null;
}

export function computeDayMatches(
  past: readonly PastComp[],
  records: CompRecordsSummary,
  selectedDate: Date,
  today: Date = new Date(),
): DayMatch[] {
  const target = mmdd(selectedDate);
  const todayIso = toIsoDate(today);
  const todayYear = today.getFullYear();
  const selectedIsActualToday = toIsoDate(selectedDate) === todayIso;

  const out: DayMatch[] = [];
  for (const c of past) {
    const occurrenceYear = matchOccurrenceYear(c, target);
    if (occurrenceYear === null) continue;
    const occurrenceIso = `${String(occurrenceYear).padStart(4, '0')}-${target}`;
    // Skip any occurrence strictly after today so yearsAgo is never negative.
    if (occurrenceIso > todayIso) continue;
    const yearsAgo = todayYear - occurrenceYear;
    const tier = records[c.id] === 'WR' || records[c.id] === 'CR' || records[c.id] === 'NR'
      ? (records[c.id] as 'WR' | 'CR' | 'NR')
      : null;
    out.push({
      comp: c,
      occurrenceYear,
      yearsAgo,
      isToday: selectedIsActualToday && occurrenceIso === todayIso,
      recordTier: tier,
    });
  }
  out.sort((a, b) => a.yearsAgo - b.yearsAgo || a.comp.id.localeCompare(b.comp.id));
  return out;
}

export function useDayMatches(date: Date) {
  const [matches, setMatches] = useState<DayMatch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [revision, retry] = useWcaRetry();
  const selectedIso = toIsoDate(date);

  useEffect(() => {
    let cancelled = false;
    setMatches(null);
    setError(null);
    Promise.all([fetchPastComps(), fetchRecordsSummary().catch((): CompRecordsSummary => ({}))])
      .then(([past, records]) => {
        if (cancelled) return;
        setMatches(computeDayMatches(past, records, date, new Date()));
      })
      .catch((e) => {
        if (!cancelled) {
          setError(userErrorMessage(e, { zh: '比赛列表加载失败，请重试。', en: 'Could not load competitions.' }));
        }
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIso, revision]);

  return { matches, error, retry };
}
