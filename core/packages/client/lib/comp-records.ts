// 比赛纪录数据加载
// 数据源: stats/comp_records_summary.json + stats/comp_records_detail.json
// Ported from packages/client-vite/src/utils/comp_records.ts.
import { statsUrl } from './stats-base';

export type RecordTop = 'WR' | 'CR' | 'NR';

/** Count each round's single/average once, using its highest displayed record level. */
export function summarizeCompRecords(results: readonly {
  e: string; b: number; a: number; sr?: string; ar?: string | number;
  pS?: number | null; pA?: number | null;
}[]) {
  const counts = { WR: 0, FWR: 0, CR: 0, NR: 0, PR: 0 };
  for (const result of results) {
    const add = (value: number, tag: string, rank: number | null | undefined) => {
      if (!Number.isFinite(value) || value <= 0) return;
      if (tag === 'WR' || tag === 'FWR' || tag === 'NR') counts[tag]++;
      else if (/^(CR|AfR|AsR|ER|NAR|OcR|SAR)$/.test(tag)) counts.CR++;
      else if (rank === 1 || tag === 'PR') counts.PR++;
    };
    add(result.b, result.sr ?? '', result.pS);
    if (!['333mbf', '333mbo'].includes(result.e)) add(result.a, String(result.ar ?? ''), result.pA);
  }
  return counts;
}

export interface RecordEntry {
  t: string;    // level 原值 (WR / AfR / AsR / ER / NAR / OcR / SAR / NR)
  k: 's' | 'a'; // single / average
  e: string;    // WCA event_id
  p: string;    // WCA person ID
  n: string;    // persons.name (含括号中文)
  v: number;    // centiseconds
  a: number[] | null; // 该轮按 attempt_number 排序的成绩
}

// The files are competition indexes. Share in-flight requests and successful
// snapshots only. A failed read must allow the next calendar action to retry.
function recordIndex<T>(file: string, valid: (value: unknown) => boolean) {
  let request: Promise<Record<string, T>> | undefined;
  function load() {
    if (request) return request;
    const current: Promise<Record<string, T>> = fetch(statsUrl('/stats/' + file + '.json'))
      .then(async response => {
        if (!response.ok) throw new Error(file + ' HTTP ' + response.status);
        const data = await response.json();
        if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.values(data).every(valid)) {
          throw new Error('Invalid ' + file);
        }
        return data;
      })
      .catch(error => {
        if (request === current) request = undefined;
        throw error;
      });
    request = current;
    return current;
  }
  return { load, reset: () => { request = undefined; } };
}

const summary = recordIndex<RecordTop>('comp_records_summary', v => v === 'WR' || v === 'CR' || v === 'NR');
const detail = recordIndex<RecordEntry[]>('comp_records_detail', Array.isArray);

export const fetchRecordsSummary = summary.load;
export const loadCompRecordsDetail = detail.load;
export function resetCompRecordsCache() {
  summary.reset();
  detail.reset();
}
