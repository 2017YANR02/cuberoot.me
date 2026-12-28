/**
 * Per-solve CSV exporter — flat row-per-solve format suitable for spreadsheets
 * / Python (pandas.read_csv). Distinct from the legacy `exportCsv` in
 * `import_export.ts` (which is the simpler reimport-target shape).
 *
 * Columns (RFC 4180 quoting; UTF-8 BOM prepended so Excel reads Chinese
 * comments correctly):
 *   id, event, ts, scramble, time_ms, penalty, effective_time_ms, comment,
 *   move_count, htm, qtm,
 *   cross_ms, f2l_ms, oll_ms, pll_ms,
 *   oll_case, pll_case, cross_side, mbld_solved, mbld_attempted
 *
 * Stage durations / HTM / case labels prefer `stageSegments` (rich, computed
 * by the recognizer) over the legacy `stages` field (three numbers the user
 * marked during a multi-stage solve). QTM is approximated from the move stream
 * (double turns count as 2 quarter turns).
 */

import { qtm } from '../alg_notation';
import type { EventId, Solve } from './types';
import { timerExportEventIds, effectiveMs } from './types';


const COLUMNS = [
  'id',
  'event',
  'ts',
  'scramble',
  'time_ms',
  'penalty',
  'effective_time_ms',
  'comment',
  'move_count',
  'htm',
  'qtm',
  'cross_ms',
  'f2l_ms',
  'oll_ms',
  'pll_ms',
  'oll_case',
  'pll_case',
  'cross_side',
  'mbld_solved',
  'mbld_attempted',
] as const;

/** Quote-escape one field per RFC 4180. */
function csvEscape(v: string): string {
  if (v === '') return '';
  if (/[",\r\n]/.test(v)) {
    return '"' + v.replace(/"/g, '""') + '"';
  }
  return v;
}

function isoOf(ts: number): string {
  if (!Number.isFinite(ts)) return '';
  try {
    return new Date(ts).toISOString();
  } catch {
    return '';
  }
}

function numOrEmpty(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? String(n) : '';
}

/**
 * QTM of the recorded move stream. Returns null when the stream is absent.
 *
 * Used to be inline and wrong in two ways: it dropped M/E/S entirely (a slice is
 * two quarter turns, not zero) and it read the amount with `t.includes('2')`, so
 * `2R` scored 2. Smart cubes only ever report face turns, so neither fired — but
 * the stream is notation, and notation is what `alg-notation` is for.
 */
function qtmOf(moves: Solve['moves']): number | null {
  if (!moves) return null;
  return qtm(moves.map((mv) => mv.m ?? '').join(' '));
}

/** Sum of stage HTM counts when stageSegments is present and complete enough. */
function htmFromSegments(s: Solve): number | null {
  const seg = s.stageSegments;
  if (!seg) return null;
  const parts = [seg.crossHtm, seg.f2lHtm, seg.ollHtm, seg.pllHtm];
  let total = 0;
  let any = false;
  for (const p of parts) {
    if (typeof p === 'number' && Number.isFinite(p)) {
      total += p;
      any = true;
    }
  }
  return any ? total : null;
}

/** Per-stage durations: prefer stageSegments (rich), fall back to legacy
 *  `stages` splits (cumulative ms → diffed). */
function stageDurations(s: Solve): {
  crossMs: number | null;
  f2lMs: number | null;
  ollMs: number | null;
  pllMs: number | null;
} {
  const seg = s.stageSegments;
  if (seg) {
    return {
      crossMs: seg.crossMs,
      f2lMs: seg.f2lMs,
      ollMs: seg.ollMs,
      pllMs: seg.pllMs,
    };
  }
  const st = s.stages;
  if (!st) return { crossMs: null, f2lMs: null, ollMs: null, pllMs: null };
  // Cumulative checkpoints cannot tell us a stage duration without its start.
  const elapsed = (start?: number, end?: number) =>
    start !== undefined && end !== undefined && start >= 0 && start <= end && end <= s.timeMs
      ? end - start : null;
  return {
    crossMs: elapsed(0, st.cross),
    f2lMs: elapsed(st.cross, st.f2l),
    ollMs: elapsed(st.f2l, st.oll),
    pllMs: elapsed(st.oll, st.pll),
  };
}

function rowFor(s: Solve): string {
  const eff = effectiveMs(s);
  const effStr = Number.isFinite(eff) ? String(eff) : '';
  const moveCount = s.moves ? s.moves.length : null;
  const htm = htmFromSegments(s);
  const qtm = qtmOf(s.moves);
  const dur = stageDurations(s);
  const seg = s.stageSegments;
  const ollCase = seg?.ollCase ?? null;
  const pllCase = seg?.pllCase ?? null;
  const crossSide = seg?.crossSide ?? null;

  const fields = [
    s.id,
    s.event,
    isoOf(s.ts),
    s.scramble ?? '',
    String(s.timeMs),
    s.penalty,
    effStr,
    s.comment ?? '',
    numOrEmpty(moveCount),
    numOrEmpty(htm),
    numOrEmpty(qtm),
    numOrEmpty(dur.crossMs),
    numOrEmpty(dur.f2lMs),
    numOrEmpty(dur.ollMs),
    numOrEmpty(dur.pllMs),
    ollCase ?? '',
    pllCase ?? '',
    crossSide ?? '',
    numOrEmpty(s.mbld?.solved),
    numOrEmpty(s.mbld?.attempted),
  ];
  return fields.map(csvEscape).join(',');
}

export interface CsvExportResult {
  csv: string;
  solveCount: number;
}

/**
 * Build a per-solve CSV string from all stored solves. Empty store still
 * produces a valid CSV (BOM + header row only). Solves are emitted grouped
 * by event in the canonical EVENTS order, then chronological within each
 * event (matching how db.ts stores them).
 */
export function exportTimerSolvesCsv(byEvent: Partial<Record<EventId, Solve[]>>): CsvExportResult {

  const lines: string[] = [];
  lines.push(COLUMNS.join(','));

  let total = 0;
  for (const event of timerExportEventIds(byEvent)) {
    const arr = byEvent[event];
    if (!arr || arr.length === 0) continue;
    for (const s of arr) {
      lines.push(rowFor(s));
      total++;
    }
  }

  // UTF-8 BOM so Excel detects encoding correctly on double-click.
  const csv = '﻿' + lines.join('\n') + '\n';
  return { csv, solveCount: total };
}
