import type { CaptionCue, TurnMark } from '../video-tools/recon-captions';

type Stage = { text: string; marks: (TurnMark | null)[] };

/** The recorded gestures are immutable. Only the caption copy may borrow time
 * from a neighboring frame when a line split falls inside a single gesture. */
export function stageCues(stages: Stage[], start: number, end: number, fps: number): CaptionCue[] | undefined {
  if (!stages.length || !(end > start) || !(fps > 0)) return;
  const observed = stages.map(stage => stage.marks.filter(mark => mark !== null));
  if (!observed.some(marks => marks.length)) return;

  // ASS uses centiseconds. Reserve one for each line where the clip allows it,
  // including trailing skipped stages and the last commit on the out-point.
  const minimum = Math.min(.01, (end - start) / stages.length);
  const frame = Math.max(minimum, 1 / fps);
  const boundaries = new Array<number>(stages.length);
  let next = end;
  for (let i = stages.length - 1; i >= 0; i--) {
    const first = observed[i].length ? Math.min(...observed[i].map(m => m.start)) : next - frame;
    boundaries[i] = next = Math.max(start + i * minimum, Math.min(first, next - minimum));
  }

  return stages.map((stage, i) => {
    const from = boundaries[i];
    const limit = boundaries[i + 1] ?? end;
    const last = Math.max(...observed[i].map(m => m.end ?? m.start));
    const to = observed[i].length ? Math.min(limit, Math.max(from + minimum, last + frame)) : limit;
    const marks = stage.marks.map(mark => {
      if (!mark) return null;
      const at = Math.max(from, mark.start >= to ? to - minimum : mark.start);
      return { ...mark, start: at, end: mark.end === undefined ? undefined : Math.min(to, Math.max(at, mark.end)) };
    });
    const ordered = marks.filter(mark => mark !== null);
    for (let j = 0; j + 1 < ordered.length; j++) {
      const current = ordered[j], following = ordered[j + 1];
      if (current.end !== undefined && following.start > current.start) {
        current.end = Math.min(current.end, following.start);
      }
    }
    return { text: stage.text, start: from, end: to, marks };
  });
}
