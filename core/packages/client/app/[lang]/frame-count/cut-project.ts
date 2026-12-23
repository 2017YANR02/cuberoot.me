// A boundary belongs to the segment on its right. Keep only starts in history:
// the next start (or the source length) is always the exclusive end.
interface Boundary { start: number; removed: boolean }
export type Segment = Boundary & { end: number };
interface History { past: Boundary[][]; present: Boundary[]; future: Boundary[][] }
export const uncut: History = { past: [], present: [{ start: 0, removed: false }], future: [] };
type Action = { type: 'split'; frame: number; total: number } | { type: 'toggle'; start: number }
  | { type: 'undo' } | { type: 'redo' } | { type: 'reset' };

export function editCuts(history: History, action: Action): History {
  const { past, present, future } = history;
  let next: Boundary[];
  switch (action.type) {
    case 'reset': return uncut;
    case 'undo': return past.length ? { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] } : history;
    case 'redo': return future.length ? { past: [...past, present], present: future[0], future: future.slice(1) } : history;
    case 'split': {
      const { frame, total } = action;
      if (!Number.isInteger(frame) || frame <= 0 || frame >= total || present.some(b => b.start === frame)) return history;
      const i = present.findLastIndex(b => b.start < frame);
      next = present.slice();
      next.splice(i + 1, 0, { start: frame, removed: present[i].removed });
      break;
    }
    case 'toggle':
      next = present.map(b => b.start === action.start ? { ...b, removed: !b.removed } : b);
      break;
  }
  return { past: [...past.slice(-99), present], present: next, future: [] };
}

export function segmentsFor(boundaries: Boundary[], total: number): Segment[] {
  const visible = boundaries.filter(b => b.start < total);
  return visible.map((b, i) => ({ ...b, end: visible[i + 1]?.start ?? total }));
}

export function keptRanges(segments: Segment[], separate: boolean) {
  const ranges: { start: number; end: number }[] = [];
  for (const segment of segments) {
    if (segment.removed) continue;
    const last = ranges[ranges.length - 1];
    if (!separate && last?.end === segment.start) last.end = segment.end;
    else ranges.push({ start: segment.start, end: segment.end });
  }
  return ranges;
}
