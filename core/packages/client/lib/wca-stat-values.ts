export function parseTimeValue(s: string): number {
  const text = s.trim();
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
  const clock = /^(?:(\d+):([0-5]\d)|(\d+)):([0-5]?\d(?:\.\d+)?)$/.exec(text);
  if (!clock) return NaN;
  return Number(clock[1] ?? 0) * 3600 + Number(clock[2] ?? clock[3]) * 60 + Number(clock[4]);
}

export function parseHistoryResult(value: string): number {
  const multi = /^(\d+)\/(\d+)(?:\s+(.+))?$/.exec(value.trim());
  if (!multi) return parseTimeValue(value);
  const solved = Number(multi[1]);
  const attempted = Number(multi[2]);
  if (!attempted || solved > attempted) return NaN;
  if (multi[3] && multi[3] !== '?:??:??' && !Number.isFinite(parseTimeValue(multi[3]))) return NaN;
  return solved - (attempted - solved);
}

// Already published snapshots may contain an undefined gain after a zero baseline.
export function historyImprovement(value: string): string {
  return /^[+-]?(?:NaN|Infinity)%$/i.test(value.trim()) ? '' : value;
}

export function extractSolvesCell(row: unknown[]): { _type: 'solves'; csv: string } | null {
  for (const cell of row) {
    if (cell && typeof cell === 'object' && (cell as Record<string, unknown>)._type === 'solves') {
      return cell as { _type: 'solves'; csv: string };
    }
  }
  return null;
}
