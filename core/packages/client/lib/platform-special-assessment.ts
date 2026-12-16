import { checkMbldEntry, isMbldDnf, mbldPoints } from '@cuberoot/shared/timer/stats';
import type { Solve } from '@cuberoot/shared/timer/types';
import { persistItem } from './safe-storage';

export type SpecialResult =
  | { eventId: '333fm'; moves: number; measuredAt: string }
  | { eventId: '333mbf'; solved: number; attempted: number; seconds: number; points: number; measuredAt: string };
export type SpecialEvent = SpecialResult['eventId'];

type EntryError = 'moves' | 'attempted' | 'solved' | 'solved-exceeds-attempted' | 'time' | 'limit' | 'dnf';
type Entry = { ok: true; result: SpecialResult } | { ok: false; error: EntryError };

export const specialAssessmentKey = (owner: string, eventId: SpecialEvent) =>
  `cuberoot:platform:special-result:v1:${owner}:${eventId}`;

function evaluate(eventId: SpecialEvent, data: Record<string, unknown>, measuredAt: string): Entry {
  if (eventId === '333fm') {
    // Record the move count of an already valid single. A count cannot verify a solution.
    const moves = data.moves;
    if (typeof moves !== 'number' || !Number.isInteger(moves) || moves < 1 || moves > 80) return { ok: false, error: 'moves' };
    return { ok: true, result: { eventId, moves, measuredAt } };
  }

  const { solved, attempted, seconds } = data;
  if (typeof seconds !== 'number' || !Number.isSafeInteger(seconds)) return { ok: false, error: 'time' };
  const checked = checkMbldEntry(typeof solved === 'number' ? solved : null,
    typeof attempted === 'number' ? attempted : null, seconds * 1000);
  if (!checked.ok) return { ok: false, error: checked.reason };
  // Raw elapsed time, before cumulative penalties (H1b, H1d).
  if (seconds > Math.min(6, checked.attempted) * 600) return { ok: false, error: 'limit' };
  const mbld = { solved: checked.solved, attempted: checked.attempted };
  const attempt: Solve = { id: '', ts: 0, event: '333mbld', penalty: 'ok', scramble: '', timeMs: checked.ms, mbld };
  if (isMbldDnf(attempt)) return { ok: false, error: 'dnf' };
  return { ok: true, result: { eventId, ...mbld, seconds, points: mbldPoints(attempt)!, measuredAt } };
}

export function parseSpecialEntry(eventId: SpecialEvent, form: FormData): Entry {
  const integer = (name: string) => {
    const value = String(form.get(name) ?? '').trim();
    return /^\d+$/.test(value) ? Number(value) : NaN;
  };
  const at = new Date().toISOString();
  if (eventId === '333fm') return evaluate(eventId, { moves: integer('moves') }, at);
  const minutes = integer('minutes');
  const seconds = integer('seconds');
  if (seconds > 59) return { ok: false, error: 'time' };
  return evaluate(eventId, {
    solved: integer('solved'), attempted: integer('attempted'), seconds: minutes * 60 + seconds,
  }, at);
}

// Treat persisted data as untrusted. In particular, always derive points from the counts.
function decode(eventId: SpecialEvent, value: unknown): SpecialResult | undefined {
  if (!value || typeof value !== 'object') return;
  const data = value as Record<string, unknown>;
  if (data.eventId !== eventId || typeof data.measuredAt !== 'string') return;
  const date = Date.parse(data.measuredAt);
  if (!Number.isFinite(date) || new Date(date).toISOString() !== data.measuredAt) return;
  const entry = evaluate(eventId, data, data.measuredAt);
  return entry.ok ? entry.result : undefined;
}

export function readSpecialAssessment(owner: string, eventId: SpecialEvent): SpecialResult | undefined {
  try {
    return decode(eventId, JSON.parse(localStorage.getItem(specialAssessmentKey(owner, eventId)) ?? 'null'));
  } catch { return undefined; }
}

export function saveSpecialAssessment(owner: string, eventId: SpecialEvent, result: SpecialResult | undefined): boolean {
  const key = specialAssessmentKey(owner, eventId);
  if (result === undefined) {
    try { localStorage.removeItem(key); return true; } catch { return false; }
  }
  const validated = decode(eventId, result);
  return !!validated && persistItem(key, JSON.stringify(validated));
}
