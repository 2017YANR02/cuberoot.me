// Keep independent half-open ranges. Frames outside the ranges are gaps,
// never numbered clips. null is the unedited source, [] means all clips were deleted.
export interface Segment { start: number; end: number }
export type Edge = 'start' | 'end';
type Snapshot = Segment[] | null;
interface History { past: Snapshot[]; present: Snapshot; future: Snapshot[]; preview?: Segment[]; selection?: Set<number> }
export const uncut: History = { past: [], present: null, future: [] };
type Action = { type: 'split'; frame: number; total: number }
  | { type: 'select'; selection?: Set<number> }
  | { type: 'delete'; indices: Set<number>; total: number }
  | { type: 'in'; frame: number; total: number }
  | { type: 'trim'; index: number; edge: Edge; frame: number; total: number; preview?: boolean }
  | { type: 'cancel' } | { type: 'undo' } | { type: 'redo' } | { type: 'reset' };

export function segmentsFor(segments: Snapshot, total: number): Segment[] {
  if (!total) return [];
  return segments ?? [{ start: 0, end: total }];
}

export function trimLimits(segments: Segment[], index: number, edge: Edge, total: number) {
  return edge === 'start'
    ? { min: segments[index - 1]?.end ?? 0, max: segments[index].end - 1 }
    : { min: segments[index].start + 1, max: segments[index + 1]?.start ?? total };
}

export function editCuts(history: History, action: Action): History {
  const { past, present, future, preview } = history;
  if (action.type === 'reset') return uncut;
  if (action.type === 'cancel') return preview || history.selection ? { past, present, future } : history;
  if (preview && action.type !== 'trim') return history;
  if (action.type === 'select') return { past, present, future, selection: action.selection };
  if (action.type === 'undo') return past.length ? { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] } : history;
  if (action.type === 'redo') return future.length ? { past: [...past, present], present: future[0], future: future.slice(1) } : history;

  let next = segmentsFor(present, action.total).slice();
  switch (action.type) {
    case 'in': {
      // In a gap, start a new clip without extending or replacing either neighbor.
      const { frame, total } = action;
      if (!Number.isInteger(frame) || frame < 0 || frame >= total) return history;
      const i = next.findLastIndex(s => s.start <= frame);
      const clip = next[i];
      if (clip && frame < clip.end) {
        if (frame === clip.start) return history;
        next[i] = { start: frame, end: clip.end };
      } else {
        next.splice(i + 1, 0, { start: frame, end: next[i + 1]?.start ?? total });
      }
      break;
    }
    case 'split': {
      const { frame } = action;
      const i = next.findIndex(s => s.start < frame && frame < s.end);
      if (!Number.isInteger(frame) || i < 0) return history;
      const segment = next[i];
      next.splice(i, 1, { ...segment, end: frame }, { ...segment, start: frame });
      break;
    }
    case 'delete': {
      const count = next.length;
      next = next.filter((_, i) => !action.indices.has(i));
      if (next.length === count) return history;
      break;
    }
    case 'trim': {
      const { index, edge, frame, total } = action;
      const segment = next[index];
      if (!segment || !Number.isInteger(frame)) return history;
      const { min, max } = trimLimits(next, index, edge, total);
      const value = Math.max(min, Math.min(max, frame));
      if (value === segment[edge]) return preview ? { past, present, future } : history;
      next[index] = { ...segment, [edge]: value };
      if (action.preview) return { past, present, future, preview: next };
    }
  }
  return { past: [...past.slice(-99), present], present: next, future: [] };
}

export function keptRanges(segments: Segment[], separate: boolean) {
  const ranges: { start: number; end: number }[] = [];
  for (const segment of segments) {
    const last = ranges[ranges.length - 1];
    if (!separate && last?.end === segment.start) last.end = segment.end;
    else ranges.push({ start: segment.start, end: segment.end });
  }
  return ranges;
}
