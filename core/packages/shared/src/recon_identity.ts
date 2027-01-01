import { toWcaEventId } from './wca_events';

// Public IDs retired by the audited WCA merge. Keep old bookmarks working
// even when the API no longer has a row for the retired ID.
const mergedPages = new Map<number, number>([
  [3038, 413],
  [3037, 414],
  [3133, 435],
  [3134, 470],
  [2851, 580], [2853, 580],
  [2295, 619],
  [2567, 1168],
  [3184, 1330],
  [2955, 1500],
  [2292, 1787],
  [2245, 2240],
  [3137, 2280],
  [2633, 2523], [3213, 2523], [3214, 2523],
  [3247, 2719],
  [3246, 2914],
  [3071, 2996],
]);

export function originalReconId(id: number): number {
  return mergedPages.get(id) ?? id;
}

type Attempt = {
  official?: unknown; recordType?: unknown; visibility?: unknown;
  personId?: unknown; compWcaId?: unknown; event?: unknown; round?: unknown; solveNum?: unknown;
  value?: unknown; rawTime?: unknown; id?: unknown; videoUrl?: unknown;
};

const rounds = new Map(Object.entries({
  h: '0', d: '1', e: '2', g: '3', c: 'f', fi: 'f', final: 'f',
  r1: '1', r2: '2', r3: '3',
}));

// A group, a scramble spelling, the submitter and a corrected time do not
// identify an attempt. B finals and extra attempts keep their own round.
export function reconAttemptKey(row: Attempt): string | null {
  if ((row.official ?? 'wca') !== 'wca' || row.recordType === 'timing') return null;
  const person = String(row.personId ?? '').trim().toUpperCase();
  const comp = String(row.compWcaId ?? '').trim().toUpperCase();
  const event = toWcaEventId(String(row.event ?? ''));
  const round = String(row.round ?? '').trim().toLowerCase();
  const n = Number(row.solveNum);
  if (!person || !comp || !event || !round || !Number.isSafeInteger(n) || n <= 0) return null;
  return JSON.stringify([person, comp, event, rounds.get(round) ?? round, n]);
}

// Legacy imports sometimes reused a solve number for different results.
// Only consolidate corroborated public entries. Writes use the stricter key above.
export function publishedReconKey(row: Attempt): string | null {
  if ((row.visibility ?? 'public') !== 'public') return null;
  const key = reconAttemptKey(row);
  const result = String(row.value || row.rawTime || '').trim();
  return key && result ? JSON.stringify([key, Number(result) || result]) : null;
}

export function combineReconVideos(primary: unknown, other: unknown): string {
  const first = String(primary ?? '').trim();
  const seen = new Set(first.split(/\r?\n/).map(line => line.trim()));
  const extra = String(other ?? '').split(/\r?\n/).map(line => line.trim())
    .filter(line => line && !seen.has(line) && seen.add(line));
  return [first, extra.join('\n')].filter(Boolean).join('\n\n');
}

// Keep the first public URL regardless of query order. Never mutate
// the original rows: editors must keep the videos and attribution of each source.
export function uniqueRecons<T extends Attempt>(rows: readonly T[]): T[] {
  const output: T[] = [];
  const positions = new Map<string, number>();
  for (const row of rows) {
    const key = publishedReconKey(row);
    const index = key ? positions.get(key) : undefined;
    if (index == null) {
      if (key) positions.set(key, output.length);
      output.push(row);
      continue;
    }
    const prev = output[index];
    const [primary, other] = Number(row.id) < Number(prev.id) ? [row, prev] : [prev, row];
    output[index] = { ...primary, videoUrl: combineReconVideos(primary.videoUrl, other.videoUrl) };
  }
  return output;
}
