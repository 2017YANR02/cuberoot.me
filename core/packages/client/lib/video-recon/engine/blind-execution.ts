import type { FittedPose } from './pose-types';
import type { MoveSearchResult } from './move-search-types';

/** The detector's existing frame packet. No images are retained for this pass. */
export interface BlindFrame {
  frame: number;
  sequence: number;
  bank: FittedPose['bank'];
  landmark_count: number;
  colors: string[];
  geometry_flagged?: boolean;
}

export function fitMetrics(fit: BlindFrame['bank'][number]) {
  return fit.metrics as { robust_error?: number; layer_inlier_count?: number } | undefined;
}

/** Look for sustained relative layer motion after a still viewing phase.
 * Whole-cube motion during memorization should not count as a layer turn.
 * If turning already started earlier, never cut at a later thinking pause. */
export function blindExecution(frames: readonly BlindFrame[]): MoveSearchResult['blind_execution'] {
  const rows = frames.map(frame => {
    const fit = frame.bank[0];
    const metrics = fit && fitMetrics(fit);
    const [left, middle, right] = fit?.angles ?? [];
    const tilt = Math.max(Math.abs(left - middle), Math.abs(right - middle));
    const visible = fit && !frame.geometry_flagged && frame.landmark_count >= 10 &&
      fit.valid.filter(Boolean).length >= 8 && (metrics?.robust_error ?? Infinity) < 0.07;
    const bent = visible && tilt >= 12 && (metrics?.layer_inlier_count ?? 0) >= 4;
    return { time: frame.frame, visible, bent, strong: bent && tilt >= 20, still: visible && tilt < 6 };
  });
  // Frames are already in chronological admission order, including VFR gaps.
  for (const [i, row] of rows.entries()) {
    if (!row.bent) continue;
    let end = i;
    while (end < rows.length && rows[end].time < row.time + 1000) end++;
    const after = rows.slice(i, end);
    if (after.length < 10 || after.filter(r => r.bent).length < after.length * 0.45 ||
      after.filter(r => r.strong).length < after.length * 0.23) continue;
    if (row.time - rows[0].time < 2500) return;
    let start = i;
    while (start > 0 && rows[start - 1].time >= row.time - 1800) start--;
    const before = rows.slice(start, i);
    // A solver can hold the cube outside the crop while memorizing. Count
    // missing fits as unknown, and require a continuous flat anchor below.
    const visible = before.filter(r => r.visible);
    if (before.length < 16 || visible.length < 10 || visible.filter(r => r.still).length < visible.length * 0.65 ||
      visible.filter(r => r.bent).length > visible.length * 0.2) return;
    // Preserve a stable view of the opening immediately before the first turn.
    const anchor = before.findLast((sample, j) => {
      const lead = row.time - sample.time;
      if (!sample.still || lead < 160 || lead > 800) return false;
      const window = before.slice(j).filter(r => r.time < sample.time + 150);
      return window.length >= 3 && window.every(r => r.still);
    });
    if (anchor) return { start_ms: anchor.time, onset_ms: row.time,
      ...(visible.length < before.length / 2 && { brief_view: true }) };
    return;
  }
}
